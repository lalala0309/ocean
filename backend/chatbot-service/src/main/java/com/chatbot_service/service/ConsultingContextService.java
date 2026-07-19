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
                chatHistoryService.getConsultingData(
                        sessionId
                );

        return convertToDTO(context);
    }

    /**
     * Merge dữ liệu mới vào context cũ.
     *
     * updates:
     * chỉ chứa field khách vừa cung cấp hoặc thay đổi.
     *
     * fieldsToClear:
     * các đường dẫn cần xóa, ví dụ:
     * - selectedPackage
     * - selectedProvider
     * - budget.maxPrice
     */
    public ConsultingContextDTO mergeContext(
            String sessionId,
            Map<String, Object> updates,
            List<String> fieldsToClear
    ) {
        Map<String, Object> oldContext =
                chatHistoryService.getConsultingData(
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
                        : new LinkedHashMap<>(updates);

        Map<String, Object> merged =
                chatHistoryService.mergeConsultingData(
                        sessionId,
                        safeUpdates
                );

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
         * Nếu đổi service:
         * - selectedPackage cũ không còn hợp lệ;
         * - selectedProvider cũ có thể không còn hợp lệ;
         * - kết quả package/provider trước đó hết hiệu lực.
         */
        if (serviceChanged(
                oldServiceId,
                newServiceId
        )) {
            merged.remove("selectedPackage");
            merged.remove("selectedProvider");
            merged.remove("lastPackageIds");
            merged.remove("lastProviderIds");
        }

        /*
         * Nếu đổi package:
         * provider cũ có thể không cung cấp package mới.
         */
        if (packageChanged(
                oldPackageId,
                newPackageId
        )) {
            merged.remove("selectedProvider");
            merged.remove("lastProviderIds");
        }

        chatHistoryService.mergeConsultingData(
                sessionId,
                merged
        );

        return convertToDTO(merged);
    }

    public ConsultingContextDTO resetContext(
            String sessionId
    ) {
        chatHistoryService.clearConsultingData(
                sessionId
        );

        return new ConsultingContextDTO();
    }

    public Map<String, Object> getContextAsMap(
            String sessionId
    ) {
        return chatHistoryService.getConsultingData(
                sessionId
        );
    }

    private boolean serviceChanged(
            Long oldServiceId,
            Long newServiceId
    ) {
        return oldServiceId != null
                && newServiceId != null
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
                && newPackageId != null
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

        if (!(parentValue instanceof Map<?, ?> parentMap)) {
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
        } catch (NumberFormatException e) {
            return null;
        }
    }

    /**
     * Hỗ trợ xóa field:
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
                fieldPath.split("\\.");

        Map<String, Object> current =
                source;

        for (int index = 0;
             index < parts.length - 1;
             index++) {

            Object next =
                    current.get(parts[index]);

            if (!(next instanceof Map<?, ?> nextMap)) {
                return;
            }

            current =
                    (Map<String, Object>) nextMap;
        }

        current.remove(
                parts[parts.length - 1]
        );
    }
}