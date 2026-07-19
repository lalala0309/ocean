package com.chatbot_service.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.chatbot_service.client.ProviderClient;
import com.chatbot_service.client.ServiceClient;
import com.chatbot_service.dto.AvailableServiceDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ConsultingService {

    private static final String ACTION_ASK_MORE =
            "ASK_MORE";

    private static final String ACTION_SHOW_PACKAGES =
            "SHOW_SERVICE_PACKAGES";

    private static final String ACTION_SHOW_PROVIDERS =
            "SHOW_SERVICE_PROVIDERS";

    private final ChatHistoryService chatHistoryService;
    private final ServiceClient serviceClient;
    private final ProviderClient providerClient;
    private final ConsultingContextService consultingContextService;

    public Object handle(
            String sessionId,
            Map<String, Object> params,
            Long userId,
            boolean isAuthenticated
    ) {
        Map<String, Object> safeParams =
                params == null
                        ? new LinkedHashMap<>()
                        : params;

        String action =
                getString(
                        safeParams,
                        "action"
                );

        String reply =
                getString(
                        safeParams,
                        "reply"
                );

        boolean resetContext =
                getBoolean(
                        safeParams,
                        "resetContext",
                        false
                );

        Map<String, Object> incomingConsulting =
                getMap(
                        safeParams,
                        "consultingDraft"
                );

        Map<String, Object> currentConsulting;

        if (resetContext) {
        consultingContextService.resetContext(
                sessionId
        );

        currentConsulting =
                new LinkedHashMap<>();
        } else {
        currentConsulting =
                consultingContextService.getContextAsMap(
                        sessionId
                );
        }

        migrateLegacyServiceSelection(
                currentConsulting
        );

        consultingContextService.mergeContext(
                sessionId,
                incomingConsulting,
                List.of()
        );

        currentConsulting =
                consultingContextService.getContextAsMap(
                        sessionId
                );

        if (action == null || action.isBlank()) {
            action = ACTION_ASK_MORE;
        }

        return switch (action) {
            case ACTION_SHOW_PACKAGES ->
                    handleShowPackages(
                            reply,
                            currentConsulting
                    );

            case ACTION_SHOW_PROVIDERS ->
                    handleShowProviders(
                            reply,
                            currentConsulting
                    );

            case ACTION_ASK_MORE ->
                    handleAskMore(
                            reply,
                            currentConsulting
                    );

            default ->
                    handleAskMore(
                            "Bạn mô tả thêm nhu cầu "
                                    + "để mình hỗ trợ chính xác hơn nhé.",
                            currentConsulting
                    );
        };
    }

    private Object handleAskMore(
            String reply,
            Map<String, Object> consultingContext
    ) {
        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "message",
                safeReply(
                        reply,
                        "Bạn có thể mô tả thêm nhu cầu "
                                + "của mình giúp mình nhé."
                )
        );

        result.put(
                "action",
                "CONSULTING_ASK_MORE"
        );

        result.put(
                "consultingDraft",
                consultingContext
        );

        return result;
    }

    private Object handleShowPackages(
            String reply,
            Map<String, Object> consultingContext
    ) {
        AvailableServiceDTO selectedService =
                resolveSelectedService(
                        consultingContext
                );

        if (selectedService == null) {
            return handleAskMore(
                    "Mình chưa xác định được dịch vụ "
                            + "cần hiển thị gói. "
                            + "Bạn mô tả thêm nhu cầu nhé.",
                    consultingContext
            );
        }

        List<Map<String, Object>> packages;

        try {
            packages =
                    serviceClient.getPackagesByServiceId(
                            selectedService.getServiceId()
                    );
        } catch (Exception e) {
            log.error(
                    "Không lấy được package của serviceId {}",
                    selectedService.getServiceId(),
                    e
            );

            return Map.of(
                    "message",
                    "Hiện tại mình chưa lấy được danh sách gói. "
                            + "Bạn vui lòng thử lại sau nhé.",
                    "action",
                    "CONSULTING_ASK_MORE",
                    "consultingDraft",
                    consultingContext
            );
        }

        Map<String, Object> filters =
                getMap(
                        consultingContext,
                        "filters"
                );

        List<Map<String, Object>> filteredPackages =
                applyPackageFilters(
                        packages,
                        filters
                );

        Map<String, Object> result =
                new LinkedHashMap<>();

        if (filteredPackages.isEmpty()) {
            result.put(
                    "message",
                    buildNoPackageMessage(
                            selectedService,
                            filters
                    )
            );
        } else {
            result.put(
                    "message",
                    safeReply(
                            reply,
                            "Mình đã tìm thấy các gói "
                                    + selectedService.getServiceName()
                                    + " phù hợp cho bạn."
                    )
            );
        }

        result.put(
                "action",
                "CONSULTING_SHOW_PACKAGES"
        );

        result.put(
                "serviceId",
                selectedService.getServiceId()
        );

        result.put(
                "serviceName",
                selectedService.getServiceName()
        );

        result.put(
                "filters",
                filters
        );

        result.put(
                "consultingDraft",
                consultingContext
        );

        result.put(
                "items",
                filteredPackages
        );

        return result;
    }

    private Object handleShowProviders(
            String reply,
            Map<String, Object> consultingContext
    ) {
        AvailableServiceDTO selectedService =
                resolveSelectedService(
                        consultingContext
                );

        if (selectedService == null) {
            return handleAskMore(
                    "Mình chưa xác định được dịch vụ "
                            + "cần tìm nhà cung cấp. "
                            + "Bạn mô tả thêm nhu cầu nhé.",
                    consultingContext
            );
        }

        Long categoryId =
                selectedService.getCategoryId();

        if (categoryId == null) {
            return Map.of(
                    "message",
                    "Dịch vụ "
                            + selectedService.getServiceName()
                            + " hiện chưa có nhóm nhà cung cấp phù hợp.",
                    "action",
                    "CONSULTING_SHOW_PROVIDERS",
                    "items",
                    List.of(),
                    "consultingDraft",
                    consultingContext
            );
        }

        Object providers;

        try {
            providers =
                    providerClient
                            .getActiveProvidersByCategoryId(
                                    categoryId
                            );
        } catch (Exception e) {
            log.error(
                    "Không lấy được provider theo categoryId {}",
                    categoryId,
                    e
            );

            return Map.of(
                    "message",
                    "Hiện tại mình chưa lấy được danh sách "
                            + "nhà cung cấp. Bạn thử lại sau nhé.",
                    "action",
                    "CONSULTING_SHOW_PROVIDERS",
                    "items",
                    List.of(),
                    "consultingDraft",
                    consultingContext
            );
        }

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "message",
                safeReply(
                        reply,
                        "Mình đã tìm thấy các nhà cung cấp "
                                + selectedService.getServiceName()
                                + " phù hợp cho bạn."
                )
        );

        result.put(
                "action",
                "CONSULTING_SHOW_PROVIDERS"
        );

        result.put(
                "serviceId",
                selectedService.getServiceId()
        );

        result.put(
                "serviceName",
                selectedService.getServiceName()
        );

        result.put(
                "serviceCategoryId",
                categoryId
        );

        result.put(
                "consultingDraft",
                consultingContext
        );

        result.put(
                "items",
                providers == null
                        ? List.of()
                        : providers
        );

        return result;
    }

    private AvailableServiceDTO resolveSelectedService(
            Map<String, Object> consultingContext
    ) {
        Map<String, Object> selectedService =
                getMap(
                        consultingContext,
                        "selectedService"
                );

        Long serviceId =
                getLong(
                        selectedService,
                        "serviceId"
                );

        if (serviceId == null) {
            serviceId =
                    getLong(
                            consultingContext,
                            "suggestedServiceId"
                    );
        }

        if (serviceId == null) {
            return null;
        }

        try {
            return serviceClient
                    .findAvailableServiceById(
                            serviceId
                    );
        } catch (Exception e) {
            log.error(
                    "Không xác thực được serviceId {}",
                    serviceId,
                    e
            );

            return null;
        }
    }

    private List<Map<String, Object>> applyPackageFilters(
            List<Map<String, Object>> packages,
            Map<String, Object> filters
    ) {
        if (packages == null || packages.isEmpty()) {
            return List.of();
        }

        Long minPrice =
                getLong(
                        filters,
                        "minPrice"
                );

        Long maxPrice =
                getLong(
                        filters,
                        "maxPrice"
                );
        boolean minPriceInclusive =
        getBoolean(
                filters,
                "minPriceInclusive",
                true
        );

        boolean maxPriceInclusive =
                getBoolean(
                        filters,
                        "maxPriceInclusive",
                        true
                );

        String sort =
                getString(
                        filters,
                        "sort"
                );

        List<Map<String, Object>> result =
                new ArrayList<>();

        for (Map<String, Object> packageItem : packages) {
            BigDecimal price =
                    extractPrice(
                            packageItem
                    );

            if (price == null) {
                continue;
            }

            if (minPrice != null) {
                int comparison =
                        price.compareTo(
                                BigDecimal.valueOf(
                                        minPrice
                                )
                        );

                boolean invalidMinPrice =
                        minPriceInclusive
                                ? comparison < 0
                                : comparison <= 0;

                if (invalidMinPrice) {
                        continue;
                }
            }

            if (maxPrice != null) {
                int comparison =
                        price.compareTo(
                                BigDecimal.valueOf(
                                        maxPrice
                                )
                        );

                boolean invalidMaxPrice =
                        maxPriceInclusive
                                ? comparison > 0
                                : comparison >= 0;

                if (invalidMaxPrice) {
                        continue;
                }
             }

            result.add(packageItem);
        }

        if ("PRICE_ASC".equals(sort)) {
            result.sort(
                    Comparator.comparing(
                            this::extractPrice,
                            Comparator.nullsLast(
                                    Comparator.naturalOrder()
                            )
                    )
            );
        }

        if ("PRICE_DESC".equals(sort)) {
            result.sort(
                    Comparator.comparing(
                            this::extractPrice,
                            Comparator.nullsLast(
                                    Comparator.reverseOrder()
                            )
                    )
            );
        }

        return result;
    }

    private BigDecimal extractPrice(
            Map<String, Object> packageItem
    ) {
        if (packageItem == null) {
            return null;
        }

        Object rawPrice =
                packageItem.get("basePrice");

        if (rawPrice == null) {
            rawPrice =
                    packageItem.get("price");
        }

        if (rawPrice == null) {
            rawPrice =
                    packageItem.get("totalPrice");
        }

        if (rawPrice == null) {
            return null;
        }

        try {
            return new BigDecimal(
                    rawPrice.toString()
            );
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private String buildNoPackageMessage(
            AvailableServiceDTO service,
            Map<String, Object> filters
    ) {
        Long minPrice =
                getLong(
                        filters,
                        "minPrice"
                );

        Long maxPrice =
                getLong(
                        filters,
                        "maxPrice"
                );
        boolean minPriceInclusive =
        getBoolean(
                filters,
                "minPriceInclusive",
                true
        );

        boolean maxPriceInclusive =
                getBoolean(
                        filters,
                        "maxPriceInclusive",
                        true
                );

        if (minPrice != null && maxPrice != null) {
            return "Hiện chưa có gói "
                    + service.getServiceName()
                    + " trong khoảng giá "
                    + formatMoney(minPrice)
                    + " đến "
                    + formatMoney(maxPrice)
                    + ".";
        }

        if (maxPrice != null) {
        String condition =
                maxPriceInclusive
                        ? "không quá "
                        : "dưới ";

        return "Hiện chưa có gói "
                + service.getServiceName()
                + " "
                + condition
                + formatMoney(maxPrice)
                + ".";
        }

        if (minPrice != null) {
        String condition =
                minPriceInclusive
                        ? "từ "
                        : "trên ";

        String suffix =
                minPriceInclusive
                        ? " trở lên"
                        : "";

        return "Hiện chưa có gói "
                + service.getServiceName()
                + " "
                + condition
                + formatMoney(minPrice)
                + suffix
                + ".";
        }

        return "Hiện dịch vụ "
                + service.getServiceName()
                + " chưa có gói khả dụng.";
    }

    private String formatMoney(Long amount) {
        return String.format(
                "%,dđ",
                amount
        );
    }

    private void migrateLegacyServiceSelection(
            Map<String, Object> consultingContext
    ) {
        if (
            consultingContext.containsKey(
                    "selectedService"
            )
        ) {
            return;
        }

        Long oldServiceId =
                getLong(
                        consultingContext,
                        "suggestedServiceId"
                );

        String oldServiceName =
                getString(
                        consultingContext,
                        "suggestedServiceName"
                );

        if (oldServiceId == null) {
            return;
        }

        Map<String, Object> selectedService =
                new LinkedHashMap<>();

        selectedService.put(
                "serviceId",
                oldServiceId
        );

        selectedService.put(
                "serviceName",
                oldServiceName
        );

        consultingContext.put(
                "selectedService",
                selectedService
        );

        consultingContext.remove(
                "suggestedServiceId"
        );

        consultingContext.remove(
                "suggestedServiceName"
        );
    }

    private void mergeConsultingContext(
            Map<String, Object> target,
            Map<String, Object> incoming
    ) {
        if (incoming == null) {
            return;
        }

        incoming.forEach((key, value) -> {
            if (
                key == null
                || value == null
            ) {
                return;
            }

            if (
                value instanceof String text
                && text.isBlank()
            ) {
                return;
            }

            if (
                value instanceof Map<?, ?> rawMap
            ) {
                Map<String, Object> currentNested =
                        getMap(
                                target,
                                key
                        );

                Map<String, Object> incomingNested =
                        convertMap(
                                rawMap
                        );

                mergeNonNullValues(
                        currentNested,
                        incomingNested
                );

                target.put(
                        key,
                        currentNested
                );

                return;
            }

            target.put(
                    key,
                    value
            );
        });
    }

    private void mergeNonNullValues(
            Map<String, Object> target,
            Map<String, Object> incoming
    ) {
        incoming.forEach((key, value) -> {
            if (
                key == null
                || value == null
            ) {
                return;
            }

            if (
                value instanceof String text
                && text.isBlank()
            ) {
                return;
            }

            target.put(
                    key,
                    value
            );
        });
    }

    private Map<String, Object> convertMap(
            Map<?, ?> rawMap
    ) {
        Map<String, Object> result =
                new LinkedHashMap<>();

        rawMap.forEach((key, value) -> {
            if (key != null) {
                result.put(
                        key.toString(),
                        value
                );
            }
        });

        return result;
    }

    private Map<String, Object> getMap(
            Map<String, Object> source,
            String key
    ) {
        if (source == null) {
            return new LinkedHashMap<>();
        }

        Object value =
                source.get(key);

        if (!(value instanceof Map<?, ?> rawMap)) {
            return new LinkedHashMap<>();
        }

        return convertMap(rawMap);
    }

    private String getString(
            Map<String, Object> source,
            String key
    ) {
        if (source == null) {
            return null;
        }

        Object value =
                source.get(key);

        if (value == null) {
            return null;
        }

        String text =
                value.toString().trim();

        return text.isBlank()
                ? null
                : text;
    }

    private Long getLong(
            Map<String, Object> source,
            String key
    ) {
        if (source == null) {
            return null;
        }

        Object value =
                source.get(key);

        if (value == null) {
            return null;
        }

        if (value instanceof Number number) {
            return number.longValue();
        }

        try {
            return Long.parseLong(
                    value.toString()
            );
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private boolean getBoolean(
            Map<String, Object> source,
            String key,
            boolean defaultValue
    ) {
        if (source == null) {
            return defaultValue;
        }

        Object value =
                source.get(key);

        if (value instanceof Boolean booleanValue) {
            return booleanValue;
        }

        if (value instanceof String text) {
            return Boolean.parseBoolean(
                    text
            );
        }

        return defaultValue;
    }

    private String safeReply(
            String reply,
            String fallback
    ) {
        if (reply == null || reply.isBlank()) {
            return fallback;
        }

        return reply;
    }
}