
package com.auth_service.service;

import com.auth_service.entity.AuthUser;
import com.auth_service.entity.CustomerDeletionOperation;
import com.auth_service.repository.AuthUserRepository;
import com.auth_service.repository.CustomerDeletionOperationRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CustomerDeletionOperationService {

    private final AuthUserRepository authUserRepository;
    private final CustomerDeletionOperationRepository operationRepository;

    @Transactional
    public void begin(String operationId, Long customerId) {
        validateId(operationId);

        if (customerId == null || customerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Customer ID không hợp lệ."
            );
        }

        // Dùng cùng khóa với AccountDeletionService.
        AuthUser user = authUserRepository
                .findByIdForUpdate(customerId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy CUSTOMER."
                ));

        if (user.getRole() == null
                || !"CUSTOMER".equalsIgnoreCase(
                        user.getRole().getName()
                )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chỉ áp dụng cho CUSTOMER."
            );
        }

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())
                || user.getDeletedAt() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Tài khoản không còn hoạt động hoặc đang xóa."
            );
        }

        CustomerDeletionOperation existing =
                operationRepository.findById(operationId).orElse(null);

        if (existing != null) {
            if (!customerId.equals(existing.getCustomerId())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Operation ID không thuộc CUSTOMER."
                );
            }
            return;
        }

        CustomerDeletionOperation operation =
                new CustomerDeletionOperation();

        operation.setOperationId(operationId);
        operation.setCustomerId(customerId);
        operation.setCreatedAt(LocalDateTime.now());

        operationRepository.saveAndFlush(operation);
    }

    @Transactional
    public void finish(String operationId) {
        validateId(operationId);

        // Idempotent: gọi lại finish không gây lỗi.
        operationRepository.deleteById(operationId);
    }

    private void validateId(String operationId) {
        try {
            if (!UUID.fromString(operationId)
                    .toString()
                    .equalsIgnoreCase(operationId)) {
                throw new IllegalArgumentException();
            }
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Operation ID không hợp lệ."
            );
        }
    }
}
