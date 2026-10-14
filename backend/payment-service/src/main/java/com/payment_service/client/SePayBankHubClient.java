package com.payment_service.client;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

import com.payment_service.config.SePayBankHubProperties;
import com.payment_service.dto.SePayAccessTokenResponseDTO;
import com.payment_service.dto.SePayBankAccountDetailResponseDTO;
import com.payment_service.dto.SePayCreateCompanyRequestDTO;
import com.payment_service.dto.SePayCreateCompanyResponseDTO;
import com.payment_service.dto.SePayLinkTokenRequestDTO;
import com.payment_service.dto.SePayLinkTokenResponseDTO;
@Component
public class SePayBankHubClient {

    private final SePayBankHubProperties properties;

    private final RestClient restClient;

    public SePayBankHubClient(
            SePayBankHubProperties properties
    ) {

        this.properties =
                properties;

        this.restClient =
                RestClient.builder()
                        .baseUrl(
                                properties.getBaseUrl()
                        )
                        .build();
    }

    /*
     * =========================================================
     * LẤY ACCESS TOKEN
     * =========================================================
     */
    public SePayAccessTokenResponseDTO getAccessToken() {

        String rawCredentials =
                properties.getClientId()
                        + ":"
                        + properties.getClientSecret();

        String basicAuth =
                Base64.getEncoder()
                        .encodeToString(
                                rawCredentials.getBytes(
                                        StandardCharsets.UTF_8
                                )
                        );

        try {

            return restClient
                    .post()
                    .uri("/v1/token")
                    .header(
                            HttpHeaders.AUTHORIZATION,
                            "Basic " + basicAuth
                    )
                    .retrieve()
                    .body(
                            SePayAccessTokenResponseDTO.class
                    );

        } catch (RestClientResponseException exception) {

            throw new IllegalStateException(
                    "SePay lấy access token thất bại. HTTP "
                            + exception.getStatusCode()
                            + " - "
                            + exception.getResponseBodyAsString(),
                    exception
            );
        }
    }

    /*
     * =========================================================
     * TẠO COMPANY
     * =========================================================
     */
    public SePayCreateCompanyResponseDTO createCompany(
            String accessToken,
            SePayCreateCompanyRequestDTO request
    ) {

        try {

            return restClient
                    .post()
                    .uri("/v1/company/create")
                    .header(
                            HttpHeaders.AUTHORIZATION,
                            "Bearer " + accessToken
                    )
                    .contentType(
                            MediaType.APPLICATION_JSON
                    )
                    .body(request)
                    .retrieve()
                    .body(
                            SePayCreateCompanyResponseDTO.class
                    );

        } catch (RestClientResponseException exception) {

            throw new IllegalStateException(
                    "SePay tạo Company thất bại. HTTP "
                            + exception.getStatusCode()
                            + " - "
                            + exception.getResponseBodyAsString(),
                    exception
            );
        }
    }

    /*
     * =========================================================
     * TẠO LINK TOKEN
     * =========================================================
     */
    public SePayLinkTokenResponseDTO createLinkToken(
            String accessToken,
            SePayLinkTokenRequestDTO request
    ) {

        try {

            return restClient
                    .post()
                    .uri("/v1/link-token/create")
                    .header(
                            HttpHeaders.AUTHORIZATION,
                            "Bearer " + accessToken
                    )
                    .contentType(
                            MediaType.APPLICATION_JSON
                    )
                    .body(request)
                    .retrieve()
                    .body(
                            SePayLinkTokenResponseDTO.class
                    );

        } catch (RestClientResponseException exception) {

            throw new IllegalStateException(
                    "SePay tạo Link Token thất bại. HTTP "
                            + exception.getStatusCode()
                            + " - "
                            + exception.getResponseBodyAsString(),
                    exception
            );
        }
    }

    /*
     * =========================================================
     * LẤY CHI TIẾT TÀI KHOẢN NGÂN HÀNG ĐÃ LIÊN KẾT
     * =========================================================
     */
    public SePayBankAccountDetailResponseDTO getBankAccountDetail(
            String accessToken,
            String bankAccountXid
    ) {

        try {

            return restClient
                    .get()
                    .uri(
                            "/v1/bank-account/{bankAccountXid}",
                            bankAccountXid
                    )
                    .header(
                            HttpHeaders.AUTHORIZATION,
                            "Bearer " + accessToken
                    )
                    .retrieve()
                    .body(
                            SePayBankAccountDetailResponseDTO.class
                    );

        } catch (RestClientResponseException exception) {

            throw new IllegalStateException(
                    "SePay lấy chi tiết tài khoản ngân hàng thất bại. HTTP "
                            + exception.getStatusCode()
                            + " - "
                            + exception.getResponseBodyAsString(),
                    exception
            );
        }
    }

}