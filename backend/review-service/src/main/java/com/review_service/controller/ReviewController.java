package com.review_service.controller;

import java.util.List;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;

import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.server.ResponseStatusException;

import com.common_security.jwt.SharedJwtService;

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
import com.review_service.dto.review.ReviewEligibilityResponseDTO;
import com.review_service.service.ReviewService;

import lombok.RequiredArgsConstructor;

@Slf4j
@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    private final SharedJwtService sharedJwtService;

        // =====================================================
        // TẠO ĐÁNH GIÁ
        // =====================================================

        @PostMapping(consumes = "multipart/form-data")
        public ReviewResponseDTO createReview(

                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                )
                String authorization,

                @RequestParam Long bookingId,

                @RequestParam Integer rating,

                @RequestParam(required = false)
                String comment,

                @RequestPart(required = false)
                List<MultipartFile> images
        ) {

        Long userId = getAuthenticatedUserId(authorization);

        return reviewService.createReview(
                userId,
                bookingId,
                rating,
                comment,
                images
        );
        }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<ReviewResponseDTO> getReviewByBookingId(@PathVariable Long bookingId) {
        return reviewService.findReviewByBookingId(bookingId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // =====================================================
        // LẤY ĐÁNH GIÁ CỦA TÔI THEO BOOKING
        // =====================================================

        @GetMapping("/me/booking/{bookingId}")
        public ResponseEntity<ReviewResponseDTO> getMyReviewByBookingId(

                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                )
                String authorization,

                @PathVariable Long bookingId
        ) {

        Long userId = getAuthenticatedUserId(authorization);

        return reviewService
                .findMyReviewByBookingId(bookingId, userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
        }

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
        // =====================================================
        // THỐNG KÊ ĐÁNH GIÁ CỦA KHÁCH HÀNG
        // =====================================================

        @GetMapping("/me/count")
        public ResponseEntity<Map<String, Long>> getMyReviewCount(

                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                )
                String authorization
        ) {

        Long userId =
                getAuthenticatedUserId(
                        authorization
                );

        long totalReviews =
                reviewService.countCustomerReviews(
                        userId
                );

        log.debug(
                "Customer review count: userId={}, totalReviews={}",
                userId,
                totalReviews
        );

        return ResponseEntity.ok(
                Map.of(
                        "totalReviews",
                        totalReviews
                )
        );
        }
        // =====================================================
        // XÁC THỰC NGƯỜI DÙNG TỪ JWT
        // =====================================================

        private Long getAuthenticatedUserId(String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Vui lòng đăng nhập."
                );
        }

        String token = authorization.substring(7).trim();

        if (token.isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Token đăng nhập không hợp lệ."
                );
        }

        Long userId;

        try {
                userId = sharedJwtService.extractAuthId(token);

        } catch (Exception exception) {

                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Phiên đăng nhập không hợp lệ hoặc đã hết hạn."
                );
        }

        if (userId == null || userId <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Không thể xác định tài khoản đăng nhập."
                );
        }

        return userId;
        }

        // =====================================================
        // KIỂM TRA QUYỀN ĐÁNH GIÁ
        // =====================================================

        @GetMapping("/me/booking/{bookingId}/eligibility")
        public ResponseEntity<ReviewEligibilityResponseDTO>
                getReviewEligibility(

                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                )
                String authorization,

                @PathVariable Long bookingId
        ) {

        Long userId =
                getAuthenticatedUserId(authorization);

        return ResponseEntity.ok(
                reviewService.getReviewEligibility(
                        bookingId,
                        userId
                )
        );
        }
}
