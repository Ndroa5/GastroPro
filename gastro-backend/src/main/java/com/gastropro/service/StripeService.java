package com.gastropro.service;

import com.gastropro.exception.ResourceNotFoundException;
import com.gastropro.model.entity.Order;
import com.gastropro.repository.OrderRepository;
import com.stripe.Stripe;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.Webhook;
import com.stripe.param.PaymentIntentCreateParams;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class StripeService {

    private final OrderRepository orderRepository;

    @Value("${stripe.api.key}")
    private String stripeApiKey;

    @Value("${stripe.webhook.secret}")
    private String webhookSecret;

    @PostConstruct
    public void init() {
        Stripe.apiKey = stripeApiKey;
    }

    public Map<String, String> createPaymentIntent(Long orderId, Long amount, String currency) throws StripeException {
        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
                .setAmount(amount)
                .setCurrency(currency)
                .putMetadata("orderId", orderId.toString())
                .build();

        PaymentIntent paymentIntent = PaymentIntent.create(params);

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
        order.setStripePaymentIntentId(paymentIntent.getId());
        order.setStripePaymentStatus(paymentIntent.getStatus());
        orderRepository.save(order);

        Map<String, String> result = new HashMap<>();
        result.put("clientSecret", paymentIntent.getClientSecret());
        result.put("paymentIntentId", paymentIntent.getId());
        return result;
    }

    @Transactional
    public void handleWebhook(String payload, String sigHeader) {
        Event event;
        try {
            event = Webhook.constructEvent(payload, sigHeader, webhookSecret);
        } catch (SignatureVerificationException e) {
            throw new RuntimeException("Invalid Stripe webhook signature");
        }

        if ("payment_intent.succeeded".equals(event.getType())) {
            PaymentIntent paymentIntent = (PaymentIntent) event.getDataObjectDeserializer()
                    .getObject()
                    .orElseThrow(() -> new RuntimeException("Failed to deserialize payment intent"));

            String orderId = paymentIntent.getMetadata().get("orderId");
            if (orderId != null) {
                Order order = orderRepository.findById(Long.valueOf(orderId))
                        .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + orderId));
                order.setStripePaymentStatus("succeeded");
                order.setStripePaymentIntentId(paymentIntent.getId());
                order.setStatus(Order.OrderStatus.CONFIRMED);
                orderRepository.save(order);
                log.info("Payment succeeded for order {}", orderId);
            }
        }
    }
}
