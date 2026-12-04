package com.payment_service.service;

import com.payment_service.client.ProviderClient;
import com.payment_service.dto.ProviderIdentityDTO;
import com.payment_service.entity.Payment;
import com.payment_service.entity.ProviderPayout;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.enums.ProviderPayoutStatus;
import com.payment_service.enums.WalletTransactionSource;
import com.payment_service.enums.WalletTransactionType;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.repository.ProviderPayoutRepository;
import com.payment_service.util.ProviderPayoutCodeGenerator;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProviderPayoutService {

    private final PaymentRepository paymentRepository;
    private final ProviderPayoutRepository payoutRepository;
    private final ProviderPayoutCodeGenerator codeGenerator;
    private final ProviderClient providerClient;
    private final ProviderWalletSettlementService walletSettlementService;
    private final PlatformFeeService platformFeeService;
    private final PaymentNotificationOutboxService notificationOutboxService;

    // Công tắc tổng.
    @Value("${payment.provider-payout.enabled:false}")
    private boolean enabled;

    /**
     * Quyết toán một đơn đã hoàn thành cho provider.
     *
     * - Đơn SEPAY (đã PAID): ví provider được CỘNG (tiền đơn - phí sàn).
     * - Đơn CASH: provider đã cầm tiền mặt, ví bị TRỪ phí sàn
     *   (ví có thể âm = provider đang nợ sàn).
     *
     * Gọi nhiều lần cho cùng một đơn vẫn chỉ có 1 payout.
     */
    @Transactional
    public ProviderPayout createForBooking(Long bookingId) {

        if (!enabled) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Chức năng trả tiền provider đang tắt."
            );
        }

        if (bookingId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "bookingId không hợp lệ."
            );
        }

        // 1. Tìm Payment của đơn.
        Payment found = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy thanh toán của đơn."
                ));

        // 2. Đã có payout cho đơn này thì trả lại, không làm gì thêm.
        var existing = payoutRepository.findByBookingId(bookingId);

        if (existing.isPresent()) {
            return existing.get();
        }

        PaymentMethod method = found.getPaymentMethod();

        if (method != PaymentMethod.SEPAY && method != PaymentMethod.CASH) {
            log.info(
                    "Bỏ qua payout: đơn {} có hình thức thanh toán không hỗ trợ ({}).",
                    bookingId,
                    method
            );
            return null;
        }

        // 3. Tìm authId của provider (ví được gắn theo authId).
        Long authId = resolveProviderAuthId(found.getProviderId());

        // 4. Khóa Payment để hai yêu cầu cùng lúc không chạy song song.
        Payment payment = paymentRepository
                .findByIdForUpdate(found.getPaymentId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy thanh toán của đơn."
                ));

        // Kiểm tra lại sau khi có khóa.
        var existingAfterLock = payoutRepository.findByBookingId(bookingId);

        if (existingAfterLock.isPresent()) {
            return existingAfterLock.get();
        }

        // 5. Đơn SEPAY: khách phải thanh toán xong.
        if (method == PaymentMethod.SEPAY
                && payment.getStatus() != PaymentStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Thanh toán chưa ở trạng thái PAID, không thể trả tiền provider."
            );
        }

        BigDecimal amount = payment.getAmount();

        if (amount == null || amount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Số tiền thanh toán không hợp lệ."
            );
        }

        if (!"VND".equalsIgnoreCase(payment.getCurrency())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Chỉ hỗ trợ tiền tệ VND."
            );
        }

        // 6. Tính phí sàn theo tỷ lệ admin đang cấu hình.
        BigDecimal feeRate = platformFeeService.getCurrentRate();

        BigDecimal platformFee = amount
                .multiply(feeRate)
                .setScale(0, RoundingMode.HALF_UP);

        BigDecimal netAmount = amount.subtract(platformFee);

        LocalDateTime now = LocalDateTime.now();
        String payoutCode = codeGenerator.generate();

        ProviderPayout payout = ProviderPayout.builder()
                .paymentId(payment.getPaymentId())
                .bookingId(bookingId)
                .providerId(payment.getProviderId())
                .payoutCode(payoutCode)
                .grossAmount(amount)
                .platformFee(platformFee)
                .netAmount(netAmount)
                .currency(payment.getCurrency())
                .paymentMethod(method.name())
                .feeRate(feeRate)
                .status(ProviderPayoutStatus.COMPLETED)
                .completedAt(now)
                .createdAt(now)
                .updatedAt(now)
                .build();

        ProviderPayout saved = payoutRepository.save(payout);

        // 7. Cập nhật ví provider.
        if (method == PaymentMethod.SEPAY) {

            // Sàn đang giữ tiền: chuyển phần của provider vào ví.
            walletSettlementService.apply(
                    authId,
                    netAmount,
                    WalletTransactionType.RECEIVE,
                    WalletTransactionSource.OCEAN_PAYMENT,
                    payoutCode,
                    "Nhận tiền đơn #" + bookingId + " (đã trừ phí sàn)"
            );

            notificationOutboxService.enqueueProviderPayoutReceived(
                    authId, bookingId, payoutCode, netAmount, platformFee);

        } else {

            // Provider đang giữ tiền mặt: trừ phần sàn được hưởng.
            walletSettlementService.apply(
                    authId,
                    platformFee.negate(),
                    WalletTransactionType.ADJUSTMENT,
                    WalletTransactionSource.SYSTEM,
                    payoutCode,
                    "Phí sàn đơn tiền mặt #" + bookingId
            );

             notificationOutboxService.enqueueProviderFeeDeducted(
                    authId, bookingId, payoutCode, platformFee);
        }

        log.info(
                "Đã quyết toán {} cho provider {}, đơn {} ({}), phí {} ({}), thực nhận {}.",
                saved.getPayoutCode(),
                saved.getProviderId(),
                bookingId,
                method,
                platformFee,
                feeRate,
                netAmount
        );

        return saved;
    }

    private Long resolveProviderAuthId(Long profileId) {

        if (profileId == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn chưa có provider."
            );
        }

        try {

            ProviderIdentityDTO identity =
                    providerClient.getIdentityByProfileId(profileId);

            if (identity == null || identity.authId() == null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Không xác định được tài khoản của provider."
                );
            }

            return identity.authId();

        } catch (FeignException.NotFound exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không tìm thấy provider " + profileId + "."
            );

        } catch (FeignException exception) {

            // Lỗi tạm thời: để booking-service tự thử lại sau.
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không gọi được provider-service, sẽ thử lại."
            );
        }
    }
}