package com.auth_service.service;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.server.ResponseStatusException;

import com.auth_service.dto.reputation.CustomerReputationResponseDTO;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.entity.AuthReputationPenaltyEvent;
import com.auth_service.repository.AuthReputationPenaltyEventRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomerReputationService {

    private static final int DEFAULT_SCORE = 100;

    private static final int BOOM_PENALTY = 15;

    private static final int COMPLETED_REWARD = 5;

    private static final int COD_MIN_SCORE = 70;
    private static final int ON_THE_WAY_CANCEL_PENALTY = 5;

    private final AuthReputationPenaltyEventRepository authReputationPenaltyEventRepository;

    private final AuthUserRepository authUserRepository;

    /**
     * Lấy trạng thái điểm uy tín và quyền đặt dịch vụ.
     */
    @Transactional(readOnly = true)
    public CustomerReputationResponseDTO getReputation(
            Long customerId
    ) {
        AuthUser customer = getCustomerOrThrow(customerId);

        return toResponse(
                customer,
                "Lấy thông tin uy tín thành công"
        );
    }

    private CustomerReputationResponseDTO buildResponse(
                AuthUser customer,
                String message
        ) {
        int score =
                customer.getReputationScore() == null
                        ? 100
                        : customer.getReputationScore();

        LocalDateTime now =
                LocalDateTime.now();

        boolean bookingBlocked =
                customer.getBookingBlockedUntil() != null
                        && customer
                                .getBookingBlockedUntil()
                                .isAfter(now);

        boolean codAllowed =
                score >= 70
                        && !bookingBlocked;

        return CustomerReputationResponseDTO
                .builder()
                .customerId(
                        customer.getAuthId()
                )
                .reputationScore(score)
                .codAllowed(codAllowed)
                .bookingBlocked(
                        bookingBlocked
                )
                .bookingBlockedUntil(
                        customer
                                .getBookingBlockedUntil()
                )
                .message(message)
                .build();
        }

    /**
     * Booking được xác nhận BOOM:
     * - trừ 15 điểm;
     * - dựa trên điểm mới để xác định thời gian khóa tạo đơn.
     *
     * Hàm này chỉ được Booking Service gọi sau khi booking
     * đã được xác nhận BOOM hợp lệ.
     */
    @Transactional
    public CustomerReputationResponseDTO applyBoomPenalty(
            Long customerId
    ) {
        AuthUser customer = getCustomerForUpdateOrThrow(
                customerId
        );

        int currentScore = normalizeScore(
                customer.getReputationScore()
        );

        int newScore = Math.max(
                currentScore - BOOM_PENALTY,
                0
        );

        customer.setReputationScore(newScore);

        int blockedDays = calculateBlockedDays(newScore);

        if (blockedDays > 0) {
            LocalDateTime newBlockedUntil =
                    LocalDateTime.now()
                            .plusDays(blockedDays);

            /*
             * Nếu khách đang có thời hạn khóa dài hơn,
             * không được rút ngắn thời hạn hiện tại.
             */
            LocalDateTime currentBlockedUntil =
                    customer.getBookingBlockedUntil();

            if (currentBlockedUntil == null
                    || newBlockedUntil.isAfter(
                            currentBlockedUntil
                    )) {
                customer.setBookingBlockedUntil(
                        newBlockedUntil
                );
            }
        }

        AuthUser savedCustomer =
                authUserRepository.save(customer);

        return toResponse(
                savedCustomer,
                blockedDays > 0
                        ? "Đã trừ 15 điểm và khóa tạo đơn "
                                + blockedDays + " ngày"
                        : "Đã trừ 15 điểm uy tín"
        );
    }

    /**
         * Trừ 5 điểm khi khách chủ động hủy đơn
         * trong thời gian chờ sau khi người thực hiện đã đến.
         */
        @Transactional
        public CustomerReputationResponseDTO
        applyArrivalCancellationPenalty(
                Long customerId
        ) {
        AuthUser customer =
                authUserRepository
                        .findByIdForUpdate(customerId)
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Không tìm thấy khách hàng có id: "
                                                + customerId
                                )
                        );

        int currentScore =
                customer.getReputationScore() == null
                        ? 100
                        : customer.getReputationScore();

        int newScore =
                Math.max(
                        0,
                        currentScore - 5
                );

        customer.setReputationScore(newScore);
        customer.setUpdatedAt(
                LocalDateTime.now()
        );

        /*
        * Cập nhật quyền của khách dựa vào điểm mới.
        *
        * Theo cấu trúc hiện tại:
        * - dưới 70 điểm: không cho COD
        * - bookingBlocked được xác định từ bookingBlockedUntil
        *
        * Hủy trong thời gian chờ chỉ trừ 5 điểm,
        * chưa tự khóa quyền đặt đơn.
        */
        AuthUser savedCustomer =
                authUserRepository.save(customer);

        return buildResponse(
                savedCustomer,
                "Khách bị trừ 5 điểm uy tín do hủy đơn "
                        + "trong thời gian chờ. "
                        + "Điểm hiện tại: "
                        + newScore
        );
        }

    /**
     * Booking hoàn thành thành công:
     * - cộng 5 điểm;
     * - tối đa 100;
     * - không tự xóa thời gian khóa đang còn hiệu lực.
     */
    @Transactional
    public CustomerReputationResponseDTO applyCompletedReward(
            Long customerId
    ) {
        AuthUser customer = getCustomerForUpdateOrThrow(
                customerId
        );

        int currentScore = normalizeScore(
                customer.getReputationScore()
        );

        int newScore = Math.min(
                currentScore + COMPLETED_REWARD,
                100
        );

        customer.setReputationScore(newScore);

        AuthUser savedCustomer =
                authUserRepository.save(customer);

        return toResponse(
                savedCustomer,
                "Đã cộng 5 điểm uy tín"
        );
    }

    private int calculateBlockedDays(
            int scoreAfterBoom
    ) {
        if (scoreAfterBoom < 10) {
            return 30;
        }

        if (scoreAfterBoom < 30) {
            return 10;
        }

        if (scoreAfterBoom < 50) {
            return 5;
        }

        return 0;
    }

    private int normalizeScore(
            Integer score
    ) {
        if (score == null) {
            return DEFAULT_SCORE;
        }

        return Math.max(
                0,
                Math.min(score, 100)
        );
    }

    private AuthUser getCustomerOrThrow(
            Long customerId
    ) {
        AuthUser customer = authUserRepository
                .findById(customerId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Không tìm thấy khách hàng: "
                                        + customerId
                        )
                );

        validateCustomerRole(customer);

        return customer;
    }

    private AuthUser getCustomerForUpdateOrThrow(
            Long customerId
    ) {
        AuthUser customer = authUserRepository
                .findByIdForUpdate(customerId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Không tìm thấy khách hàng: "
                                        + customerId
                        )
                );

        validateCustomerRole(customer);

        return customer;
    }

    private void validateCustomerRole(
            AuthUser customer
    ) {
        if (customer.getRole() == null
                || customer.getRole().getName() == null
                || !"CUSTOMER".equalsIgnoreCase(
                        customer.getRole().getName()
                )) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tài khoản không phải khách hàng"
            );
        }
    }

    private CustomerReputationResponseDTO toResponse(
            AuthUser customer,
            String message
    ) {
        int score = normalizeScore(
                customer.getReputationScore()
        );

        LocalDateTime now = LocalDateTime.now();

        boolean bookingBlocked =
                customer.getBookingBlockedUntil() != null
                && customer.getBookingBlockedUntil()
                        .isAfter(now);

        boolean codAllowed =
                score >= COD_MIN_SCORE;

        return CustomerReputationResponseDTO
                .builder()
                .customerId(customer.getAuthId())
                .reputationScore(score)
                .codAllowed(codAllowed)
                .bookingBlocked(bookingBlocked)
                .bookingBlockedUntil(
                        customer.getBookingBlockedUntil()
                )
                .message(message)
                .build();
    }

        // =========================================================
        // HỦY ON_THE_WAY - TRỪ 5 ĐIỂM
        // =========================================================


        /**
         * Hủy đơn khi người thực hiện đang di chuyển.
         * Giữ API cũ để không ảnh hưởng INSTANT.
         */
        @Transactional
        public CustomerReputationResponseDTO
        applyOnTheWayCancellationPenalty(
                Long customerId,
                Long bookingId
        ) {
        return applyCancellationPenaltyInternal(
                customerId,
                bookingId,
                "ON_THE_WAY_CANCEL"
        );
        }

        /**
         * Hủy SCHEDULED đã xác nhận trong vòng 4 giờ.
         */
        @Transactional
        public CustomerReputationResponseDTO
        applyScheduledLateCancellationPenalty(
                Long customerId,
                Long bookingId
        ) {
        return applyCancellationPenaltyInternal(
                customerId,
                bookingId,
                "SCHEDULED_LATE_CANCEL"
        );
        }

        /**
         * Dùng chung cơ chế trừ 5 điểm và chống trùng.
         */
        private CustomerReputationResponseDTO
        applyCancellationPenaltyInternal(
                Long customerId,
                Long bookingId,
                String penaltyType
        ) {
        if (customerId == null || bookingId == null
                || customerId <= 0 || bookingId <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "customerId hoặc bookingId không hợp lệ."
                );
        }

        AuthUser customer =
                getCustomerForUpdateOrThrow(customerId);

        // Chống trừ điểm nhiều lần cho cùng bookingId.
        AuthReputationPenaltyEvent existing =
                authReputationPenaltyEventRepository
                        .findById(bookingId)
                        .orElse(null);

        if (existing != null) {
                if (!customerId.equals(existing.getCustomerId())
                        || !penaltyType.equals(existing.getPenaltyType())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã có dữ liệu trừ điểm không khớp."
                );
                }

                return toResponse(
                        customer,
                        "Booking đã được xử lý trừ điểm trước đó."
                );
        }

        int currentScore =
                normalizeScore(customer.getReputationScore());

        int newScore = Math.max(
                0,
                currentScore - ON_THE_WAY_CANCEL_PENALTY
        );

        LocalDateTime now = LocalDateTime.now();

        customer.setReputationScore(newScore);
        customer.setUpdatedAt(now);

        authUserRepository.save(customer);

        AuthReputationPenaltyEvent event =
                new AuthReputationPenaltyEvent();

        event.setBookingId(bookingId);
        event.setCustomerId(customerId);
        event.setPenaltyType(penaltyType);
        event.setPenaltyPoints(ON_THE_WAY_CANCEL_PENALTY);
        event.setCreatedAt(now);

        authReputationPenaltyEventRepository.save(event);

        String message =
                "SCHEDULED_LATE_CANCEL".equals(penaltyType)
                        ? "Đã trừ 5 điểm uy tín do hủy lịch sát giờ."
                        : "Đã trừ 5 điểm uy tín do hủy khi đang di chuyển.";

        return toResponse(customer, message);
        }


}