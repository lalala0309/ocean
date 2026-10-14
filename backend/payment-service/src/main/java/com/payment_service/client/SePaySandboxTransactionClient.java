package com.payment_service.client;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import com.payment_service.config.SePayBankHubProperties;
import com.payment_service.dto.SePayBankHubTokenDTO;
import com.payment_service.dto.SePayMockTransactionRequestDTO;
import com.payment_service.dto.SePayMockTransactionResponseDTO;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class SePaySandboxTransactionClient {

    private final SePayBankHubProperties properties;

    private final RestTemplate restTemplate =
            new RestTemplate();

    /*
     * =========================================================
     * GET ACCESS TOKEN
     * =========================================================
     */
    public String getAccessToken() {

        validateCredentials();

        String credentials =
                properties.getClientId()
                        + ":"
                        + properties.getClientSecret();

        String encoded =
                Base64
                        .getEncoder()
                        .encodeToString(
                                credentials.getBytes(
                                        StandardCharsets.UTF_8
                                )
                        );

        HttpHeaders headers =
                new HttpHeaders();

        headers.set(
                HttpHeaders.AUTHORIZATION,
                "Basic " + encoded
        );

        HttpEntity<Void> entity =
                new HttpEntity<>(
                        headers
                );

        String url =
                normalizeBaseUrl()
                        + "/v1/token";

        ResponseEntity<SePayBankHubTokenDTO> response =
                restTemplate.exchange(
                        url,
                        HttpMethod.POST,
                        entity,
                        SePayBankHubTokenDTO.class
                );

        SePayBankHubTokenDTO body =
                response.getBody();

        if (
                body == null
                        || body.getAccessToken() == null
                        || body.getAccessToken().isBlank()
        ) {

            throw new IllegalStateException(
                    "SePay Bank Hub không trả access token"
            );
        }

        return body.getAccessToken();
    }

    /*
     * =========================================================
     * CREATE CREDIT TRANSACTION
     * =========================================================
     *
     * Dùng trong Sandbox để mô phỏng:
     *
     * OceanPay rút tiền
     *      ->
     * tài khoản ngân hàng Bank Hub của khách
     * nhận tiền CREDIT.
     * =========================================================
     */
    public SePayMockTransactionResponseDTO
    createCreditTransaction(
            SePayMockTransactionRequestDTO requestDTO
    ) {

        String accessToken =
                getAccessToken();

        HttpHeaders headers =
                new HttpHeaders();

        headers.setBearerAuth(
                accessToken
        );

        headers.setContentType(
                MediaType.APPLICATION_JSON
        );

        HttpEntity<SePayMockTransactionRequestDTO> entity =
                new HttpEntity<>(
                        requestDTO,
                        headers
                );

        String url =
                normalizeBaseUrl()
                        + "/v1/transaction/create";

        try {

            ResponseEntity<
                    SePayMockTransactionResponseDTO
            > response =
                    restTemplate.exchange(
                            url,
                            HttpMethod.POST,
                            entity,
                            SePayMockTransactionResponseDTO.class
                    );

            SePayMockTransactionResponseDTO body =
                    response.getBody();

            if (body == null) {

                throw new IllegalStateException(
                        "SePay không trả dữ liệu giao dịch giả lập"
                );
            }

            return body;

        } catch (
                HttpClientErrorException exception
        ) {

            /*
             * 4xx:
             * SePay từ chối chắc chắn.
             */
            throw new IllegalArgumentException(
                    "SePay Sandbox từ chối giao dịch: "
                            + exception.getResponseBodyAsString(),
                    exception
            );

        } catch (
                HttpServerErrorException exception
        ) {

            /*
             * 5xx:
             * trạng thái giao dịch có thể chưa xác định.
             */
            throw new IllegalStateException(
                    "SEPAY_PAYOUT_UNKNOWN: "
                            + "SePay Sandbox gặp lỗi máy chủ",
                    exception
            );

        } catch (
                ResourceAccessException exception
        ) {

            /*
             * Timeout / network:
             * không tự động hoàn tiền vì chưa chắc
             * SePay đã tạo giao dịch hay chưa.
             */
            throw new IllegalStateException(
                    "SEPAY_PAYOUT_UNKNOWN: "
                            + "Không xác định được trạng thái giao dịch SePay",
                    exception
            );
        }
    }

    /*
     * =========================================================
     * GET TRANSACTIONS
     * =========================================================
     *
     * Endpoint này dùng để DEBUG Sandbox.
     *
     * Có thể filter theo:
     *
     * - bank_account_xid
     * - transaction_type
     * - content
     *
     * Ví dụ:
     *
     * bankAccountXid:
     * 9136d7e5-...
     *
     * transactionType:
     * credit
     *
     * content:
     * OWD9A4CF35D28
     *
     * Mục tiêu:
     *
     * kiểm tra Ocean đã thực sự tạo transaction
     * bên SePay Bank Hub hay chưa.
     * =========================================================
     */
    public String getTransactions(
            String bankAccountXid,
            String transactionType,
            String content
    ) {

        String accessToken =
                getAccessToken();

        HttpHeaders headers =
                new HttpHeaders();

        headers.setBearerAuth(
                accessToken
        );

        headers.setAccept(
                java.util.List.of(
                        MediaType.APPLICATION_JSON
                )
        );

        HttpEntity<Void> entity =
                new HttpEntity<>(
                        headers
                );

        UriComponentsBuilder builder =
                UriComponentsBuilder
                        .fromHttpUrl(
                                normalizeBaseUrl()
                                        + "/v1/transaction"
                        );

        /*
         * =====================================================
         * BANK ACCOUNT XID
         * =====================================================
         */
        if (
                bankAccountXid != null
                        && !bankAccountXid.isBlank()
        ) {

            builder.queryParam(
                    "bank_account_xid",
                    bankAccountXid.trim()
            );
        }

        /*
         * =====================================================
         * TRANSACTION TYPE
         * =====================================================
         *
         * credit = tiền vào
         * debit  = tiền ra
         */
        if (
                transactionType != null
                        && !transactionType.isBlank()
        ) {

            builder.queryParam(
                    "transaction_type",
                    transactionType.trim()
            );
        }

        /*
         * =====================================================
         * CONTENT
         * =====================================================
         *
         * Dùng để tìm mã:
         *
         * OWDxxxxxxxxxx
         */
        if (
                content != null
                        && !content.isBlank()
        ) {

            builder.queryParam(
                    "content",
                    content.trim()
            );
        }

        String url =
                builder
                        .build()
                        .encode()
                        .toUriString();

        try {

            ResponseEntity<String> response =
                    restTemplate.exchange(
                            url,
                            HttpMethod.GET,
                            entity,
                            String.class
                    );

            return response.getBody();

        } catch (
                HttpClientErrorException exception
        ) {

            throw new IllegalArgumentException(
                    "Không thể lấy giao dịch SePay Sandbox: "
                            + exception.getResponseBodyAsString(),
                    exception
            );

        } catch (
                HttpServerErrorException exception
        ) {

            throw new IllegalStateException(
                    "SePay Sandbox gặp lỗi khi lấy danh sách giao dịch: "
                            + exception.getResponseBodyAsString(),
                    exception
            );

        } catch (
                ResourceAccessException exception
        ) {

            throw new IllegalStateException(
                    "Không kết nối được SePay Sandbox khi lấy danh sách giao dịch",
                    exception
            );
        }
    }

    /*
     * =========================================================
     * VALIDATE CREDENTIALS
     * =========================================================
     */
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

    /*
     * =========================================================
     * NORMALIZE BASE URL
     * =========================================================
     */
    private String normalizeBaseUrl() {

        String baseUrl =
                properties.getBaseUrl();

        if (
                baseUrl == null
                        || baseUrl.isBlank()
        ) {

            throw new IllegalStateException(
                    "Chưa cấu hình SePay Bank Hub base URL"
            );
        }

        baseUrl =
                baseUrl.trim();

        while (
                baseUrl.endsWith("/")
        ) {

            baseUrl =
                    baseUrl.substring(
                            0,
                            baseUrl.length() - 1
                    );
        }

        return baseUrl;
    }
}