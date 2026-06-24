package com.gastropro.service;

import com.gastropro.exception.ResourceNotFoundException;
import com.gastropro.model.dto.*;
import com.gastropro.model.entity.Order;
import com.gastropro.model.entity.OrderItem;
import com.gastropro.model.entity.Product;
import com.gastropro.model.entity.User;
import com.gastropro.repository.OrderRepository;
import com.gastropro.repository.ProductRepository;
import com.gastropro.repository.UserRepository;
import com.stripe.exception.StripeException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final StripeService stripeService;
    private final EmailService emailService;

    @Transactional
    public OrderDto createOrder(Long userId, OrderCreateDto dto) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        Order order = Order.builder()
                .user(user)
                .status(Order.OrderStatus.PENDING)
                .totalAmount(BigDecimal.ZERO)
                .build();

        BigDecimal total = BigDecimal.ZERO;

        for (OrderCreateDto.Item itemDto : dto.getItems()) {
            Product product = productRepository.findById(itemDto.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + itemDto.getProductId()));

            if (product.getStockQuantity() < itemDto.getQuantity()) {
                throw new RuntimeException("Insufficient stock for product: " + product.getName());
            }

            OrderItem orderItem = OrderItem.builder()
                    .order(order)
                    .product(product)
                    .quantity(itemDto.getQuantity())
                    .unitPrice(product.getPrice())
                    .build();

            order.getItems().add(orderItem);
            total = total.add(product.getPrice().multiply(BigDecimal.valueOf(itemDto.getQuantity())));
        }

        order.setTotalAmount(total);
        order = orderRepository.save(order);

        emailService.sendOrderConfirmationEmail(user.getEmail(), user.getFirstName(), order.getId(), order.getItems(), total);

        OrderDto orderDto = toDto(order);

        try {
            long amountInCents = total.multiply(BigDecimal.valueOf(100)).longValue();
            Map<String, String> paymentResult = stripeService.createPaymentIntent(order.getId(), amountInCents, "usd");
            orderDto.setClientSecret(paymentResult.get("clientSecret"));
        } catch (StripeException e) {
            log.error("Failed to create Stripe PaymentIntent for order {}: {}", order.getId(), e.getMessage());
        }

        return orderDto;
    }

    public OrderDto getOrderById(Long id) {
        return toDto(findOrder(id));
    }

    public Page<OrderDto> getUserOrders(Long userId, Pageable pageable) {
        return orderRepository.findByUserId(userId, pageable).map(this::toDto);
    }

    public Page<OrderDto> getAllOrders(Pageable pageable) {
        return orderRepository.findAll(pageable).map(this::toDto);
    }

    @Transactional
    public OrderDto updateStatus(Long id, String status) {
        Order order = findOrder(id);
        order.setStatus(Order.OrderStatus.valueOf(status.toUpperCase()));
        order = orderRepository.save(order);

        emailService.sendOrderStatusUpdateEmail(
                order.getUser().getEmail(),
                order.getUser().getFirstName(),
                order.getId(),
                status.toUpperCase()
        );

        return toDto(order);
    }

    private Order findOrder(Long id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));
    }

    private OrderDto toDto(Order order) {
        List<OrderItemDto> items = order.getItems().stream()
                .map(item -> OrderItemDto.builder()
                        .id(item.getId())
                        .productId(item.getProduct().getId())
                        .productName(item.getProduct().getName())
                        .quantity(item.getQuantity())
                        .unitPrice(item.getUnitPrice())
                        .build())
                .toList();

        return OrderDto.builder()
                .id(order.getId())
                .userId(order.getUser().getId())
                .userEmail(order.getUser().getEmail())
                .status(order.getStatus().name())
                .totalAmount(order.getTotalAmount())
                .stripePaymentIntentId(order.getStripePaymentIntentId())
                .stripePaymentStatus(order.getStripePaymentStatus())
                .createdAt(order.getCreatedAt())
                .updatedAt(order.getUpdatedAt())
                .items(items)
                .build();
    }
}
