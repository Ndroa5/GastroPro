package com.gastropro.service;

import com.gastropro.model.entity.OrderItem;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username}")
    private String fromEmail;

    @Value("${app.frontend.url}")
    private String frontendUrl;

    @Async
    public void sendWelcomeEmail(String to, String firstName) {
        String subject = "Welcome to GastroPro 👨‍🍳";
        String body = wrapHtml(
                "<h1 style='color:#1B4332;font-family:Georgia,serif;margin:0 0 16px;'>Welcome, " + firstName + "!</h1>" +
                "<p style='color:#333;font-size:16px;line-height:1.6;'>Thank you for joining <strong>GastroPro</strong> — your premium destination for professional kitchen equipment and ingredients.</p>" +
                "<p style='color:#333;font-size:16px;line-height:1.6;'>Browse our curated collection of world-class products and elevate your kitchen to the next level.</p>" +
                button("Start Shopping", frontendUrl + "/products")
        );
        send(to, subject, body);
    }

    @Async
    public void sendOrderConfirmationEmail(String to, String firstName, Long orderId, List<OrderItem> items, BigDecimal total) {
        String subject = "Order Confirmed #GP-" + orderId + " 🎉";

        StringBuilder table = new StringBuilder();
        table.append("<table style='width:100%;border-collapse:collapse;margin:20px 0;'>");
        table.append("<tr style='background:#1B4332;color:white;'><th style='padding:12px;text-align:left;'>Product</th><th style='padding:12px;text-align:center;'>Qty</th><th style='padding:12px;text-align:right;'>Price</th></tr>");
        for (OrderItem item : items) {
            table.append("<tr style='border-bottom:1px solid #eee;'>");
            table.append("<td style='padding:12px;'>").append(item.getProduct().getName()).append("</td>");
            table.append("<td style='padding:12px;text-align:center;'>").append(item.getQuantity()).append("</td>");
            table.append("<td style='padding:12px;text-align:right;'>$").append(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()))).append("</td>");
            table.append("</tr>");
        }
        table.append("<tr style='background:#faf8f4;'><td colspan='2' style='padding:12px;font-weight:700;'>Total</td><td style='padding:12px;text-align:right;font-weight:700;color:#D4A017;font-size:18px;'>$").append(total).append("</td></tr>");
        table.append("</table>");

        String body = wrapHtml(
                "<h1 style='color:#1B4332;font-family:Georgia,serif;margin:0 0 8px;'>Order Confirmed!</h1>" +
                "<p style='color:#666;font-size:14px;margin:0 0 20px;'>Hi " + firstName + ", your order <strong>#GP-" + orderId + "</strong> has been placed successfully.</p>" +
                table +
                "<p style='color:#333;font-size:15px;margin:20px 0;'>🚚 Estimated delivery: <strong>3-5 business days</strong></p>" +
                button("View My Orders", frontendUrl + "/orders")
        );
        send(to, subject, body);
    }

    @Async
    public void sendPasswordResetEmail(String to, String firstName, String resetToken) {
        String subject = "Reset your GastroPro password 🔐";
        String resetLink = frontendUrl + "/reset-password?token=" + resetToken;
        String body = wrapHtml(
                "<h1 style='color:#1B4332;font-family:Georgia,serif;margin:0 0 16px;'>Password Reset</h1>" +
                "<p style='color:#333;font-size:16px;line-height:1.6;'>Hi " + firstName + ", we received a request to reset your password.</p>" +
                "<p style='color:#333;font-size:16px;line-height:1.6;'>Click the button below to set a new password. This link expires in <strong>1 hour</strong>.</p>" +
                button("Reset Password", resetLink) +
                "<p style='color:#999;font-size:13px;margin-top:24px;'>⚠️ If you didn't request this, please ignore this email. Your password will remain unchanged.</p>"
        );
        send(to, subject, body);
    }

    @Async
    public void sendOrderStatusUpdateEmail(String to, String firstName, Long orderId, String newStatus) {
        String icon;
        String message;
        switch (newStatus.toUpperCase()) {
            case "CONFIRMED" -> { icon = "🎉"; message = "Great news! Your order has been confirmed and is being prepared."; }
            case "SHIPPED" -> { icon = "🚚"; message = "Your order is on its way! Expected delivery in 2-3 business days."; }
            case "DELIVERED" -> { icon = "✅"; message = "Your order has been delivered! We hope you enjoy your products."; }
            case "CANCELLED" -> { icon = "❌"; message = "Your order has been cancelled. If you have questions, please contact our support team."; }
            default -> { icon = "📦"; message = "Your order status has been updated to " + newStatus + "."; }
        }

        String subject = "Your GastroPro Order #GP-" + orderId + " has been " + newStatus.toLowerCase() + " 📦";
        String body = wrapHtml(
                "<div style='text-align:center;margin-bottom:24px;'><span style='font-size:48px;'>" + icon + "</span></div>" +
                "<h1 style='color:#1B4332;font-family:Georgia,serif;margin:0 0 8px;text-align:center;'>Order #GP-" + orderId + "</h1>" +
                "<p style='text-align:center;margin:0 0 24px;'><span style='display:inline-block;padding:6px 20px;border-radius:20px;background:" + getStatusColor(newStatus) + "18;color:" + getStatusColor(newStatus) + ";font-weight:700;font-size:14px;'>" + newStatus + "</span></p>" +
                "<p style='color:#333;font-size:16px;line-height:1.6;text-align:center;'>" + message + "</p>" +
                button("View My Orders", frontendUrl + "/orders")
        );
        send(to, subject, body);
    }

    private String getStatusColor(String status) {
        return switch (status.toUpperCase()) {
            case "CONFIRMED" -> "#2980B9";
            case "SHIPPED" -> "#8E44AD";
            case "DELIVERED" -> "#2D6A4F";
            case "CANCELLED" -> "#C0392B";
            default -> "#E67E22";
        };
    }

    private String wrapHtml(String content) {
        return "<!DOCTYPE html><html><body style='margin:0;padding:0;background:#F8F5F0;font-family:Inter,Arial,sans-serif;'>" +
                "<div style='max-width:600px;margin:0 auto;'>" +
                "<div style='background:#1B4332;padding:28px 32px;text-align:center;'>" +
                "<span style='font-family:Georgia,serif;font-size:26px;font-weight:700;color:#D4A017;letter-spacing:0.5px;'>GastroPro</span>" +
                "</div>" +
                "<div style='background:#ffffff;padding:40px 32px;'>" + content + "</div>" +
                "<div style='padding:24px 32px;text-align:center;color:#999;font-size:12px;'>" +
                "<p>&copy; 2026 GastroPro. All rights reserved.</p>" +
                "</div></div></body></html>";
    }

    private String button(String text, String url) {
        return "<div style='text-align:center;margin:28px 0;'>" +
                "<a href='" + url + "' style='display:inline-block;padding:14px 36px;background:#D4A017;color:#1B4332;font-weight:700;font-size:15px;text-decoration:none;border-radius:8px;'>" + text + "</a>" +
                "</div>";
    }

    private void send(String to, String subject, String html) {
        log.info("Attempting to send email to: {} subject: {}", to, subject);
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Email sent successfully to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send email to: {} error: {}", to, e.getMessage(), e);
        }
    }
}
