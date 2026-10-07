package com.payment_service.controller;

import java.time.LocalDate;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.common_security.jwt.JwtUser;
import com.payment_service.dto.OceanWalletActivationRequestDTO;
import com.payment_service.dto.OceanWalletActivationResponseDTO;
import com.payment_service.dto.OceanWalletSendOtpResponseDTO;
import com.payment_service.dto.OceanWalletVerifyOtpRequestDTO;
import com.payment_service.dto.OceanWalletVerifyOtpResponseDTO;
import com.payment_service.service.OceanWalletActivationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wallet/activation")
@RequiredArgsConstructor
public class OceanWalletActivationController {

    private final OceanWalletActivationService activationService;

    @PostMapping("/send-otp")
    public ResponseEntity<OceanWalletSendOtpResponseDTO> sendOtp(
            Authentication authentication
    ) {

        JwtUser currentUser = getCurrentUser(
                authentication
        );

        return ResponseEntity.ok(
                activationService.sendOtp(
                        currentUser.authId(),
                        currentUser.email()
                )
        );
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<OceanWalletVerifyOtpResponseDTO> verifyOtp(
            Authentication authentication,

            @Valid
            @RequestBody
            OceanWalletVerifyOtpRequestDTO request
    ) {

        JwtUser currentUser = getCurrentUser(
                authentication
        );

        return ResponseEntity.ok(
                activationService.verifyOtp(
                        currentUser.authId(),
                        request.getOtp()
                )
        );
    }

    @PostMapping(
            value = "/complete",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<OceanWalletActivationResponseDTO>
    completeActivation(
            Authentication authentication,

            @RequestParam("fullName")
            String fullName,

            @RequestParam("identificationNumber")
            String identificationNumber,

            @RequestParam("dateOfBirth")
            LocalDate dateOfBirth,

            @RequestParam("pin")
            String pin,

            @RequestParam("confirmPin")
            String confirmPin,

            @RequestPart("cccdFront")
            MultipartFile cccdFront,

            @RequestPart("cccdBack")
            MultipartFile cccdBack
    ) {

        JwtUser currentUser = getCurrentUser(
                authentication
        );

        OceanWalletActivationRequestDTO request =
                new OceanWalletActivationRequestDTO();

        request.setFullName(
                fullName
        );

        request.setIdentificationNumber(
                identificationNumber
        );

        request.setDateOfBirth(
                dateOfBirth
        );

        request.setPin(
                pin
        );

        request.setConfirmPin(
                confirmPin
        );

        return ResponseEntity.ok(
                activationService.completeActivation(
                        currentUser.authId(),
                        request,
                        cccdFront,
                        cccdBack
                )
        );
    }

    private JwtUser getCurrentUser(
            Authentication authentication
    ) {

        if (
                authentication == null
                        || !authentication.isAuthenticated()
                        || !(authentication.getPrincipal()
                        instanceof JwtUser jwtUser)
        ) {

            throw new IllegalArgumentException(
                    "Không xác định được người dùng đăng nhập"
            );
        }

        return jwtUser;
    }
}