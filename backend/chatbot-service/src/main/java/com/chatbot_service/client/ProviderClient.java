package com.chatbot_service.client;

import java.time.Duration;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

import com.chatbot_service.dto.ProviderPublicSearchDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Component
@RequiredArgsConstructor
public class ProviderClient {

    private static final Duration REQUEST_TIMEOUT =
            Duration.ofSeconds(10);

    private final WebClient.Builder webClientBuilder;

    @Value("${services.provider-service-url}")
    private String providerServiceUrl;

    public List<ProviderPublicSearchDTO> getActiveProviders() {
        try {
            List<ProviderPublicSearchDTO> providers =
                    webClientBuilder.build()
                            .get()
                            .uri(
                                    providerServiceUrl
                                            + "/api/providers/public-search/active"
                            )
                            .retrieve()
                            .bodyToMono(
                                    new ParameterizedTypeReference<
                                            List<ProviderPublicSearchDTO>
                                    >() {
                                    }
                            )
                            .timeout(REQUEST_TIMEOUT)
                            .block();

            return providers == null
                    ? List.of()
                    : providers;

        } catch (Exception e) {
            log.error(
                    "Không lấy được danh sách provider ACTIVE: {}",
                    e.getMessage(),
                    e
            );

            return List.of();
        }
    }

    public List<ProviderPublicSearchDTO>
    getActiveProvidersByCategoryId(
            Long serviceCategoryId
    ) {
        if (serviceCategoryId == null) {
            log.warn(
                    "Không thể tìm provider vì serviceCategoryId=null"
            );

            return List.of();
        }

        String url =
                providerServiceUrl
                        + "/api/providers/public-search/active"
                        + "?serviceCategoryId={serviceCategoryId}";

        log.info(
                "Gọi provider-service: baseUrl={}, serviceCategoryId={}",
                providerServiceUrl,
                serviceCategoryId
        );

        try {
            List<ProviderPublicSearchDTO> providers =
                    webClientBuilder.build()
                            .get()
                            .uri(
                                    url,
                                    serviceCategoryId
                            )
                            .retrieve()
                            .bodyToMono(
                                    new ParameterizedTypeReference<
                                            List<ProviderPublicSearchDTO>
                                    >() {
                                    }
                            )
                            .timeout(REQUEST_TIMEOUT)
                            .block();

            List<ProviderPublicSearchDTO> safeProviders =
                    providers == null
                            ? List.of()
                            : providers;

            log.info(
                    "Provider-service trả về {} provider cho categoryId={}",
                    safeProviders.size(),
                    serviceCategoryId
            );

            return safeProviders;

        } catch (Exception e) {
            log.error(
                    "Lỗi gọi provider-service với categoryId={}: {}",
                    serviceCategoryId,
                    e.getMessage(),
                    e
            );

            return List.of();
        }
    }
}