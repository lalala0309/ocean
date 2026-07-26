package com.payment_service.service.impl;

import com.payment_service.config.PaymentProperties;
import com.payment_service.dto.CreatePaymentRequestDTO;
import com.payment_service.dto.CreatePaymentResponseDTO;
import com.payment_service.dto.PaymentDetailResponseDTO;
import com.payment_service.dto.PaymentQrResponseDTO;
import com.payment_service.dto.UpdateBookingPaymentStatusRequestDTO;

import com.payment_service.client.BookingClient;

import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentStatusLog;

import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;

import com.payment_service.repository.PaymentRepository;
import com.payment_service.repository.PaymentStatusLogRepository;

import com.payment_service.service.PaymentService;

import com.payment_service.util.PaymentCodeGenerator;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;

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

    @Override
    @Transactional
    public CreatePaymentResponseDTO createPayment(
                CreatePaymentRequestDTO request
    ) {

        System.out.println("========== PAYMENT REQUEST ==========");
        System.out.println(request);
        System.out.println("=====================================");

        validateCreatePaymentRequest(request);

        Payment existingPayment = paymentRepository
                .findByBookingId(request.getBookingId())
                .orElse(null);

        if (existingPayment != null) {
                validateExistingPayment(existingPayment, request);
                return toCreatePaymentResponse(existingPayment);
        }

        String paymentCode = generateUniquePaymentCode();
        LocalDateTime now = LocalDateTime.now();

        LocalDateTime expiredAt =
                request.getPaymentMethod() == PaymentMethod.SEPAY
                        ? now.plusMinutes(PAYMENT_EXPIRATION_MINUTES)
                        : null;

        Payment payment = Payment.builder()
                .bookingId(request.getBookingId())
                .customerId(request.getCustomerId())
                .providerId(request.getProviderId())
                .paymentCode(paymentCode)
                .amount(request.getAmount())
                .currency(DEFAULT_CURRENCY)
                .paymentMethod(request.getPaymentMethod())
                .status(PaymentStatus.PENDING)
                .expiredAt(expiredAt)
                .createdAt(now)
                .updatedAt(now)
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        String logNote =
                request.getPaymentMethod() == PaymentMethod.SEPAY
                        ? "Khởi tạo yêu cầu thanh toán qua SePay"
                        : "Khởi tạo thanh toán tiền mặt, chờ thu tiền";

        PaymentStatusLog paymentStatusLog =
                PaymentStatusLog.builder()
                        .payment(savedPayment)
                        .oldStatus(null)
                        .newStatus(PaymentStatus.PENDING)
                        .changedBy("SYSTEM")
                        .note(logNote)
                        .build();

        paymentStatusLogRepository.save(paymentStatusLog);

        return toCreatePaymentResponse(savedPayment);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentDetailResponseDTO getPaymentByBookingId(
                Long bookingId
    ) {

        Payment payment = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Không tìm thấy Payment cho bookingId: "
                                        + bookingId
                        )
                );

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

    @Override
    @Transactional(readOnly = true)
    public PaymentQrResponseDTO getPaymentQrByBookingId(
                Long bookingId
    ) {

        Payment payment = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Không tìm thấy Payment cho bookingId: "
                                        + bookingId
                        )
                );

        if (payment.getPaymentMethod() != PaymentMethod.SEPAY) {
                throw new IllegalArgumentException(
                        "Payment này không sử dụng phương thức SePay"
                );
        }

        String transferContent = "SEVQR " + payment.getPaymentCode();

        String qrUrl = buildVietQrUrl(
                payment.getAmount().toPlainString(),
                transferContent
        );

        return PaymentQrResponseDTO.builder()
                .paymentId(payment.getPaymentId())
                .bookingId(payment.getBookingId())
                .bankCode(paymentProperties.getCode())
                .accountNumber(
                        paymentProperties.getAccountNumber()
                )
                .accountName(
                        paymentProperties.getAccountName()
                )
                .amount(payment.getAmount())
                .transferContent(transferContent)
                .qrUrl(qrUrl)
                .expiredAt(payment.getExpiredAt())
                .build();
    }

    @Override
    @Transactional
    public PaymentQrResponseDTO repay(Long bookingId) {
        Payment payment = paymentRepository
                .findByBookingId(bookingId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Không tìm thấy Payment của bookingId: "
                                        + bookingId
                        )
                );

        if (payment.getPaymentMethod() != PaymentMethod.SEPAY) {
                throw new IllegalArgumentException(
                        "Chỉ hỗ trợ thanh toán lại cho SePay"
                );
        }

        if (payment.getStatus() != PaymentStatus.EXPIRED) {
                throw new IllegalArgumentException(
                        "Chỉ Payment đã hết hạn mới được thanh toán lại"
                );
        }

        LocalDateTime now = LocalDateTime.now();

        payment.setPaymentCode(
                generateUniquePaymentCode()
        );

        payment.setStatus(
                PaymentStatus.PENDING
        );

        payment.setExpiredAt(
                now.plusMinutes(
                        PAYMENT_EXPIRATION_MINUTES
                )
        );

        payment.setUpdatedAt(now);

        payment.setPaidAt(null);

        payment.setBankTransactionId(null);

        Payment savedPayment =
                paymentRepository.save(payment);

        PaymentStatusLog paymentStatusLog =
                PaymentStatusLog.builder()
                        .payment(savedPayment)
                        .oldStatus(PaymentStatus.EXPIRED)
                        .newStatus(PaymentStatus.PENDING)
                        .changedBy("CUSTOMER")
                        .note("Khách hàng yêu cầu thanh toán lại.")
                        .build();

        paymentStatusLogRepository.save(paymentStatusLog);

        try {
                bookingClient.updatePaymentStatus(
                        savedPayment.getBookingId(),
                        new UpdateBookingPaymentStatusRequestDTO(
                                "PENDING_PAYMENT"
                        )
                );
        } catch (Exception e) {
                System.err.println(
                        "Không thể đồng bộ trạng thái PENDING_PAYMENT sang Booking Service: "
                                + e.getMessage()
                );
        }

        String transferContent =
                "SEVQR " + savedPayment.getPaymentCode();

        String qrUrl = buildVietQrUrl(
                savedPayment.getAmount().toPlainString(),
                transferContent
        );

        return PaymentQrResponseDTO.builder()
                .paymentId(savedPayment.getPaymentId())
                .bookingId(savedPayment.getBookingId())
                .bankCode(paymentProperties.getCode())
                .accountNumber(
                        paymentProperties.getAccountNumber()
                )
                .accountName(
                        paymentProperties.getAccountName()
                )
                .amount(savedPayment.getAmount())
                .transferContent(transferContent)
                .qrUrl(qrUrl)
                .expiredAt(savedPayment.getExpiredAt())
                .build();
    }

    @Override
    @Transactional
    public void expirePayment(Payment payment) {
        if (payment == null || payment.getPaymentId() == null) {
                throw new IllegalArgumentException(
                        "Payment cần hết hạn không hợp lệ"
                );
        }
        Payment latestPayment = paymentRepository
                .findById(payment.getPaymentId())
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Không tìm thấy Payment với paymentId: "
                                        + payment.getPaymentId()
                        )
                );
        /*
        * Scheduler có thể đã lấy Payment lúc còn PENDING,
        * nhưng trong lúc xử lý webhook có thể đã cập nhật PAID.
        * Vì vậy phải kiểm tra lại trạng thái mới nhất.
        */
        if (latestPayment.getStatus() != PaymentStatus.PENDING) {
                return;
        }

        /*
        * Chỉ thanh toán SePay mới có thời hạn thanh toán.
        * CASH tuyệt đối không được Scheduler chuyển sang EXPIRED.
        */
        if (latestPayment.getPaymentMethod() != PaymentMethod.SEPAY) {
                return;
        }

        LocalDateTime now = LocalDateTime.now();

        /*
        * Không cho hết hạn sớm nếu phương thức được gọi từ nơi khác
        * hoặc dữ liệu Scheduler chưa đúng.
        */
        if (latestPayment.getExpiredAt() == null
                || latestPayment.getExpiredAt().isAfter(now)) {
                return;
        }

        PaymentStatus oldStatus = latestPayment.getStatus();

        latestPayment.setStatus(PaymentStatus.EXPIRED);
        latestPayment.setUpdatedAt(now);

        Payment savedPayment =
                paymentRepository.save(latestPayment);

        PaymentStatusLog paymentStatusLog =
                PaymentStatusLog.builder()
                        .payment(savedPayment)
                        .oldStatus(oldStatus)
                        .newStatus(PaymentStatus.EXPIRED)
                        .changedBy("SYSTEM")
                        .note(
                                "Payment SePay tự động hết hạn do quá thời gian thanh toán."
                        )
                        .build();

        paymentStatusLogRepository.save(paymentStatusLog);
    
        try {
                bookingClient.updatePaymentStatus(
                        savedPayment.getBookingId(),
                        new UpdateBookingPaymentStatusRequestDTO(
                                PaymentStatus.EXPIRED.name()
                        )
                );
                } catch (Exception e) {
                System.err.println(
                        "Không thể đồng bộ trạng thái EXPIRED sang Booking Service: "
                                + e.getMessage()
                );
        }
    }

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
    }

    private void validateExistingPayment(
                Payment existingPayment,
                CreatePaymentRequestDTO request
        ) {
        if (!existingPayment.getCustomerId()
                .equals(request.getCustomerId())) {
                throw new IllegalArgumentException(
                        "Booking đã có Payment nhưng customerId không khớp"
                );
        }

        if (!existingPayment.getProviderId()
                .equals(request.getProviderId())) {
                throw new IllegalArgumentException(
                        "Booking đã có Payment nhưng providerId không khớp"
                );
        }

        if (existingPayment.getAmount()
                .compareTo(request.getAmount()) != 0) {
                throw new IllegalArgumentException(
                        "Booking đã có Payment nhưng số tiền không khớp"
                );
        }

        if (existingPayment.getPaymentMethod()
                != request.getPaymentMethod()) {
                throw new IllegalArgumentException(
                        "Booking đã có Payment nhưng phương thức thanh toán không khớp"
                );
        }
   }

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

    private String generateUniquePaymentCode() {
        for (int attempt = 0;
             attempt < MAX_CODE_GENERATION_ATTEMPTS;
             attempt++) {

            String paymentCode =
                    paymentCodeGenerator.generate();

            if (!paymentRepository.existsByPaymentCode(
                    paymentCode
            )) {
                return paymentCode;
            }
        }

        throw new IllegalStateException(
                "Không thể sinh mã thanh toán duy nhất"
        );
    }

    private String buildVietQrUrl(
                String amount,
                String transferContent
    ) {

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

        String encodedTransferContent = encodeUrlValue(
                transferContent
        );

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

    private String encodeUrlValue(
                String value
    ) {
        return URLEncoder.encode(
                value,
                StandardCharsets.UTF_8
        ).replace("+", "%20");
    }
}