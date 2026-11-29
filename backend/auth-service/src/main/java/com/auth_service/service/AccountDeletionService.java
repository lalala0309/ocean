
package com.auth_service.service;

import com.auth_service.client.BookingDeletionClient;
import com.auth_service.client.ComplaintDeletionClient;
import com.auth_service.client.PaymentDeletionClient;

import com.auth_service.dto.deletion.*;
import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.repository.CustomerDeletionOperationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AccountDeletionService {

    private final AuthUserRepository authUserRepository;
    private final CustomerDeletionOperationRepository operationRepository;
    private final PasswordEncoder passwordEncoder;

    private final BookingDeletionClient bookingClient;
    private final ComplaintDeletionClient complaintClient;
    private final PaymentDeletionClient paymentClient;

    private final TransactionTemplate transactionTemplate;

    @Value("${ocean.deletion.internal-token}")
    private String internalToken;

    public DeletionEligibilityResponse checkEligibility(Long authId) {
        AuthUser user = getCustomer(authId);

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())
                || user.getDeletedAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Tài khoản hiện không thể yêu cầu xóa."
            );
        }

        DeletionEligibilityResponse result = checkAll(authId);

        long activeOperations =
                operationRepository.countByCustomerId(authId);

        if (activeOperations == 0) {
            return result;
        }

        List<DeletionBlocker> blockers =
                new ArrayList<>(result.blockers());

        blockers.add(new DeletionBlocker(
                "CUSTOMER_OPERATION_IN_PROGRESS",
                "Bạn còn thao tác đang xử lý.",
                activeOperations
        ));

        return new DeletionEligibilityResponse(
                false,
                result.checksComplete(),
                List.copyOf(blockers),
                LocalDateTime.now()
        );
    }

    public void deleteAccount(
            Long authId,
            DeleteAccountRequest request
    ) {
        validateRequest(request);

        // Transaction 1: Khóa tài khoản và ngăn thao tác mới.
        transactionTemplate.executeWithoutResult(tx -> {
            AuthUser user = getCustomerForUpdate(authId);

            if (!"ACTIVE".equalsIgnoreCase(user.getStatus())
                    || user.getDeletedAt() != null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Tài khoản không ở trạng thái hoạt động."
                );
            }

            if (!passwordEncoder.matches(
                    request.password(),
                    user.getPasswordHash()
            )) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mật khẩu hiện tại không chính xác."
                );
            }

            long activeOperations =
                    operationRepository.countByCustomerId(authId);

            if (activeOperations > 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Bạn còn thao tác đang xử lý. "
                                + "Vui lòng thử lại sau."
                );
            }

            user.setStatus("DELETION_PENDING");
            authUserRepository.saveAndFlush(user);
        });

        try {
            // Các thao tác begin mới bị chặn từ đây.
            DeletionEligibilityResponse result = checkAll(authId);

            if (!result.checksComplete()) {
                throw new ResponseStatusException(
                        HttpStatus.SERVICE_UNAVAILABLE,
                        "Không thể kiểm tra đầy đủ điều kiện xóa."
                );
            }

            if (!result.eligible()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Tài khoản còn đơn hàng, khiếu nại "
                                + "hoặc nghĩa vụ thanh toán chưa hoàn tất."
                );
            }

            // Transaction 2: Chốt xóa mềm.
            transactionTemplate.executeWithoutResult(tx -> {
                AuthUser user = getCustomerForUpdate(authId);

                if (!"DELETION_PENDING".equalsIgnoreCase(
                        user.getStatus()
                )) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Trạng thái tài khoản đã thay đổi."
                    );
                }

                if (operationRepository.countByCustomerId(authId) > 0) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Vẫn còn thao tác CUSTOMER chưa hoàn tất."
                    );
                }

                user.setStatus("DELETED");
                user.setDeletedAt(LocalDateTime.now());
                authUserRepository.saveAndFlush(user);
            });

        } catch (RuntimeException originalError) {
            // Phục hồi nếu kiểm tra hoặc ghi dữ liệu thất bại.
            try {
                transactionTemplate.executeWithoutResult(tx -> {
                    AuthUser user = getCustomerForUpdate(authId);

                    if ("DELETION_PENDING".equalsIgnoreCase(
                            user.getStatus()
                    )) {
                        user.setStatus("ACTIVE");
                        authUserRepository.saveAndFlush(user);
                    }
                });
            } catch (Exception restoreError) {
                originalError.addSuppressed(restoreError);
            }

            throw originalError;
        }
    }

    private DeletionEligibilityResponse checkAll(Long authId) {
        try {
            DeletionCheckResponse booking =
                    bookingClient.checkDeletion(authId, internalToken);

            DeletionCheckResponse complaint =
                    complaintClient.checkDeletion(authId, internalToken);

            DeletionCheckResponse payment =
                    paymentClient.checkDeletion(authId, internalToken);

            validateCheck("Booking", booking);
            validateCheck("Complaint", complaint);
            validateCheck("Payment", payment);

            List<DeletionBlocker> blockers = new ArrayList<>();
            blockers.addAll(booking.blockers());
            blockers.addAll(complaint.blockers());
            blockers.addAll(payment.blockers());

            boolean eligible =
                    booking.eligible()
                    && complaint.eligible()
                    && payment.eligible()
                    && blockers.isEmpty();

            return new DeletionEligibilityResponse(
                    eligible,
                    true,
                    List.copyOf(blockers),
                    LocalDateTime.now()
            );

        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể xác minh Booking, Complaint hoặc Payment.",
                    exception
            );
        }
    }

    private void validateCheck(
            String serviceName,
            DeletionCheckResponse response
    ) {
        if (response == null || response.blockers() == null) {
            throw new IllegalStateException(
                    serviceName + " returned invalid response"
            );
        }

        if (response.eligible()
                && !response.blockers().isEmpty()) {
            throw new IllegalStateException(
                    serviceName + " returned inconsistent response"
            );
        }
    }

    private void validateRequest(DeleteAccountRequest request) {
        if (request == null
                || request.password() == null
                || request.password().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập mật khẩu."
            );
        }

        String confirmation =
                request.confirmation() == null
                        ? ""
                        : request.confirmation()
                                .trim()
                                .toUpperCase(Locale.ROOT);

        if (!"XOA".equals(confirmation)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập XOA để xác nhận."
            );
        }
    }

    private AuthUser getCustomer(Long authId) {
        AuthUser user = authUserRepository.findById(authId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tài khoản."
                ));

        validateCustomer(user);
        return user;
    }

    private AuthUser getCustomerForUpdate(Long authId) {
        AuthUser user = authUserRepository.findByIdForUpdate(authId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy tài khoản."
                ));

        validateCustomer(user);
        return user;
    }

    private void validateCustomer(AuthUser user) {
        if (user.getRole() == null
                || !"CUSTOMER".equalsIgnoreCase(
                        user.getRole().getName()
                )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chức năng chỉ áp dụng cho CUSTOMER."
            );
        }
    }
}
