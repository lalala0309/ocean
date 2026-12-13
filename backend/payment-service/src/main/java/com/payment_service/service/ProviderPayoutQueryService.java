
package com.payment_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.payment_service.client.ProviderClient;
import com.payment_service.config.BusinessTime;
import com.payment_service.dto.ProviderIdentityDTO;
import com.payment_service.dto.ProviderPayoutResponseDTO;
import com.payment_service.enums.ProviderPayoutStatus;
import com.payment_service.repository.ProviderPayoutRepository;

import feign.FeignException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderPayoutQueryService {

    // Mốc bắt đầu mặc định khi không lọc thời gian.
    private static final LocalDateTime MIN_TIME = LocalDateTime.of(2000, 1, 1, 0, 0);

    // Mốc kết thúc mặc định khi không lọc thời gian.
    private static final LocalDateTime MAX_TIME = LocalDateTime.of(2100, 1, 1, 0, 0);

    private final ProviderPayoutRepository payoutRepository;
    private final ProviderClient providerClient;
    private final BusinessTime businessTime;

    // ============================================================
    // DANH SÁCH THU NHẬP NHÀ CUNG CẤP
    // ============================================================

    /*
     * Lấy danh sách khoản thu nhập của nhà cung cấp đang đăng nhập.
     * Khoảng thời gian đầu vào sử dụng giờ nghiệp vụ [from, to).
     */
    @Transactional(readOnly = true)
    public Page<ProviderPayoutResponseDTO> getMyPayouts(
            Long authId,
            LocalDateTime from,
            LocalDateTime to,
            int page,
            int size) {

        // Xác định hồ sơ nhà cung cấp từ tài khoản đăng nhập.
        Long profileId = resolveProfileId(authId);

        // Chuẩn hóa và chuyển khoảng thời gian sang giờ lưu trữ.
        LocalDateTime start = normalizeFrom(from);

        LocalDateTime end = normalizeTo(to);

        validateRange(start, end);

        // Giữ nguyên giới hạn phân trang hiện tại.
        int safePage = Math.max(page, 0);

        int safeSize = Math.min(Math.max(size, 1), 50);

        return payoutRepository
                .findByProviderIdAndPeriod(
                        profileId,
                        start,
                        end,
                        PageRequest.of(safePage, safeSize))
                .map(ProviderPayoutResponseDTO::from);
    }

    // ============================================================
    // TỔNG HỢP THU NHẬP NHÀ CUNG CẤP
    // ============================================================

    // Tổng hợp thu nhập và phí sàn trong khoảng thời gian nghiệp vụ.
    @Transactional(readOnly = true)
    public Map<String, Object> getMySummary(
            Long authId,
            LocalDateTime from,
            LocalDateTime to) {

        Long profileId = resolveProfileId(authId);

        // Sử dụng cùng khoảng thời gian với danh sách thu nhập.
        LocalDateTime start = normalizeFrom(from);

        LocalDateTime end = normalizeTo(to);

        validateRange(start, end);

        ProviderPayoutStatus done = ProviderPayoutStatus.COMPLETED;

        // Tổng tiền thanh toán trực tuyến đã chuyển vào ví.
        BigDecimal totalReceived = payoutRepository.sumOnlineNetInPeriod(
                profileId,
                done,
                start,
                end);

        // Tổng phí sàn của các đơn thanh toán trực tuyến.
        BigDecimal onlineFee = payoutRepository.sumOnlineFeeInPeriod(
                profileId,
                done,
                start,
                end);

        // Tổng tiền mặt nhà cung cấp đã trực tiếp thu.
        BigDecimal cashCollected = payoutRepository.sumCashGrossInPeriod(
                profileId,
                done,
                start,
                end);

        // Tổng phí sàn của các đơn thanh toán tiền mặt.
        BigDecimal cashFee = payoutRepository.sumCashFeeInPeriod(
                profileId,
                done,
                start,
                end);

        // Tổng phí sàn từ các phương thức thanh toán.
        BigDecimal totalFee = onlineFee.add(cashFee);

        return Map.of(
                "providerId", profileId,
                "totalReceived", totalReceived,
                "onlineFee", onlineFee,
                "cashCollected", cashCollected,
                "cashFee", cashFee,
                "totalFee", totalFee,
                "currency", "VND");
    }

    // ============================================================
    // XỬ LÝ KHOẢNG THỜI GIAN
    // ============================================================

    // Chuyển mốc bắt đầu nghiệp vụ sang múi giờ lưu trữ.
    private LocalDateTime normalizeFrom(
            LocalDateTime from) {

        if (from == null) {
            return MIN_TIME;
        }

        return businessTime.toStorageTime(from);
    }

    // Chuyển mốc kết thúc nghiệp vụ sang múi giờ lưu trữ.
    private LocalDateTime normalizeTo(
            LocalDateTime to) {

        if (to == null) {
            return MAX_TIME;
        }

        return businessTime.toStorageTime(to);
    }

    // Kiểm tra tính hợp lệ của khoảng thời gian truy vấn.
    private void validateRange(
            LocalDateTime from,
            LocalDateTime to) {

        if (!to.isAfter(from)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian không hợp lệ.");
        }
    }

    // ============================================================
    // XÁC ĐỊNH NHÀ CUNG CẤP
    // ============================================================

    // Chuyển mã tài khoản đăng nhập sang mã hồ sơ nhà cung cấp.
    private Long resolveProfileId(Long authId) {

        if (authId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được người dùng.");
        }

        try {

            ProviderIdentityDTO identity = providerClient.getIdentityByUserId(
                    authId);

            if (identity == null
                    || identity.profileId() == null) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Tài khoản này không phải provider.");
            }

            return identity.profileId();

        } catch (FeignException.NotFound exception) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tài khoản này không phải provider.");
        }
    }
}
