package com.payment_service.service;

import org.springframework.stereotype.Service;

import com.payment_service.client.SePayBankHubClient;
import com.payment_service.config.SePayBankHubProperties;
import com.payment_service.dto.SePayAccessTokenResponseDTO;
import com.payment_service.dto.SePayCreateCompanyRequestDTO;
import com.payment_service.dto.SePayCreateCompanyResponseDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class SePayBankHubService {

    private final SePayBankHubClient sePayBankHubClient;
    private final SePayBankHubProperties properties;

    public String getAccessToken() {

        validateCredentials();

        SePayAccessTokenResponseDTO response =
                sePayBankHubClient.getAccessToken();

        if (
                response == null
                        || response.getAccessToken() == null
                        || response.getAccessToken().isBlank()
        ) {
            throw new IllegalStateException(
                    "Không thể lấy Access Token từ SePay Bank Hub"
            );
        }

        return response.getAccessToken();
    }

    public String createOceanCompany() {

        String accessToken =
                getAccessToken();

        SePayCreateCompanyRequestDTO request =
                SePayCreateCompanyRequestDTO.builder()
                        .fullName("Ocean")
                        .status("Active")
                        .build();

        SePayCreateCompanyResponseDTO response =
                sePayBankHubClient.createCompany(
                        accessToken,
                        request
                );

        if (
                response == null
                        || response.getData() == null
                        || response.getData().getXid() == null
                        || response.getData().getXid().isBlank()
        ) {
            throw new IllegalStateException(
                    "Không thể tạo Company Ocean trên SePay Bank Hub"
            );
        }

        return response.getData().getXid();
    }

    private void validateCredentials() {

        if (
                properties.getClientId() == null
                        || properties.getClientId().isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình SEPAY_BANKHUB_CLIENT_ID"
            );
        }

        if (
                properties.getClientSecret() == null
                        || properties.getClientSecret().isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình SEPAY_BANKHUB_CLIENT_SECRET"
            );
        }
    }
}