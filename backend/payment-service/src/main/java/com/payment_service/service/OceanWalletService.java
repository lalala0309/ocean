package com.payment_service.service;

import java.math.BigDecimal;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.OceanWalletResponseDTO;
import com.payment_service.entity.OceanWallet;
import com.payment_service.enums.WalletStatus;
import com.payment_service.repository.OceanWalletRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletService {

    private final OceanWalletRepository oceanWalletRepository;

    /*
     * Lấy thông tin OceanPay của người dùng.
     *
     * Nếu người dùng chưa có ví thì tạo tự động
     * ở trạng thái PENDING_ACTIVATION.
     */
    @Transactional
    public OceanWalletResponseDTO getWallet(Long authId) {

        validateAuthId(authId);

        OceanWallet wallet = oceanWalletRepository
                .findByAuthId(authId)
                .orElseGet(
                        () -> createInitialWallet(authId)
                );

        return toResponseDTO(wallet);
    }

    /*
     * Lấy entity ví theo authId.
     *
     * Sử dụng cho các chức năng sau này:
     * - kích hoạt
     * - nạp tiền
     * - rút tiền
     * - thanh toán
     * - hoàn tiền
     */
    @Transactional(readOnly = true)
    public OceanWallet getWalletEntity(Long authId) {

        validateAuthId(authId);

        return oceanWalletRepository
                .findByAuthId(authId)
                .orElseThrow(
                        () -> new IllegalArgumentException(
                                "Không tìm thấy ví OceanPay"
                        )
                );
    }

    private OceanWallet createInitialWallet(Long authId) {

        OceanWallet wallet = OceanWallet.builder()
                .authId(authId)
                .balance(BigDecimal.ZERO)
                .status(
                        WalletStatus.PENDING_ACTIVATION
                )
                .build();

        return oceanWalletRepository.save(wallet);
    }

    private OceanWalletResponseDTO toResponseDTO(
            OceanWallet wallet
    ) {

        return OceanWalletResponseDTO.builder()
                .walletId(
                        wallet.getWalletId()
                )
                .balance(
                        wallet.getBalance()
                )
                .status(
                        wallet.getStatus()
                )
                /*
                 * LOCKED vẫn là ví đã kích hoạt.
                 *
                 * Vì vậy không dựa vào status ACTIVE
                 * mà dựa vào activatedAt.
                 */
                .activated(
                        wallet.getActivatedAt() != null
                )
                .fullName(
                        wallet.getFullName()
                )
                .activatedAt(
                        wallet.getActivatedAt()
                )
                .build();
    }

    private void validateAuthId(Long authId) {

        if (authId == null || authId <= 0) {
            throw new IllegalArgumentException(
                    "Không xác định được người dùng"
            );
        }
    }
}