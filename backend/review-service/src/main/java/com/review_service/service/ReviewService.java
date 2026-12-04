package com.review_service.service;
import java.io.InputStream;
import lombok.extern.slf4j.Slf4j;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.review_service.client.BookingClient;
import com.review_service.client.ModerationClient;
import com.review_service.client.ProviderClient;
import com.review_service.client.ServiceClient;
import com.review_service.dto.booking.BookingInfoResponseDTO;
import com.review_service.dto.booking.BookingReviewInfoResponseDTO;
import com.review_service.dto.booking.ReviewCreatedNotificationRequestDTO;
import com.review_service.dto.client.ProviderReviewCreatedRequest;
import com.review_service.dto.client.ReviewCreatedStatisticsRequest;
import com.review_service.dto.moderation.ReviewModerationRequestDTO;
import com.review_service.dto.moderation.ReviewModerationResponseDTO;
import com.review_service.dto.reply.ReviewReplyModerationRequestDTO;
import com.review_service.dto.review.ReviewEligibilityResponseDTO;
import com.review_service.dto.review.ReviewResponseDTO;
import com.review_service.dto.review.StaffReviewResponseDTO;
import com.review_service.entity.Review;
import com.review_service.entity.ReviewAiScore;
import com.review_service.entity.ReviewHelpful;
import com.review_service.entity.ReviewImage;
import com.review_service.entity.ReviewReply;
import com.review_service.enums.AiDecision;
import com.review_service.enums.ModerationStatus;
import com.review_service.enums.ReviewStatus;
import com.review_service.repository.ReviewAiScoreRepository;
import com.review_service.repository.ReviewHelpfulRepository;
import com.review_service.repository.ReviewImageRepository;
import com.review_service.repository.ReviewReplyRepository;
import com.review_service.repository.ReviewRepository;
import com.review_service.dto.review.ReviewOwnershipDTO;

import lombok.RequiredArgsConstructor;

@Slf4j
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ReviewImageRepository reviewImageRepository;
    private final ReviewAiScoreRepository reviewAiScoreRepository;
    private final ReviewHelpfulRepository reviewHelpfulRepository;
    private final ReviewReplyRepository reviewReplyRepository;

    private final BookingClient bookingClient;
    private final ModerationClient moderationClient;
    private final ServiceClient serviceClient;
    private final ProviderClient providerClient;

    @Value("${app.upload.review-dir:uploads/reviews}")
    private String reviewUploadDir;

    @Value("${internal.service-key:}")
    private String internalServiceKey;

    @Value("${app.review.deadline-days:7}")
    private int reviewDeadlineDays;

    @Value("${app.review.batch-size:100}")
    private int reviewBatchSize;

    @Transactional
    public ReviewResponseDTO createReview(
            Long userId,
            Long bookingId,
            Integer rating,
            String comment,
            List<MultipartFile> images) {
        if (rating == null || rating < 1 || rating > 5) {
            throw new RuntimeException("Số sao đánh giá phải từ 1 đến 5");
        }

        BookingInfoResponseDTO booking = bookingClient.getBookingDetail(bookingId);

        if (booking == null) {
            throw new RuntimeException("Không tìm thấy booking");
        }

        if (!Objects.equals(booking.getCustomerId(), userId)) {
            throw new RuntimeException("Bạn không có quyền đánh giá đơn này");
        }

        if (!"COMPLETED".equalsIgnoreCase(booking.getStatus())) {
            throw new RuntimeException("Chỉ được đánh giá đơn đã hoàn thành");
        }

        Optional<ReviewOwnershipDTO> existingReview =
            reviewRepository.findOwnershipByBookingId(
                    bookingId
            );

        if (existingReview.isPresent()) {

            if (!Objects.equals(
                    existingReview.get().userId(),
                    userId)) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Dữ liệu đánh giá của đơn dịch vụ không nhất quán.");
            }

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn này đã được đánh giá.");
        }
        validateReviewDeadline(booking);

        Review review = Review.builder()
                .bookingId(bookingId)
                .userId(userId)
                .providerId(booking.getProviderId())
                .serviceId(booking.getServiceId())
                .packageId(booking.getPackageId())
                .rating(rating)
                .comment(comment)
                .status(ReviewStatus.PENDING)
                .moderationStatus(ModerationStatus.SCANNING)
                .helpfulCount(0)
                .build();

        review = reviewRepository.save(review);

        List<String> imageUrls = saveReviewImages(review, images);

        ReviewModerationResponseDTO moderationResult = moderationClient.moderateReview(
                ReviewModerationRequestDTO.builder()
                        .reviewId(review.getReviewId())
                        .bookingId(review.getBookingId())
                        .userId(review.getUserId())
                        .providerId(review.getProviderId())
                        .serviceId(review.getServiceId())
                        .rating(review.getRating())
                        .comment(review.getComment())
                        .imageUrls(imageUrls)
                        .build());

        log.info(
                "Review moderation completed: reviewId={}, decision={}, "
                        + "safe={}, moderationLogId={}",
                review.getReviewId(),
                moderationResult.getDecision(),
                moderationResult.getIsSafe(),
                moderationResult.getModerationLogId()
        );

        log.debug(
                "Review moderation text scores: reviewId={}, "
                        + "confidence={}, toxicity={}, spam={}, hateSpeech={}",
                review.getReviewId(),
                moderationResult.getConfidenceScore(),
                moderationResult.getToxicityScore(),
                moderationResult.getSpamScore(),
                moderationResult.getHateSpeechScore()
        );

        log.debug(
                "Review moderation image scores: reviewId={}, "
                        + "adult={}, violence={}, blood={}, gore={}, "
                        + "deadBody={}, weapon={}, horror={}",
                review.getReviewId(),
                moderationResult.getAdultContentScore(),
                moderationResult.getViolenceScore(),
                moderationResult.getBloodScore(),
                moderationResult.getGoreScore(),
                moderationResult.getDeadBodyScore(),
                moderationResult.getWeaponScore(),
                moderationResult.getHorrorScore()
        );

        if (!"SAFE".equalsIgnoreCase(moderationResult.getDecision())) {

            deleteUploadedReviewImages(imageUrls);

            throw new RuntimeException(
                    "Nội dung đánh giá không phù hợp, vui lòng chỉnh sửa lại.");
        }
        applyModerationResult(review, moderationResult);

        /*
         * Chỉ review SAFE và VISIBLE mới được tính vào thống kê.
         */
        if (review.getStatus() == ReviewStatus.VISIBLE
                && review.getModerationStatus() == ModerationStatus.SAFE) {

            syncReviewStatistics(review, booking.getEmployeeId());

            // Báo provider và nhân viên có đánh giá mới (lỗi chỉ ghi log)
            try {
                bookingClient.notifyReviewCreated(
                        review.getBookingId(),
                        internalServiceKey,
                        ReviewCreatedNotificationRequestDTO.builder()
                                .reviewId(review.getReviewId())
                                .rating(review.getRating())
                                .build());
            } catch (Exception e) {

                log.warn(
                        "Gửi thông báo đánh giá mới thất bại: reviewId={}",
                        review.getReviewId(),
                        e
                );
            }
        }

        return buildReviewResponse(
                review,
                imageUrls,
                false,
                booking.getPackageName()
        );
    }

    /**
     * Đồng bộ review hợp lệ sang Service Service.
     *
     * Service Service chống cộng trùng bằng:
     * REVIEW_CREATED + reviewId.
     */
    private void syncReviewStatistics(
            Review review,
            Long employeeId) {

        if (review.getReviewId() == null) {
            throw new RuntimeException(
                    "Không thể đồng bộ thống kê khi reviewId chưa tồn tại");
        }

        if (review.getServiceId() == null) {
            throw new RuntimeException(
                    "Không thể đồng bộ thống kê khi thiếu serviceId");
        }

        if (review.getRating() == null
                || review.getRating() < 1
                || review.getRating() > 5) {
            throw new RuntimeException(
                    "Số sao đánh giá phải từ 1 đến 5");
        }

        // Giữ nguyên thống kê dịch vụ
        try {
            serviceClient.recordReviewCreated(
                    ReviewCreatedStatisticsRequest.builder()
                            .reviewId(review.getReviewId())
                            .serviceId(review.getServiceId())
                            .packageId(review.getPackageId())
                            .rating(review.getRating())
                            .build());

        } catch (Exception e) {

            log.warn(
                    "Đồng bộ review sang Service Service thất bại: reviewId={}",
                    review.getReviewId(),
                    e
            );
        }

        // Thêm thống kê provider và nhân viên
        try {
            providerClient.recordReviewCreated(
                    ProviderReviewCreatedRequest.builder()
                            .reviewId(review.getReviewId())
                            .providerId(review.getProviderId())
                            .employeeId(employeeId)
                            .rating(review.getRating())
                            .build());

        } catch (Exception e) {

            log.warn(
                    "Đồng bộ review sang Provider Service thất bại: reviewId={}",
                    review.getReviewId(),
                    e
            );
        }
    }

    private List<String> saveReviewImages(
            Review review,
            List<MultipartFile> images) {

        List<String> imageUrls = new ArrayList<>();

        if (images == null || images.isEmpty()) {
            return imageUrls;
        }

        try {
            Path uploadPath = Paths.get(reviewUploadDir);
            Files.createDirectories(uploadPath);

            int order = 0;

            for (MultipartFile file : images) {
                if (file == null || file.isEmpty()) {
                    continue;
                }

                String original = file.getOriginalFilename();
                String ext = "";

                if (original != null && original.contains(".")) {
                    ext = original.substring(original.lastIndexOf("."));
                }

                String filename = UUID.randomUUID() + ext;

                Path path = uploadPath.resolve(filename);

               try (InputStream inputStream = file.getInputStream()) {
                    Files.copy(
                            inputStream,
                            path,
                            StandardCopyOption.REPLACE_EXISTING
                    );
                }

                String imageUrl = "/uploads/reviews/" + filename;
                log.debug(
                        "Review image saved: reviewId={}, imageUrl={}",
                        review.getReviewId(),
                        imageUrl
                );
                imageUrls.add(imageUrl);

                ReviewImage reviewImage = ReviewImage.builder()
                        .review(review)
                        .imageUrl(imageUrl)
                        .moderationStatus(ModerationStatus.SCANNING)
                        .displayOrder(order++)
                        .build();

                reviewImageRepository.save(reviewImage);
            }

            return imageUrls;

        } catch (Exception e) {
            throw new RuntimeException(
                    "Upload ảnh đánh giá thất bại",
                    e);
        }
    }

    private void applyModerationResult(Review review, ReviewModerationResponseDTO result) {
        String decision = result.getDecision() == null
                ? "REVIEW_REQUIRED"
                : result.getDecision().toUpperCase();

        switch (decision) {
            case "SAFE" -> {
                review.setStatus(ReviewStatus.VISIBLE);
                review.setModerationStatus(ModerationStatus.SAFE);
                updateImagesStatus(review, ModerationStatus.SAFE);
            }
            case "FLAGGED" -> {
                review.setStatus(ReviewStatus.HIDDEN);
                review.setModerationStatus(ModerationStatus.FLAGGED);
                updateImagesStatus(review, ModerationStatus.FLAGGED);
            }
            case "BLOCKED" -> {
                review.setStatus(ReviewStatus.BLOCKED);
                review.setModerationStatus(ModerationStatus.BLOCKED);
                updateImagesStatus(review, ModerationStatus.BLOCKED);
            }
            default -> {
                review.setStatus(ReviewStatus.PENDING);
                review.setModerationStatus(ModerationStatus.FLAGGED);
                updateImagesStatus(review, ModerationStatus.FLAGGED);
            }
        }

        reviewRepository.save(review);

        AiDecision aiDecision;

        try {
            aiDecision = AiDecision.valueOf(decision);
        } catch (Exception e) {
            aiDecision = AiDecision.REVIEW_REQUIRED;
        }

        ReviewAiScore score = ReviewAiScore.builder()
                .review(review)
                .toxicityScore(safe(result.getToxicityScore()))
                .spamScore(safe(result.getSpamScore()))
                .hateSpeechScore(safe(result.getHateSpeechScore()))
                .violenceScore(safe(result.getViolenceScore()))
                .adultContentScore(safe(result.getAdultContentScore()))
                .goreScore(safe(result.getGoreScore()))
                .bloodScore(safe(result.getBloodScore()))
                .deadBodyScore(safe(result.getDeadBodyScore()))
                .weaponScore(safe(result.getWeaponScore()))
                .horrorScore(safe(result.getHorrorScore()))
                .confidenceScore(safe(result.getConfidenceScore()))
                .isSafe(Boolean.TRUE.equals(result.getIsSafe()))
                .aiDecision(aiDecision)
                .moderationLogId(result.getModerationLogId())
                .scannedAt(LocalDateTime.now())
                .build();

        reviewAiScoreRepository.save(score);
    }

    private void updateImagesStatus(Review review, ModerationStatus status) {
        List<ReviewImage> images = reviewImageRepository.findByReviewReviewId(review.getReviewId());

        for (ReviewImage image : images) {
            image.setModerationStatus(status);
        }

        reviewImageRepository.saveAll(images);
    }

    private ReviewResponseDTO toResponse(
            Review review,
            List<String> imageUrls
    ) {

        return toResponse(
                review,
                imageUrls,
                false
        );
    }


    private ReviewResponseDTO toResponse(
            Review review,
            List<String> imageUrls,
            boolean helpfulByCurrentUser
    ) {

        String variant = null;

        try {

            BookingInfoResponseDTO booking =
                    bookingClient.getBookingDetail(
                            review.getBookingId()
                    );

            if (booking != null) {
                variant = booking.getPackageName();
            }

        } catch (Exception e) {
            variant = null;
        }

        return buildReviewResponse(
                review,
                imageUrls,
                helpfulByCurrentUser,
                variant
        );
    }

    private ReviewResponseDTO buildReviewResponse(
            Review review,
            List<String> imageUrls,
            boolean helpfulByCurrentUser,
            String variant
    ) {

        ReviewReply reply =
                review.getReply();

        String replyContent =
                reply != null
                        ? reply.getReplyContent()
                        : null;

        LocalDateTime replyAt =
                reply != null
                        ? reply.getCreatedAt()
                        : null;

        return ReviewResponseDTO
                .builder()
                .reviewId(review.getReviewId())
                .bookingId(review.getBookingId())
                .userId(review.getUserId())
                .providerId(review.getProviderId())
                .serviceId(review.getServiceId())
                .packageId(review.getPackageId())
                .rating(review.getRating())
                .comment(review.getComment())
                .status(review.getStatus().name())
                .moderationStatus(
                        review.getModerationStatus().name()
                )
                .imageUrls(imageUrls)
                .reply(replyContent)
                .replyAt(replyAt)
                .createdAt(review.getCreatedAt())
                .displayName(
                        maskUser(review.getUserId())
                )
                .variant(variant)
                .packageName(variant)
                .helpfulCount(
                        review.getHelpfulCount() == null
                                ? 0
                                : review.getHelpfulCount()
                )
                .helpfulByCurrentUser(
                        helpfulByCurrentUser
                )
                .build();
    }

    private BigDecimal safe(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }

    @Transactional(readOnly = true)
    public ReviewResponseDTO getReviewByBookingId(Long bookingId) {
        Review review = reviewRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new RuntimeException("Đơn này chưa có đánh giá"));

        List<String> imageUrls = reviewImageRepository
                .findByReviewReviewId(review.getReviewId())
                .stream()
                .map(ReviewImage::getImageUrl)
                .toList();

        return toResponse(review, imageUrls);
    }

    private String maskUser(Long userId) {
        if (userId == null) {
            return "Khách hàng ẩn danh";
        }

        return "Khách hàng #" + userId;
    }

    @Transactional(readOnly = true)
    public Optional<ReviewResponseDTO> findReviewByBookingId(Long bookingId) {
        return reviewRepository.findByBookingId(bookingId)
                .map(review -> {
                    List<String> imageUrls = reviewImageRepository
                            .findByReviewReviewId(review.getReviewId())
                            .stream()
                            .map(ReviewImage::getImageUrl)
                            .toList();

                    return toResponse(review, imageUrls);
                });
    }

    // =====================================================
    // LẤY ĐÁNH GIÁ CỦA KHÁCH HÀNG ĐANG ĐĂNG NHẬP
    // =====================================================

    @Transactional(readOnly = true)
    public Optional<ReviewResponseDTO> findMyReviewByBookingId(
            Long bookingId,
            Long userId) {

        if (bookingId == null || bookingId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mã đơn dịch vụ không hợp lệ.");
        }

        if (userId == null || userId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được người dùng.");
        }

        // =================================================
        // 1. KIỂM TRA BOOKING
        // =================================================

        BookingInfoResponseDTO booking = bookingClient.getBookingDetail(bookingId);

        if (booking == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy đơn dịch vụ.");
        }

        // =================================================
        // 2. KIỂM TRA QUYỀN SỞ HỮU BOOKING
        // =================================================

        if (!Objects.equals(
                booking.getCustomerId(),
                userId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền xem đánh giá của đơn này.");
        }

        // =================================================
        // 3. KIỂM TRA TRẠNG THÁI BOOKING
        // =================================================

        if (!"COMPLETED".equalsIgnoreCase(
                booking.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn dịch vụ chưa hoàn thành.");
        }

        // =================================================
        // 4. TÌM ĐÁNH GIÁ
        // =================================================

        Optional<Review> existingReview = reviewRepository.findByBookingId(bookingId);

        if (existingReview.isEmpty()) {
            return Optional.empty();
        }

        Review review = existingReview.get();

        // =================================================
        // 5. KIỂM TRA CHỦ SỞ HỮU ĐÁNH GIÁ
        // =================================================

        if (!Objects.equals(
                review.getUserId(),
                userId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Dữ liệu đánh giá của đơn dịch vụ không nhất quán.");
        }

        // =================================================
        // 6. LẤY HÌNH ẢNH ĐÁNH GIÁ
        // =================================================

        List<String> imageUrls = reviewImageRepository
                .findByReviewReviewId(
                        review.getReviewId())
                .stream()
                .map(ReviewImage::getImageUrl)
                .toList();

        // =================================================
        // 7. TRẢ DỮ LIỆU
        // =================================================
        boolean helpfulByCurrentUser =
                reviewHelpfulRepository
                        .existsByReviewReviewIdAndUserId(
                                review.getReviewId(),
                                userId
                        );

        return Optional.of(
                buildReviewResponse(
                        review,
                        imageUrls,
                        helpfulByCurrentUser,
                        booking.getPackageName()
                )
        );
    }

    private void deleteUploadedReviewImages(List<String> imageUrls) {

        if (imageUrls == null || imageUrls.isEmpty()) {
            return;
        }

        Path baseDir = Paths.get(reviewUploadDir)
                .toAbsolutePath()
                .normalize();

        for (String imageUrl : imageUrls) {
            try {
                if (imageUrl == null || imageUrl.isBlank()) {
                    continue;
                }

                String relativePath = imageUrl;

                String prefix = "/uploads/reviews/";

                if (relativePath.startsWith(prefix)) {
                    relativePath = relativePath.substring(prefix.length());
                }

                Path path = baseDir
                        .resolve(relativePath)
                        .normalize();

                if (!path.startsWith(baseDir)) {
                    throw new RuntimeException(
                            "Đường dẫn file review không hợp lệ");
                }

                Files.deleteIfExists(path);

            } catch (Exception e) {

                log.warn(
                        "Không thể xóa ảnh review: imageUrl={}",
                        imageUrl,
                        e
                );
            }
        }
    }

    // @Transactional(readOnly = true)
    // public List<ReviewResponseDTO> getReviewsByServiceId(Long serviceId) {
    // List<Review> reviews = reviewRepository
    // .findByServiceIdAndStatusOrderByCreatedAtDesc(
    // serviceId,
    // ReviewStatus.VISIBLE);

    // return reviews.stream()
    // .map(review -> {
    // List<String> imageUrls = reviewImageRepository
    // .findByReviewReviewId(review.getReviewId())
    // .stream()
    // .map(ReviewImage::getImageUrl)
    // .toList();

    // return toResponse(review, imageUrls);
    // })
    // .toList();
    // }

    @Transactional
    public ReviewResponseDTO markHelpful(
            Long reviewId,
            Long userId
    ) {

        if (userId == null) {

            throw new RuntimeException(
                    "Thiếu userId"
            );
        }

        // =====================================================
        // 1. KHÓA REVIEW TRƯỚC KHI CẬP NHẬT
        // =====================================================

        Review review =
                reviewRepository
                        .findByIdForUpdate(reviewId)
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Không tìm thấy đánh giá"
                                )
                        );

        // =====================================================
        // 2. KIỂM TRA QUYỀN ĐÁNH DẤU HỮU ÍCH
        // =====================================================

        if (Objects.equals(
                review.getUserId(),
                userId
        )) {

            throw new RuntimeException(
                    "Bạn không thể đánh dấu hữu ích đánh giá của chính mình"
            );
        }

        // =====================================================
        // 3. KIỂM TRA ĐÃ ĐÁNH DẤU HỮU ÍCH CHƯA
        // =====================================================

        boolean alreadyHelpful =
                reviewHelpfulRepository
                        .existsByReviewReviewIdAndUserId(
                                reviewId,
                                userId
                        );

        if (alreadyHelpful) {

            throw new RuntimeException(
                    "Bạn đã đánh dấu hữu ích đánh giá này rồi"
            );
        }

        // =====================================================
        // 4. LƯU LƯỢT HỮU ÍCH
        // =====================================================

        ReviewHelpful helpful =
                ReviewHelpful.builder()
                        .review(review)
                        .userId(userId)
                        .build();

        reviewHelpfulRepository.save(helpful);

        // =====================================================
        // 5. CẬP NHẬT TỔNG LƯỢT HỮU ÍCH
        // =====================================================

        review.setHelpfulCount(
                review.getHelpfulCount() == null
                        ? 1
                        : review.getHelpfulCount() + 1
        );

        reviewRepository.save(review);

        // =====================================================
        // 6. LẤY HÌNH ẢNH
        // =====================================================

        List<String> imageUrls =
                reviewImageRepository
                        .findByReviewReviewId(reviewId)
                        .stream()
                        .map(ReviewImage::getImageUrl)
                        .toList();

        // =====================================================
        // 7. TRẢ RESPONSE
        // =====================================================

        return toResponse(
                review,
                imageUrls,
                true
        );
    }

    @Transactional
    public ReviewResponseDTO unmarkHelpful(
            Long reviewId,
            Long userId
    ) {

        if (userId == null) {

            throw new RuntimeException(
                    "Thiếu userId"
            );
        }

        // =====================================================
        // 1. KHÓA REVIEW TRƯỚC KHI CẬP NHẬT
        // =====================================================

        Review review =
                reviewRepository
                        .findByIdForUpdate(reviewId)
                        .orElseThrow(
                                () -> new RuntimeException(
                                        "Không tìm thấy đánh giá"
                                )
                        );

        // =====================================================
        // 2. KIỂM TRA LƯỢT HỮU ÍCH
        // =====================================================

        boolean alreadyHelpful =
                reviewHelpfulRepository
                        .existsByReviewReviewIdAndUserId(
                                reviewId,
                                userId
                        );

        if (!alreadyHelpful) {

            throw new RuntimeException(
                    "Bạn chưa đánh dấu hữu ích đánh giá này"
            );
        }

        // =====================================================
        // 3. XÓA LƯỢT HỮU ÍCH
        // =====================================================

        reviewHelpfulRepository
                .deleteByReviewReviewIdAndUserId(
                        reviewId,
                        userId
                );

        // =====================================================
        // 4. CẬP NHẬT TỔNG LƯỢT HỮU ÍCH
        // =====================================================

        int currentCount =
                review.getHelpfulCount() == null
                        ? 0
                        : review.getHelpfulCount();

        review.setHelpfulCount(
                Math.max(
                        0,
                        currentCount - 1
                )
        );

        reviewRepository.save(review);

        // =====================================================
        // 5. LẤY HÌNH ẢNH
        // =====================================================

        List<String> imageUrls =
                reviewImageRepository
                        .findByReviewReviewId(reviewId)
                        .stream()
                        .map(ReviewImage::getImageUrl)
                        .toList();

        // =====================================================
        // 6. TRẢ RESPONSE
        // =====================================================

        return toResponse(
                review,
                imageUrls,
                false
        );
    }

    @Transactional(readOnly = true)
    public List<ReviewResponseDTO> getReviewsByServiceId(
            Long serviceId,
            Long currentUserId
    ) {

        List<Review> reviews =
                reviewRepository
                        .findByServiceIdAndStatusOrderByCreatedAtDesc(
                                serviceId,
                                ReviewStatus.VISIBLE
                        );

        if (reviews.isEmpty()) {
            return List.of();
        }

        // =====================================================
        // 1. LẤY HÌNH ẢNH THEO NHÓM
        // =====================================================

        Map<Long, List<String>> imagesByReviewId =
                loadReviewImageUrls(reviews);

        // =====================================================
        // 2. LẤY LƯỢT HỮU ÍCH THEO NHÓM
        // =====================================================

        Set<Long> helpfulReviewIds =
                loadHelpfulReviewIds(
                        reviews,
                        currentUserId
                );

        // =====================================================
        // 3. CHUYỂN ĐỔI RESPONSE
        // =====================================================

        return reviews.stream()
                .map(review -> {

                    List<String> imageUrls =
                            imagesByReviewId.getOrDefault(
                                    review.getReviewId(),
                                    List.of()
                            );

                    boolean helpfulByCurrentUser =
                            helpfulReviewIds.contains(
                                    review.getReviewId()
                            );

                    return toResponse(
                            review,
                            imageUrls,
                            helpfulByCurrentUser
                    );
                })
                .toList();
    }

    @Transactional
    public ReviewResponseDTO replyReview(Long reviewId, Long providerId, String replyContent) {
        if (providerId == null) {
            throw new RuntimeException("Thiếu providerId");
        }

        if (replyContent == null || replyContent.trim().isEmpty()) {
            throw new RuntimeException("Nội dung phản hồi không được để trống");
        }

        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đánh giá"));

        if (!Objects.equals(review.getProviderId(), providerId)) {
            throw new RuntimeException("Bạn không có quyền phản hồi đánh giá này");
        }

        ReviewModerationResponseDTO moderationResult = moderationClient.moderateReviewReply(
                ReviewReplyModerationRequestDTO.builder()
                        .reviewId(review.getReviewId())
                        .providerId(providerId)
                        .replyContent(replyContent.trim())
                        .build());

        if (!"SAFE".equalsIgnoreCase(moderationResult.getDecision())) {
            throw new RuntimeException("Nội dung phản hồi không phù hợp, vui lòng chỉnh sửa lại.");
        }

        ReviewReply reply = reviewReplyRepository
                .findByReviewReviewId(reviewId)
                .orElse(
                        ReviewReply.builder()
                                .review(review)
                                .providerId(providerId)
                                .build());

        reply.setReplyContent(replyContent.trim());
        reply.setModerationStatus(ModerationStatus.SAFE);

        reviewReplyRepository.save(reply);
        review.setReply(reply);

        List<String> imageUrls = reviewImageRepository
                .findByReviewReviewId(review.getReviewId())
                .stream()
                .map(ReviewImage::getImageUrl)
                .toList();

        return toResponse(review, imageUrls);
    }

    @Transactional(readOnly = true)
    public List<StaffReviewResponseDTO> getStaffReviews(
            Long staffUserId
    ) {

        List<BookingReviewInfoResponseDTO> bookings =
                bookingClient.getStaffReviewBookings(
                        staffUserId
                );

        if (bookings == null || bookings.isEmpty()) {
            return List.of();
        }

        // =====================================================
        // 1. LẤY BOOKING ĐÃ HOÀN THÀNH
        // =====================================================

        List<Long> bookingIds =
                bookings.stream()
                        .filter(booking ->
                                "COMPLETED".equalsIgnoreCase(
                                        booking.getStatus()
                                )
                        )
                        .map(
                                BookingReviewInfoResponseDTO
                                        ::getBookingId
                        )
                        .distinct()
                        .toList();

        if (bookingIds.isEmpty()) {
            return List.of();
        }

        // =====================================================
        // 2. TẠO MAP TRA CỨU BOOKING
        // =====================================================

        Map<Long, BookingReviewInfoResponseDTO> bookingsById =
                new HashMap<>();

        for (BookingReviewInfoResponseDTO booking : bookings) {

            bookingsById.putIfAbsent(
                    booking.getBookingId(),
                    booking
            );
        }

        // =====================================================
        // 3. LẤY DANH SÁCH REVIEW
        // =====================================================

        List<Review> reviews =
                reviewRepository
                        .findByBookingIdInAndStatusOrderByCreatedAtDesc(
                                bookingIds,
                                ReviewStatus.VISIBLE
                        );

        if (reviews.isEmpty()) {
            return List.of();
        }

        // =====================================================
        // 4. LẤY HÌNH ẢNH THEO NHÓM
        // =====================================================

        Map<Long, List<String>> imagesByReviewId =
                loadReviewImageUrls(reviews);

        // =====================================================
        // 5. CHUYỂN ĐỔI DTO
        // =====================================================

        return reviews.stream()
                .map(review -> {

                    BookingReviewInfoResponseDTO booking =
                            bookingsById.get(
                                    review.getBookingId()
                            );

                    List<String> reviewImages =
                            imagesByReviewId.getOrDefault(
                                    review.getReviewId(),
                                    List.of()
                            );

                    ReviewReply reply =
                            review.getReply();

                    return StaffReviewResponseDTO
                            .builder()
                            .reviewId(
                                    review.getReviewId()
                            )
                            .bookingId(
                                    review.getBookingId()
                            )
                            .customerId(
                                    review.getUserId()
                            )
                            .customerName(
                                    booking != null
                                            ? booking.getCustomerName()
                                            : maskUser(review.getUserId())
                            )
                            .serviceId(
                                    review.getServiceId()
                            )
                            .serviceName(
                                    booking != null
                                            ? booking.getServiceName()
                                            : null
                            )
                            .serviceImage(
                                    booking != null
                                            ? booking.getServiceImage()
                                            : null
                            )
                            .packageId(
                                    booking != null
                                            ? booking.getPackageId()
                                            : null
                            )
                            .packageName(
                                    booking != null
                                            ? booking.getPackageName()
                                            : null
                            )
                            .rating(
                                    review.getRating()
                            )
                            .comment(
                                    review.getComment()
                            )
                            .reviewImages(
                                    reviewImages
                            )
                            .reply(
                                    reply != null
                                            ? reply.getReplyContent()
                                            : null
                            )
                            .replyAt(
                                    reply != null
                                            ? reply.getCreatedAt()
                                            : null
                            )
                            .createdAt(
                                    review.getCreatedAt()
                            )
                            .build();
                })
                .toList();
    }

    // =====================================================
    // COUNT CUSTOMER REVIEWS
    // =====================================================

    @Transactional(readOnly = true)
    public long countCustomerReviews(Long userId) {

        if (userId == null || userId <= 0) {

            throw new IllegalArgumentException(
                    "User ID không hợp lệ.");
        }

        return reviewRepository
                .countByUserIdAndStatusAndModerationStatus(
                        userId,
                        ReviewStatus.VISIBLE,
                        ModerationStatus.SAFE);
    }

    // =====================================================
    // THỜI HẠN ĐÁNH GIÁ
    // =====================================================

    private LocalDateTime calculateReviewDeadline(
            LocalDateTime completedAt) {

        if (completedAt == null) {
            return null;
        }

        return completedAt.plusDays(reviewDeadlineDays);
    }

    private boolean isReviewExpired(
            LocalDateTime reviewDeadline) {

        return reviewDeadline != null
                && !LocalDateTime.now().isBefore(reviewDeadline);
    }

    private void validateReviewDeadline(
            BookingInfoResponseDTO booking) {

        LocalDateTime reviewDeadline = calculateReviewDeadline(
                booking.getCompletedAt());

        if (reviewDeadline == null) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không xác định được thời điểm hoàn thành đơn dịch vụ.");
        }

        if (isReviewExpired(reviewDeadline)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đã hết thời hạn đánh giá dịch vụ.");
        }
    }

    // =====================================================
    // KIỂM TRA QUYỀN ĐÁNH GIÁ CỦA KHÁCH HÀNG
    // =====================================================

    @Transactional(readOnly = true)
    public ReviewEligibilityResponseDTO getReviewEligibility(
            Long bookingId,
            Long userId) {

        // =================================================
        // 1. KIỂM TRA THÔNG TIN ĐẦU VÀO
        // =================================================

        if (bookingId == null || bookingId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mã đơn dịch vụ không hợp lệ.");
        }

        if (userId == null || userId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được người dùng.");
        }

        // =================================================
        // 2. LẤY THÔNG TIN BOOKING
        // =================================================

        BookingInfoResponseDTO booking = bookingClient.getBookingDetail(bookingId);

        if (booking == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy đơn dịch vụ.");
        }

        // =================================================
        // 3. KIỂM TRA QUYỀN SỞ HỮU
        // =================================================

        if (!Objects.equals(
                booking.getCustomerId(),
                userId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền truy cập đơn dịch vụ này.");
        }

        // =====================================================
        // 4. KIỂM TRA TRẠNG THÁI ĐÁNH GIÁ
        // =====================================================

        Optional<ReviewOwnershipDTO> existingReview =
                reviewRepository.findOwnershipByBookingId(
                        bookingId
                );

        if (existingReview.isPresent()
                && !Objects.equals(
                        existingReview.get().userId(),
                        userId
                )) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Dữ liệu đánh giá của đơn dịch vụ không nhất quán."
            );
        }

        boolean reviewed =
                existingReview.isPresent();

        boolean completed =
                "COMPLETED".equalsIgnoreCase(
                        booking.getStatus()
                );

        // =================================================
        // 5. TÍNH THỜI HẠN ĐÁNH GIÁ
        // =================================================

        LocalDateTime checkedAt = LocalDateTime.now();

        LocalDateTime completedAt = booking.getCompletedAt();

        LocalDateTime reviewDeadline = completed
                ? calculateReviewDeadline(completedAt)
                : null;

        boolean reviewExpired = !reviewed
                && completed
                && reviewDeadline != null
                && !checkedAt.isBefore(reviewDeadline);

        // =================================================
        // 6. KIỂM TRA ĐIỀU KIỆN ĐÁNH GIÁ
        // =================================================

        boolean canReview = completed
                && !reviewed
                && reviewDeadline != null
                && !reviewExpired;

        String reason = null;

        if (reviewed) {

            reason = "ALREADY_REVIEWED";

        } else if (!completed) {

            reason = "BOOKING_NOT_COMPLETED";

        } else if (reviewDeadline == null) {

            reason = "COMPLETION_TIME_MISSING";

        } else if (reviewExpired) {

            reason = "REVIEW_EXPIRED";
        }

        // =================================================
        // 7. TRẢ KẾT QUẢ
        // =================================================

        return ReviewEligibilityResponseDTO.builder()
                .bookingId(bookingId)
                .reviewed(reviewed)
                .canReview(canReview)
                .reviewExpired(reviewExpired)
                .completedAt(completedAt)
                .reviewDeadline(reviewDeadline)
                .checkedAt(checkedAt)
                .reason(reason)
                .build();
    }

    private Map<Long, List<String>> loadReviewImageUrls(
        List<Review> reviews
    ) {

        if (reviews.isEmpty()) {
            return Map.of();
        }

        List<Long> reviewIds =
                reviews.stream()
                        .map(Review::getReviewId)
                        .distinct()
                        .toList();

        Map<Long, List<String>> result =
                new HashMap<>();

        final int batchSize = Math.max(
                1,
                reviewBatchSize
        );

        for (
                int start = 0;
                start < reviewIds.size();
                start += batchSize
        ) {

            int end =
                    Math.min(
                            start + batchSize,
                            reviewIds.size()
                    );

            List<Long> batch =
                    reviewIds.subList(
                            start,
                            end
                    );

            List<ReviewImage> images =
                    reviewImageRepository
                            .findByReviewReviewIdIn(batch);

            for (ReviewImage image : images) {

                Long reviewId =
                        image.getReview()
                                .getReviewId();

                result.computeIfAbsent(
                        reviewId,
                        key -> new ArrayList<>()
                ).add(
                        image.getImageUrl()
                );
            }
        }

        return result;
    }


    private Set<Long> loadHelpfulReviewIds(
        List<Review> reviews,
        Long currentUserId
    ) {

        if (currentUserId == null
                || reviews.isEmpty()) {

            return Set.of();
        }

        List<Long> reviewIds =
                reviews.stream()
                        .map(Review::getReviewId)
                        .distinct()
                        .toList();

        Set<Long> result =
                new HashSet<>();

        final int batchSize = Math.max(
                1,
                reviewBatchSize
        );

        for (
                int start = 0;
                start < reviewIds.size();
                start += batchSize
        ) {

            int end =
                    Math.min(
                            start + batchSize,
                            reviewIds.size()
                    );

            List<Long> batch =
                    reviewIds.subList(
                            start,
                            end
                    );

            result.addAll(
                    reviewHelpfulRepository
                            .findHelpfulReviewIds(
                                    currentUserId,
                                    batch
                            )
            );
        }

        return result;
    }

}
