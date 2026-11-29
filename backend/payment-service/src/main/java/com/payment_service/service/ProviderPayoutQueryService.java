package com.payment_service.service;

import com.payment_service.client.ProviderClient;
import com.payment_service.dto.ProviderIdentityDTO;
import com.payment_service.dto.ProviderPayoutResponseDTO;
import com.payment_service.enums.ProviderPayoutStatus;
import com.payment_service.repository.ProviderPayoutRepository;

import feign.FeignException;
import lombok.RequiredArgsConstructor;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ProviderPayoutQueryService {

    // Mốc dùng khi không lọc theo thời gian (lấy tất cả).
    private static final LocalDateTime MIN_TIME =
            LocalDateTime.of(2000, 1, 1, 0, 0);

    private static final LocalDateTime MAX_TIME =
            LocalDateTime.of(2100, 1, 1, 0, 0);

    private final ProviderPayoutRepository payoutRepository;
    private final ProviderClient providerClient;

    // Danh sách khoản thu nhập của provider đang đăng nhập.
    // from/to có thể null. Khoảng lọc là [from, to).
    @Transactional(readOnly = true)
    public Page<ProviderPayoutResponseDTO> getMyPayouts(
            Long authId,
            LocalDateTime from,
            LocalDateTime to,
            int page,
            int size) {

        Long profileId = resolveProfileId(authId);

        LocalDateTime start = normalizeFrom(from);
        LocalDateTime end = normalizeTo(to);
        validateRange(start, end);

        int safeSize = Math.min(Math.max(size, 1), 50);

        return payoutRepository
                .findByProviderIdAndPeriod(
                        profileId,
                        start,
                        end,
                        PageRequest.of(Math.max(page, 0), safeSize))
                .map(ProviderPayoutResponseDTO::from);
    }

    // Tổng tiền provider đã nhận trong khoảng thời gian.
    @Transactional(readOnly = true)
    public Map<String, Object> getMySummary(
            Long authId,
            LocalDateTime from,
            LocalDateTime to) {

        Long profileId = resolveProfileId(authId);

        LocalDateTime start = normalizeFrom(from);
        LocalDateTime end = normalizeTo(to);
        validateRange(start, end);

                ProviderPayoutStatus done = ProviderPayoutStatus.COMPLETED;

        // Tiền đơn online sàn đã chuyển vào ví (đã trừ phí).
        BigDecimal totalReceived = payoutRepository
                .sumOnlineNetInPeriod(profileId, done, start, end);

        BigDecimal onlineFee = payoutRepository
                .sumOnlineFeeInPeriod(profileId, done, start, end);

        // Tiền mặt thợ tự thu và phí sàn bị trừ vào ví.
        BigDecimal cashCollected = payoutRepository
                .sumCashGrossInPeriod(profileId, done, start, end);

        BigDecimal cashFee = payoutRepository
                .sumCashFeeInPeriod(profileId, done, start, end);

        return Map.of(
                "providerId", profileId,
                "totalReceived", totalReceived,
                "onlineFee", onlineFee,
                "cashCollected", cashCollected,
                "cashFee", cashFee,
                "totalFee", onlineFee.add(cashFee),
                "currency", "VND"
        );
    }

    private LocalDateTime normalizeFrom(LocalDateTime from) {
        return from != null ? from : MIN_TIME;
    }

    private LocalDateTime normalizeTo(LocalDateTime to) {
        return to != null ? to : MAX_TIME;
    }

    private void validateRange(LocalDateTime from, LocalDateTime to) {
        if (!to.isAfter(from)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian không hợp lệ.");
        }
    }

    // Đổi authId (từ JWT) sang profileId của provider.
    private Long resolveProfileId(Long authId) {

        if (authId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được người dùng.");
        }

        try {
            ProviderIdentityDTO identity =
                    providerClient.getIdentityByUserId(authId);

            if (identity == null || identity.profileId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Tài khoản này không phải provider.");
            }

            return identity.profileId();

        } catch (FeignException.NotFound ex) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tài khoản này không phải provider.");
        }
    }
}