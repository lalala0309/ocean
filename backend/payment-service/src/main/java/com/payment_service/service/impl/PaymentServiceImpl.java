
package com.payment_service.service.impl;

import com.payment_service.client.BookingClient;
import com.payment_service.config.PaymentProperties;
import com.payment_service.dto.CreatePaymentRequestDTO;
import com.payment_service.dto.CreatePaymentResponseDTO;
import com.payment_service.dto.PaymentDetailResponseDTO;
import com.payment_service.dto.PaymentQrResponseDTO;
import com.payment_service.dto.UpdateBookingPaymentStatusRequestDTO;
import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentStatusLog;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.repository.PaymentStatusLogRepository;
import com.payment_service.service.PaymentNotificationOutboxService;
import com.payment_service.service.PaymentService;
import com.payment_service.util.PaymentCodeGenerator;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {

    private static final String DEFAULT_CURRENCY = "VND";
    private static final long PAYMENT_EXPIRATION_MINUTES = 15;
    private static final int MAX_CODE_GENERATION_ATTEMPTS = 10;

    private final PaymentRepository paymentRepository;
    private final PaymentCodeGenerator paymentCodeGenerator;
    private final PaymentStatusLogRepository paymentStatusLogRepository;
    private final PaymentProperties paymentProperties;
    private final BookingClient bookingClient;
    private final PaymentNotificationOutboxService
        paymentNotificationOutboxService;

    @Value("${payment.test-mode:true}")
    private boolean testMode;

    // =====================================================
    // CREATE PAYMENT
    // =====================================================

    @Override
    @Transactional
    public CreatePaymentResponseDTO createPayment(
            CreatePaymentRequestDTO request
    ) {

        validateCreatePaymentRequest(request);

        Payment existingPayment = paymentRepository
                .findByBookingId(request.getBookingId())
                .orElse(null);

        if (existingPayment != null) {
            validateExistingPayment(existingPayment, request);
            return toCreatePaymentResponse(existingPayment);
        }

        LocalDateTime now = LocalDateTime.now();

        LocalDateTime expiredAt =
                request.getPaymentMethod() == PaymentMethod.SEPAY
                        ? now.plusMinutes(PAYMENT_EXPIRATION_MINUTES)
                        : null;

        Payment payment = Payment.builder()
                .bookingId(request.getBookingId())
                .customerId(request.getCustomerId())
                .providerId(request.getProviderId())
                .paymentCode(generateUniquePaymentCode())
                .amount(request.getAmount())
                .currency(DEFAULT_CURRENCY)
                .paymentMethod(request.getPaymentMethod())
                .status(PaymentStatus.PENDING)
                .expiredAt(expiredAt)
                .createdAt(now)
                .updatedAt(now)
                .bookingSyncPending(false)
                .bookingSyncedAt(null)
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        String note = request.getPaymentMethod() == PaymentMethod.SEPAY
                ? "Tạo thanh toán SePay Test Mode"
                : "Tạo thanh toán tiền mặt, chờ thu tiền";

        PaymentStatusLog statusLog = PaymentStatusLog.builder()
                .payment(savedPayment)
                .oldStatus(null)
                .newStatus(PaymentStatus.PENDING)
                .changedBy("SYSTEM")
                .note(note)
                .build();

        paymentStatusLogRepository.save(statusLog);
        if (savedPayment.getPaymentMethod() == PaymentMethod.SEPAY) {

                paymentNotificationOutboxService.enqueuePaymentEvent(
                        savedPayment,
                        "PAYMENT_PENDING"
                );
                }

        log.info(
                "Created payment: paymentId={}, bookingId={}, method={}",
                savedPayment.getPaymentId(),
                savedPayment.getBookingId(),
                savedPayment.getPaymentMethod()
        );

        return toCreatePaymentResponse(savedPayment);
    }

    // =====================================================
    // GET PAYMENT DETAIL
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public PaymentDetailResponseDTO getPaymentByBookingId(
            Long bookingId
    ) {

        Payment payment = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy Payment cho bookingId: "
                                + bookingId
                ));

        return PaymentDetailResponseDTO.builder()
                .paymentId(payment.getPaymentId())
                .bookingId(payment.getBookingId())
                .paymentCode(payment.getPaymentCode())
                .amount(payment.getAmount())
                .paymentMethod(payment.getPaymentMethod())
                .status(payment.getStatus())
                .expiredAt(payment.getExpiredAt())
                .build();
    }

    // =====================================================
    // GET SEPAY TEST QR
    // =====================================================

    @Override
    @Transactional(readOnly = true)
    public PaymentQrResponseDTO getPaymentQrByBookingId(
            Long bookingId
    ) {

        Payment payment = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy Payment của bookingId: "
                                + bookingId
                ));

        if (payment.getPaymentMethod() != PaymentMethod.SEPAY) {
            throw new IllegalArgumentException(
                    "Payment này không sử dụng phương thức SePay"
            );
        }

        requireTestMode();

        validateTestBankConfiguration();

        if (payment.getStatus() != PaymentStatus.PENDING) {
            throw new IllegalStateException(
                    "Payment không còn ở trạng thái chờ thanh toán: "
                            + payment.getStatus()
            );
        }

        LocalDateTime now = LocalDateTime.now();

        if (payment.getExpiredAt() == null
                || !now.isBefore(payment.getExpiredAt())) {
            throw new IllegalStateException(
                    "Payment đã hết thời gian thanh toán"
            );
        }

        String transferContent =
                "SEVQR " + payment.getPaymentCode();

        // QR chỉ chứa thông tin tài khoản Test Mode.
        String qrUrl = buildTestVietQrUrl(
                payment.getAmount().toPlainString(),
                transferContent
        );

        return PaymentQrResponseDTO.builder()
                .paymentId(payment.getPaymentId())
                .bookingId(payment.getBookingId())
                .bankCode(paymentProperties.getCode())
                .accountNumber(paymentProperties.getAccountNumber())
                .accountName(paymentProperties.getAccountName())
                .amount(payment.getAmount())
                .transferContent(transferContent)
                .qrUrl(qrUrl)
                .expiredAt(payment.getExpiredAt())
                .build();
    }

    // =====================================================
    // REPAY - DISABLED
    // =====================================================

        @Override
        public PaymentQrResponseDTO repay(Long bookingId) {

        throw new IllegalStateException(
                "Không hỗ trợ thanh toán lại. "
                        + "Nếu thanh toán SePay đã hết hạn, "
                        + "vui lòng tạo đơn dịch vụ mới."
        );
        }

    // =====================================================
    // EXPIRE PAYMENT
    // =====================================================
        @Override
        @Transactional
        public void expirePayment(Payment payment) {

        // =====================================================
        // 1. VALIDATE
        // =====================================================

        if (payment == null || payment.getPaymentId() == null) {
                throw new IllegalArgumentException(
                        "Payment cần hết hạn không hợp lệ"
                );
        }

        // =====================================================
        // 2. LOCK PAYMENT
        // =====================================================

        Payment latestPayment = paymentRepository
                .findByIdForUpdate(payment.getPaymentId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Không tìm thấy Payment: "
                                        + payment.getPaymentId()
                        )
                );

        // =====================================================
        // 3. CHECK STATUS AND METHOD
        // =====================================================

        if (latestPayment.getStatus() != PaymentStatus.PENDING) {
                return;
        }

        if (latestPayment.getPaymentMethod() != PaymentMethod.SEPAY) {
                return;
        }

        LocalDateTime now = LocalDateTime.now();

        // =====================================================
        // 4. CHECK DEADLINE
        // =====================================================

        if (latestPayment.getExpiredAt() == null
                || latestPayment.getExpiredAt().isAfter(now)) {
                return;
        }

        // =====================================================
        // 5. EXPIRE PAYMENT
        // =====================================================

        PaymentStatus oldStatus = latestPayment.getStatus();

        latestPayment.setStatus(PaymentStatus.EXPIRED);
        latestPayment.setUpdatedAt(now);

        // BOOKING cần được đồng bộ.
        // Trạng thái này được commit cùng Payment.
        latestPayment.setBookingSyncPending(true);
        latestPayment.setBookingSyncedAt(null);

        Payment savedPayment =
                paymentRepository.save(latestPayment);

        // =====================================================
        // 6. PAYMENT STATUS LOG
        // =====================================================

        PaymentStatusLog statusLog =
                PaymentStatusLog.builder()
                        .payment(savedPayment)
                        .oldStatus(oldStatus)
                        .newStatus(PaymentStatus.EXPIRED)
                        .changedBy("SYSTEM")
                        .note(
                                "Thanh toán SePay hết hạn sau 15 phút. "
                                        + "Booking sẽ được tự động hủy."
                        )
                        .build();

        paymentStatusLogRepository.save(statusLog);
        paymentNotificationOutboxService.enqueuePaymentEvent(
                savedPayment,
                "PAYMENT_EXPIRED"
        );

        // =====================================================
        // 7. LOG
        // =====================================================

        log.info(
                "Payment expired and queued for Booking sync: "
                        + "paymentId={}, bookingId={}",
                savedPayment.getPaymentId(),
                savedPayment.getBookingId()
        );

        // Không gọi BookingClient tại đây.
        // Scheduler sẽ xử lý sau khi transaction commit.
        }

        // =====================================================
        // CONFIRM CASH PAYMENT
        // =====================================================

        @Override
        @Transactional
        public void confirmCashPayment(Long bookingId) {

        // =================================================
        // 1. VALIDATE BOOKING ID
        // =================================================

        if (bookingId == null || bookingId <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Booking ID không hợp lệ."
                );
        }

        // =================================================
        // 2. LOCK PAYMENT
        // =================================================

        Payment payment = paymentRepository
                .findByBookingIdForUpdate(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Không tìm thấy Payment của Booking: "
                                        + bookingId
                        )
                );

        // =================================================
        // 3. CHỈ ÁP DỤNG CHO CASH
        // =================================================

        if (payment.getPaymentMethod() != PaymentMethod.CASH) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Chỉ hỗ trợ xác nhận thanh toán tiền mặt."
                );
        }

        // =================================================
        // 4. IDEMPOTENCY - CHỐNG XỬ LÝ TRÙNG
        // =================================================

        if (payment.getStatus() == PaymentStatus.PAID) {

                log.info(
                        "Cash payment already paid: "
                                + "paymentId={}, bookingId={}",
                        payment.getPaymentId(),
                        bookingId
                );

                return;
        }

        // =================================================
        // 5. VALIDATE PAYMENT STATUS
        // =================================================

        if (payment.getStatus() != PaymentStatus.PENDING) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Trạng thái thanh toán tiền mặt không hợp lệ: "
                                + payment.getStatus()
                );
        }

        // =================================================
        // 6. UPDATE PAYMENT
        // =================================================

        LocalDateTime now = LocalDateTime.now();

        PaymentStatus oldStatus = payment.getStatus();

        payment.setStatus(PaymentStatus.PAID);

        payment.setPaidAt(now);

        payment.setUpdatedAt(now);

        /*
        * Không đưa CASH vào cơ chế đồng bộ
        * Payment -> Booking dành cho SEPAY.
        *
        * Booking Service sẽ tự cập nhật paymentStatus
        * sau khi API này trả về thành công.
        */

        payment.setBookingSyncPending(false);

        Payment savedPayment =
                paymentRepository.save(payment);

        // =================================================
        // 7. PAYMENT STATUS LOG
        // =================================================

        PaymentStatusLog statusLog =
                PaymentStatusLog.builder()
                        .payment(savedPayment)
                        .oldStatus(oldStatus)
                        .newStatus(PaymentStatus.PAID)
                        .changedBy("SYSTEM")
                        .note(
                                "Ghi nhận thanh toán tiền mặt "
                                + "khi hoàn thành đơn dịch vụ."
                        )
                        .build();

        paymentStatusLogRepository.save(statusLog);

        // =================================================
        // 8. LOG
        // =================================================

        log.info(
                "Cash payment confirmed: "
                        + "paymentId={}, bookingId={}, amount={}",
                savedPayment.getPaymentId(),
                bookingId,
                savedPayment.getAmount()
        );
        }
    // =====================================================
    // VALIDATE CREATE REQUEST
    // =====================================================

    private void validateCreatePaymentRequest(
            CreatePaymentRequestDTO request
    ) {

        if (request == null) {
            throw new IllegalArgumentException(
                    "Thông tin thanh toán không được để trống"
            );
        }

        if (request.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "bookingId không được để trống"
            );
        }

        if (request.getCustomerId() == null) {
            throw new IllegalArgumentException(
                    "customerId không được để trống"
            );
        }

        if (request.getProviderId() == null) {
            throw new IllegalArgumentException(
                    "providerId không được để trống"
            );
        }

        if (request.getAmount() == null
                || request.getAmount().signum() <= 0) {
            throw new IllegalArgumentException(
                    "Số tiền thanh toán phải lớn hơn 0"
            );
        }

        if (request.getPaymentMethod() == null) {
            throw new IllegalArgumentException(
                    "Phương thức thanh toán không được để trống"
            );
        }

        if (request.getPaymentMethod() != PaymentMethod.SEPAY
                && request.getPaymentMethod() != PaymentMethod.CASH) {
            throw new IllegalArgumentException(
                    "Phương thức thanh toán không được hỗ trợ"
            );
        }

        if (request.getPaymentMethod() == PaymentMethod.SEPAY) {
            requireTestMode();
            validateTestBankConfiguration();
        }
    }

    // =====================================================
    // VALIDATE EXISTING PAYMENT
    // =====================================================

    private void validateExistingPayment(
            Payment existingPayment,
            CreatePaymentRequestDTO request
    ) {

        if (!existingPayment.getCustomerId()
                .equals(request.getCustomerId())) {
            throw new IllegalArgumentException(
                    "Payment đã tồn tại nhưng customerId không khớp"
            );
        }

        if (!existingPayment.getProviderId()
                .equals(request.getProviderId())) {
            throw new IllegalArgumentException(
                    "Payment đã tồn tại nhưng providerId không khớp"
            );
        }

        if (existingPayment.getAmount()
                .compareTo(request.getAmount()) != 0) {
            throw new IllegalArgumentException(
                    "Payment đã tồn tại nhưng số tiền không khớp"
            );
        }

        if (existingPayment.getPaymentMethod()
                != request.getPaymentMethod()) {
            throw new IllegalArgumentException(
                    "Payment đã tồn tại nhưng phương thức không khớp"
            );
        }
    }

    // =====================================================
    // TEST MODE GUARDS
    // =====================================================

    private void requireTestMode() {

        if (!testMode) {
            throw new IllegalStateException(
                    "Thanh toán thật đã bị vô hiệu hóa. "
                            + "Ocean chỉ cho phép SePay Test Mode."
            );
        }
    }

    private void validateTestBankConfiguration() {

        String bankCode = paymentProperties.getCode();
        String accountNumber = paymentProperties.getAccountNumber();
        String accountName = paymentProperties.getAccountName();

        if (isBlank(bankCode)
                || isBlank(accountNumber)
                || isBlank(accountName)) {

            throw new IllegalStateException(
                    "Chưa cấu hình đầy đủ tài khoản ngân hàng "
                            + "SePay Test Mode trong .env"
            );
        }

        if (!accountNumber.matches("[0-9]{6,20}")) {
            throw new IllegalStateException(
                    "Số tài khoản SePay Test Mode không hợp lệ"
            );
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    private CreatePaymentResponseDTO toCreatePaymentResponse(
            Payment payment
    ) {

        return CreatePaymentResponseDTO.builder()
                .paymentId(payment.getPaymentId())
                .paymentCode(payment.getPaymentCode())
                .status(payment.getStatus())
                .expiredAt(payment.getExpiredAt())
                .build();
    }

    // =====================================================
    // GENERATE PAYMENT CODE
    // =====================================================

    private String generateUniquePaymentCode() {

        for (int attempt = 0;
             attempt < MAX_CODE_GENERATION_ATTEMPTS;
             attempt++) {

            String paymentCode = paymentCodeGenerator.generate();

            if (!paymentRepository.existsByPaymentCode(paymentCode)) {
                return paymentCode;
            }
        }

        throw new IllegalStateException(
                "Không thể sinh mã thanh toán duy nhất"
        );
    }

    // =====================================================
    // BUILD TEST MODE QR URL
    // =====================================================

    private String buildTestVietQrUrl(
            String amount,
            String transferContent
    ) {

        requireTestMode();
        validateTestBankConfiguration();

        String bankCode = encodeUrlValue(
                paymentProperties.getCode()
        );

        String accountNumber = encodeUrlValue(
                paymentProperties.getAccountNumber()
        );

        String accountName = encodeUrlValue(
                paymentProperties.getAccountName()
        );

        String encodedAmount = encodeUrlValue(amount);

        String encodedTransferContent =
                encodeUrlValue(transferContent);

        return "https://img.vietqr.io/image/"
                + bankCode
                + "-"
                + accountNumber
                + "-compact2.png"
                + "?amount="
                + encodedAmount
                + "&addInfo="
                + encodedTransferContent
                + "&accountName="
                + accountName;
    }

    private String encodeUrlValue(String value) {

        return URLEncoder.encode(
                value,
                StandardCharsets.UTF_8
        ).replace("+", "%20");
    }
}
