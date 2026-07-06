package com.review_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.review_service.dto.reply.ReviewReplyRequestDTO;
import com.review_service.dto.review.ReviewHelpfulRequestDTO;
import com.review_service.dto.review.ReviewResponseDTO;
import com.review_service.dto.review.StaffReviewResponseDTO;
import com.review_service.service.ReviewService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @PostMapping(consumes = "multipart/form-data")
    public ReviewResponseDTO createReview(
            @RequestParam Long userId,
            @RequestParam Long bookingId,
            @RequestParam Integer rating,
            @RequestParam(required = false) String comment,
            @RequestPart(required = false) List<MultipartFile> images) {
        return reviewService.createReview(
                userId,
                bookingId,
                rating,
                comment,
                images);
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<ReviewResponseDTO> getReviewByBookingId(@PathVariable Long bookingId) {
        return reviewService.findReviewByBookingId(bookingId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // @GetMapping("/service/{serviceId}")
    // public ResponseEntity<List<ReviewResponseDTO>> getReviewsByServiceId(
    // @PathVariable Long serviceId) {

    // return ResponseEntity.ok(
    // reviewService.getReviewsByServiceId(serviceId));
    // }

    @GetMapping("/service/{serviceId}")
    public ResponseEntity<List<ReviewResponseDTO>> getReviewsByServiceId(
            @PathVariable Long serviceId,
            @RequestParam(required = false) Long userId) {

        return ResponseEntity.ok(
                reviewService.getReviewsByServiceId(serviceId, userId));
    }

    @PostMapping("/{reviewId}/helpful")
    public ResponseEntity<ReviewResponseDTO> markHelpful(
            @PathVariable Long reviewId,
            @RequestBody ReviewHelpfulRequestDTO request) {

        return ResponseEntity.ok(
                reviewService.markHelpful(reviewId, request.getUserId()));
    }

    @DeleteMapping("/{reviewId}/helpful")
    public ResponseEntity<ReviewResponseDTO> unmarkHelpful(
            @PathVariable Long reviewId,
            @RequestBody ReviewHelpfulRequestDTO request) {

        return ResponseEntity.ok(
                reviewService.unmarkHelpful(reviewId, request.getUserId()));
    }

    @PostMapping("/{reviewId}/reply")
    public ResponseEntity<ReviewResponseDTO> replyReview(
            @PathVariable Long reviewId,
            @RequestBody ReviewReplyRequestDTO request) {

        return ResponseEntity.ok(
                reviewService.replyReview(
                        reviewId,
                        request.getProviderId(),
                        request.getReplyContent()));
    }

    @GetMapping("/staff/{staffUserId}")
    public ResponseEntity<List<StaffReviewResponseDTO>> getStaffReviews(
            @PathVariable Long staffUserId) {

        return ResponseEntity.ok(
                reviewService.getStaffReviews(staffUserId));
    }
}
