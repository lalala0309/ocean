package com.chatbot_service.service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.chatbot_service.dto.ConsultingContextDTO;
import com.fasterxml.jackson.databind.ObjectMapper;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ConsultingContextService {

    private final ChatHistoryService chatHistoryService;
    private final ObjectMapper objectMapper;

    public ConsultingContextDTO getContext(
            String sessionId
    ) {
        Map<String, Object> context =
                deepCopy(
                        chatHistoryService
                                .getConsultingData(
                                        sessionId
                                )
                );

        normalizeContextTypes(
                context
        );

        return convertToDTO(context);
    }

    /**
     * Merge thông tin mới vào context hiện tại.
     *
     * updates:
     * chỉ chứa những field khách vừa cung cấp
     * hoặc vừa thay đổi.
     *
     * fieldsToClear:
     * danh sách field cần xóa, ví dụ:
     *
     * selectedPackage
     * selectedProvider
     * budget.maxPrice
     */
    public ConsultingContextDTO mergeContext(
            String sessionId,
            Map<String, Object> updates,
            List<String> fieldsToClear
    ) {
        Map<String, Object> oldContext =
                chatHistoryService
                        .getConsultingData(
                                sessionId
                        );

        Long oldServiceId =
                extractNestedLong(
                        oldContext,
                        "selectedService",
                        "serviceId"
                );

        Long oldPackageId =
                extractNestedLong(
                        oldContext,
                        "selectedPackage",
                        "packageId"
                );

        Map<String, Object> safeUpdates =
                updates == null
                        ? new LinkedHashMap<>()
                        : new LinkedHashMap<>(
                                updates
                        );

        /*
         * Merge dữ liệu mới vào context hiện tại.
         */
        Map<String, Object> merged =
                deepCopy(oldContext);

        deepMerge(
                merged,
                safeUpdates
        );

        /*
         * Xóa những field AI yêu cầu xóa.
         */
        if (fieldsToClear != null) {
            for (String fieldPath : fieldsToClear) {
                removeByPath(
                        merged,
                        fieldPath
                );
            }
        }

        Long newServiceId =
                extractNestedLong(
                        merged,
                        "selectedService",
                        "serviceId"
                );

        Long newPackageId =
                extractNestedLong(
                        merged,
                        "selectedPackage",
                        "packageId"
                );

        /*
         * Nếu khách đổi dịch vụ:
         *
         * - package cũ không còn chắc chắn hợp lệ;
         * - provider cũ có thể không cung cấp dịch vụ mới;
         * - danh sách package/provider trước đó hết hiệu lực.
         */
        if (serviceChanged(
                oldServiceId,
                newServiceId
        )) {
            merged.remove(
                    "selectedPackage"
            );

            merged.remove(
                    "selectedProvider"
            );

            merged.remove(
                    "recentPackageIds"
            );

            merged.remove(
                    "recentProviderIds"
            );

            // Dọn dữ liệu cũ trong thời gian migration.
            merged.remove(
                    "lastPackageIds"
            );

            merged.remove(
                    "recentProviderIds"
            );

            // Dọn dữ liệu cũ trong thời gian migration.
            merged.remove(
                    "lastProviderIds"
            );
        }

        /*
         * Nếu khách đổi package:
         *
         * provider cũ có thể không cung cấp package mới.
         */
        if (packageChanged(
                oldPackageId,
                newPackageId
        )) {
            merged.remove(
                    "selectedProvider"
            );

            merged.remove(
                    "lastProviderIds"
            );
        }

        /*
         * Chuẩn hóa kiểu dữ liệu trước khi lưu.
         *
         * Việc này bảo vệ cả session cũ đã từng lưu:
         * quantity = "dưới 10 người"
         * budget = "dưới 1 triệu"
         */
        normalizeContextTypes(
                merged
        );

        /*
         * Phải replace toàn bộ namespace consulting.
         *
         * Không dùng mergeConsultingData() ở đây vì những
         * field đã remove sẽ không bị xóa khỏi database.
         */
        chatHistoryService
                .replaceConsultingData(
                        sessionId,
                        merged
                );

        return convertToDTO(merged);
    }

    public ConsultingContextDTO resetContext(
            String sessionId
    ) {
        chatHistoryService
                .clearConsultingData(
                        sessionId
                );

        return new ConsultingContextDTO();
    }

    public Map<String, Object> getContextAsMap(
            String sessionId
    ) {
        Map<String, Object> context =
                deepCopy(
                        chatHistoryService
                                .getConsultingData(
                                        sessionId
                                )
                );

        normalizeContextTypes(
                context
        );

        return context;
    }

    /**
     * Chuẩn hóa context động trước khi convert sang DTO.
     *
     * Mục tiêu:
     * - quantity luôn là Integer hoặc null;
     * - chuỗi quantity cũ được chuyển sang quantityDescription;
     * - budget/location sai kiểu không làm Jackson ném lỗi;
     * - migrate lastPackageIds/lastProviderIds sang recent*.
     */
    private void normalizeContextTypes(
            Map<String, Object> context
    ) {
        if (context == null || context.isEmpty()) {
            return;
        }

        normalizeQuantity(
                context
        );

        migrateLegacyIdLists(
                context
        );

        removeWhenNotMap(
                context,
                "budget"
        );

        removeWhenNotMap(
                context,
                "location"
        );

        removeWhenNotMap(
                context,
                "selectedService"
        );

        removeWhenNotMap(
                context,
                "selectedPackage"
        );

        removeWhenNotMap(
                context,
                "selectedProvider"
        );

        removeWhenNotMap(
                context,
                "packagePreferences"
        );

        removeWhenNotMap(
                context,
                "providerPreferences"
        );

        normalizeLongList(
                context,
                "recentPackageIds"
        );

        normalizeLongList(
                context,
                "recentProviderIds"
        );
    }

    private void normalizeQuantity(
            Map<String, Object> context
    ) {
        Object rawQuantity =
                context.get(
                        "quantity"
                );

        if (rawQuantity == null) {
            return;
        }

        Integer normalizedQuantity =
                toInteger(
                        rawQuantity
                );

        if (normalizedQuantity != null) {
            context.put(
                    "quantity",
                    normalizedQuantity
            );

            return;
        }

        if (
                rawQuantity instanceof String text
                && !text.isBlank()
                && !context.containsKey(
                        "quantityDescription"
                )
        ) {
            context.put(
                    "quantityDescription",
                    text.trim()
            );
        }

        context.remove(
                "quantity"
        );
    }

    private Integer toInteger(
            Object value
    ) {
        if (value instanceof Integer integer) {
            return integer >= 0
                    ? integer
                    : null;
        }

        if (value instanceof Number number) {
            double doubleValue =
                    number.doubleValue();

            int intValue =
                    number.intValue();

            if (
                    doubleValue < 0
                    || doubleValue != intValue
            ) {
                return null;
            }

            return intValue;
        }

        if (value instanceof String text) {
            String normalized =
                    text.trim();

            if (normalized.isBlank()) {
                return null;
            }

            try {
                int parsed =
                        Integer.parseInt(
                                normalized
                        );

                return parsed >= 0
                        ? parsed
                        : null;

            } catch (NumberFormatException exception) {
                return null;
            }
        }

        return null;
    }

    private void migrateLegacyIdLists(
            Map<String, Object> context
    ) {
        if (
                !context.containsKey(
                        "recentPackageIds"
                )
                && context.containsKey(
                        "lastPackageIds"
                )
        ) {
            context.put(
                    "recentPackageIds",
                    context.get(
                            "lastPackageIds"
                    )
            );
        }

        if (
                !context.containsKey(
                        "recentProviderIds"
                )
                && context.containsKey(
                        "lastProviderIds"
                )
        ) {
            context.put(
                    "recentProviderIds",
                    context.get(
                            "lastProviderIds"
                    )
            );
        }

        context.remove(
                "lastPackageIds"
        );

        context.remove(
                "lastProviderIds"
        );
    }

    private void removeWhenNotMap(
            Map<String, Object> context,
            String key
    ) {
        Object value =
                context.get(key);

        if (
                value != null
                && !(value instanceof Map<?, ?>)
        ) {
            context.remove(key);
        }
    }

    private void normalizeLongList(
            Map<String, Object> context,
            String key
    ) {
        Object rawValue =
                context.get(key);

        if (!(rawValue instanceof List<?> rawList)) {
            context.put(
                    key,
                    List.of()
            );

            return;
        }

        List<Long> normalized =
                new java.util.ArrayList<>();

        for (Object item : rawList) {
            Long id =
                    toLong(
                            item
                    );

            if (
                    id != null
                    && id >= 0
                    && !normalized.contains(id)
            ) {
                normalized.add(id);
            }
        }

        context.put(
                key,
                normalized
        );
    }

    private Long toLong(
            Object value
    ) {
        if (value instanceof Number number) {
            return number.longValue();
        }

        if (value instanceof String text) {
            try {
                return Long.parseLong(
                        text.trim()
                );
            } catch (NumberFormatException exception) {
                return null;
            }
        }

        return null;
    }

    private boolean serviceChanged(
            Long oldServiceId,
            Long newServiceId
    ) {
        return oldServiceId != null
                && !Objects.equals(
                        oldServiceId,
                        newServiceId
                );
    }

    private boolean packageChanged(
            Long oldPackageId,
            Long newPackageId
    ) {
        return oldPackageId != null
                && !Objects.equals(
                        oldPackageId,
                        newPackageId
                );
    }

    private ConsultingContextDTO convertToDTO(
            Map<String, Object> context
    ) {
        if (context == null || context.isEmpty()) {
            return new ConsultingContextDTO();
        }

        return objectMapper.convertValue(
                context,
                ConsultingContextDTO.class
        );
    }

    private Map<String, Object> deepCopy(
            Map<String, Object> source
    ) {
        if (source == null || source.isEmpty()) {
            return new LinkedHashMap<>();
        }

        return objectMapper.convertValue(
                source,
                new com.fasterxml.jackson.core.type.TypeReference<
                        LinkedHashMap<String, Object>
                >() {
                }
        );
    }

    @SuppressWarnings("unchecked")
    private void deepMerge(
            Map<String, Object> target,
            Map<String, Object> updates
    ) {
        if (updates == null || updates.isEmpty()) {
            return;
        }

        updates.forEach((key, value) -> {
            if (key == null || value == null) {
                return;
            }

            if (value instanceof String text
                    && text.isBlank()) {
                return;
            }

            if (value instanceof Map<?, ?> incomingMap) {
                Object currentValue =
                        target.get(key);

                Map<String, Object> currentNested;

                if (currentValue
                        instanceof Map<?, ?> currentMap) {

                    currentNested =
                            new LinkedHashMap<>(
                                    (Map<String, Object>)
                                            currentMap
                            );
                } else {
                    currentNested =
                            new LinkedHashMap<>();
                }

                Map<String, Object> incomingNested =
                        new LinkedHashMap<>();

                incomingMap.forEach(
                        (nestedKey, nestedValue) -> {
                            if (nestedKey != null) {
                                incomingNested.put(
                                        nestedKey.toString(),
                                        nestedValue
                                );
                            }
                        }
                );

                deepMerge(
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

    private Long extractNestedLong(
            Map<String, Object> source,
            String parentKey,
            String childKey
    ) {
        if (source == null) {
            return null;
        }

        Object parentValue =
                source.get(parentKey);

        if (!(parentValue
                instanceof Map<?, ?> parentMap)) {
            return null;
        }

        Object value =
                parentMap.get(childKey);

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
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    /**
     * Hỗ trợ xóa:
     *
     * selectedPackage
     * budget.maxPrice
     * selectedService.serviceId
     */
    @SuppressWarnings("unchecked")
    private void removeByPath(
            Map<String, Object> source,
            String fieldPath
    ) {
        if (source == null
                || fieldPath == null
                || fieldPath.isBlank()) {
            return;
        }

        String[] parts =
                fieldPath.trim().split("\\.");

        Map<String, Object> current =
                source;

        for (
                int index = 0;
                index < parts.length - 1;
                index++
        ) {
            Object next =
                    current.get(
                            parts[index]
                    );

            if (!(next
                    instanceof Map<?, ?> nextMap)) {
                return;
            }

            current =
                    (Map<String, Object>) nextMap;
        }

        current.remove(
                parts[
                        parts.length - 1
                ]
        );
    }
}