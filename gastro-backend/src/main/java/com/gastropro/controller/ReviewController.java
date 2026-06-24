package com.gastropro.controller;

import com.gastropro.model.dto.ReviewCreateDto;
import com.gastropro.model.dto.ReviewDto;
import com.gastropro.model.entity.User;
import com.gastropro.service.ReviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/api/products/{productId}/reviews")
    public ResponseEntity<List<ReviewDto>> getByProduct(@PathVariable Long productId) {
        return ResponseEntity.ok(reviewService.getByProductId(productId));
    }

    @PostMapping("/api/products/{productId}/reviews")
    public ResponseEntity<ReviewDto> create(
            @PathVariable Long productId,
            @AuthenticationPrincipal User user,
            @Valid @RequestBody ReviewCreateDto dto) {
        return ResponseEntity.ok(reviewService.create(productId, user.getId(), dto));
    }

    @DeleteMapping("/api/reviews/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        reviewService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
