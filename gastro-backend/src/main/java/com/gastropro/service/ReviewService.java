package com.gastropro.service;

import com.gastropro.exception.ResourceNotFoundException;
import com.gastropro.model.dto.ReviewCreateDto;
import com.gastropro.model.dto.ReviewDto;
import com.gastropro.model.entity.Product;
import com.gastropro.model.entity.Review;
import com.gastropro.model.entity.User;
import com.gastropro.repository.ProductRepository;
import com.gastropro.repository.ReviewRepository;
import com.gastropro.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public List<ReviewDto> getByProductId(Long productId) {
        return reviewRepository.findByProductId(productId).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ReviewDto create(Long productId, Long userId, ReviewCreateDto dto) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + productId));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));

        Review review = Review.builder()
                .product(product)
                .user(user)
                .rating(dto.getRating())
                .comment(dto.getComment())
                .build();

        return toDto(reviewRepository.save(review));
    }

    @Transactional
    public void delete(Long id) {
        if (!reviewRepository.existsById(id)) {
            throw new ResourceNotFoundException("Review not found with id: " + id);
        }
        reviewRepository.deleteById(id);
    }

    private ReviewDto toDto(Review review) {
        return ReviewDto.builder()
                .id(review.getId())
                .userId(review.getUser().getId())
                .userFullName(review.getUser().getFirstName() + " " + review.getUser().getLastName())
                .productId(review.getProduct().getId())
                .rating(review.getRating())
                .comment(review.getComment())
                .createdAt(review.getCreatedAt())
                .build();
    }
}
