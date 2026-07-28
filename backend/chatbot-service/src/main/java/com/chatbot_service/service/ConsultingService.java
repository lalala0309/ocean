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
import com.chatbot_service.dto.ProviderPublicSearchDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class ConsultingService {

        private static final String ACTION_ASK_CLARIFICATION =
                "ASK_CLARIFICATION";

        private static final String ACTION_SHOW_PACKAGES =
                "SHOW_PACKAGES";

        private static final String ACTION_SHOW_PROVIDERS =
                "SHOW_PROVIDER_PACKAGES";

        private static final String ACTION_RECOMMEND_PACKAGES =
                "RECOMMEND_PACKAGES";

        private static final String ACTION_EXPLAIN_PACKAGE =
                "EXPLAIN_PACKAGE";

        private static final String ACTION_COMPARE_PACKAGES =
                "COMPARE_PACKAGES";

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
                         "discoveryDraft"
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

        mergeNonNullValues(
                currentConsulting,
                incomingConsulting
        );

        consultingContextService.mergeContext(
                sessionId,
                currentConsulting,
                List.of()
        );

        currentConsulting =
                consultingContextService.getContextAsMap(
                        sessionId
                );
        if (action == null || action.isBlank()) {
        action = ACTION_ASK_CLARIFICATION;
        }

        return switch (action) {
        case ACTION_SHOW_PACKAGES ->
                handleShowPackages(
                        sessionId,
                        reply,
                        currentConsulting
                );

        case ACTION_SHOW_PROVIDERS ->
                handleShowProviders(
                        sessionId,
                        reply,
                        currentConsulting
                );

        case ACTION_RECOMMEND_PACKAGES ->
                handleRecommendPackages(
                        sessionId,
                        reply,
                        currentConsulting,
                        safeParams
                );

        case ACTION_EXPLAIN_PACKAGE ->
                handleExplainPackage(
                        sessionId,
                        reply,
                        currentConsulting,
                        safeParams
                );

        case ACTION_COMPARE_PACKAGES ->
                handleComparePackages(
                        sessionId,
                        reply,
                        currentConsulting,
                        safeParams
                );

        case ACTION_ASK_CLARIFICATION ->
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

    private Object handleRecommendPackages(
            String sessionId,
            String reply,
            Map<String, Object> consultingContext,
            Map<String, Object> params
    ) {
        List<Long> recommendedPackageIds =
                getLongList(
                        params,
                        "recommendedPackageIds"
                );

        List<Map<String, Object>> candidatePackages =
                getMapList(
                        params,
                        "candidatePackages"
                );

        if (candidatePackages.isEmpty()) {
            Map<String, Object> result =
                    new LinkedHashMap<>();

            result.put(
                    "message",
                    "Mình chưa lấy được danh sách gói dịch vụ "
                            + "để tư vấn."
            );

            result.put(
                    "action",
                    "CONSULTING_RECOMMEND_PACKAGES"
            );

            result.put(
                    "items",
                    List.of()
            );

            result.put(
                    "recommendedPackageIds",
                    recommendedPackageIds
            );

            result.put(
                    "consultingDraft",
                    consultingContext
            );

            log.warn(
                    "Không có candidatePackages để ánh xạ. "
                            + "recommendedPackageIds={}",
                    recommendedPackageIds
            );

            return result;
        }

        List<Map<String, Object>> recommendedPackages =
                candidatePackages.stream()
                        .filter(item -> {
                            Long packageId =
                                    getLong(
                                            item,
                                            "packageId"
                                    );

                            return packageId != null
                                    && recommendedPackageIds
                                            .contains(packageId);
                        })
                        .toList();

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "message",
                safeReply(
                        reply,
                        recommendedPackages.isEmpty()
                                ? "Mình chưa tìm thấy gói thực sự "
                                        + "phù hợp với yêu cầu hiện tại."
                                : "Đây là những gói phù hợp nhất "
                                        + "với nhu cầu của bạn."
                )
        );

        result.put(
                "action",
                "CONSULTING_RECOMMEND_PACKAGES"
        );

        result.put(
                "items",
                recommendedPackages
        );

        result.put(
                "recommendedPackageIds",
                recommendedPackageIds
        );

        Map<String, Object> contextUpdates =
                new LinkedHashMap<>();

        contextUpdates.put(
                "recentPackageIds",
                recommendedPackageIds
        );

        if (recommendedPackages.size() == 1) {
            Map<String, Object> onlyPackage =
                    recommendedPackages.get(0);

            contextUpdates.put(
                    "selectedPackage",
                    Map.of(
                            "packageId",
                            getLong(
                                    onlyPackage,
                                    "packageId"
                            ),
                            "packageName",
                            safeText(
                                    getString(
                                            onlyPackage,
                                            "packageName"
                                    ),
                                    getString(
                                            onlyPackage,
                                            "name"
                                    )
                            )
                    )
            );
        }

        consultingContextService.mergeContext(
                sessionId,
                contextUpdates,
                List.of()
        );

        result.put(
                "consultingDraft",
                consultingContextService.getContextAsMap(
                        sessionId
                )
        );

        log.info(
                "AI đề xuất package: recommendedIds={}, "
                        + "candidateCount={}, resultCount={}",
                recommendedPackageIds,
                candidatePackages.size(),
                recommendedPackages.size()
        );

        return result;
    }

    private List<Long> getLongList(
            Map<String, Object> source,
            String key
    ) {
        if (source == null) {
            return List.of();
        }

        Object value = source.get(key);

        if (!(value instanceof List<?> rawList)) {
            return List.of();
        }

        List<Long> result =
                new ArrayList<>();

        for (Object item : rawList) {
            if (item instanceof Number number) {
                result.add(
                        number.longValue()
                );
                continue;
            }

            if (item != null) {
                try {
                    result.add(
                            Long.parseLong(
                                    item.toString()
                            )
                    );
                } catch (NumberFormatException ignored) {
                    log.debug(
                            "Bỏ qua recommendedPackageId không hợp lệ: {}",
                            item
                    );
                }
            }
        }

        return result;
    }

    private List<Map<String, Object>> getMapList(
            Map<String, Object> source,
            String key
    ) {
        if (source == null) {
            return List.of();
        }

        Object value = source.get(key);

        if (!(value instanceof List<?> rawList)) {
            return List.of();
        }

        List<Map<String, Object>> result =
                new ArrayList<>();

        for (Object item : rawList) {
            if (item instanceof Map<?, ?> rawMap) {
                result.add(
                        convertMap(rawMap)
                );
            }
        }

        return result;
    }

    private Object handleExplainPackage(
            String sessionId,
            String reply,
            Map<String, Object> consultingContext,
            Map<String, Object> params
    ) {
        Long targetPackageId =
                getLong(
                        params,
                        "targetPackageId"
                );

        List<Map<String, Object>> candidatePackages =
                getMapList(
                        params,
                        "candidatePackages"
                );

        Map<String, Object> targetPackage =
                findPackageById(
                        candidatePackages,
                        targetPackageId
                );

        if (targetPackage == null) {
            return handleAskMore(
                    "Bạn muốn xem chi tiết gói nào trong "
                            + "các gói vừa hiển thị?",
                    consultingContext
            );
        }

        Map<String, Object> selectedPackage =
                new LinkedHashMap<>();

        selectedPackage.put(
                "packageId",
                getLong(
                        targetPackage,
                        "packageId"
                )
        );

        selectedPackage.put(
                "packageName",
                safeText(
                        getString(
                                targetPackage,
                                "packageName"
                        ),
                        getString(
                                targetPackage,
                                "name"
                        )
                )
        );

        consultingContextService.mergeContext(
                sessionId,
                Map.of(
                        "selectedPackage",
                        selectedPackage,
                        "recentPackageIds",
                        List.of(targetPackageId)
                ),
                List.of()
        );

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "message",
                buildPackageExplanation(
                        targetPackage,
                        reply
                )
        );

        result.put(
                "action",
                "CONSULTING_EXPLAIN_PACKAGE"
        );

        result.put(
                "item",
                targetPackage
        );

        result.put(
                "items",
                List.of(targetPackage)
        );

        result.put(
                "consultingDraft",
                consultingContextService.getContextAsMap(
                        sessionId
                )
        );

        return result;
    }

    private Object handleComparePackages(
            String sessionId,
            String reply,
            Map<String, Object> consultingContext,
            Map<String, Object> params
    ) {
        List<Long> comparedPackageIds =
                getLongList(
                        params,
                        "comparedPackageIds"
                );

        List<Map<String, Object>> candidatePackages =
                getMapList(
                        params,
                        "candidatePackages"
                );

        List<Map<String, Object>> comparedPackages =
                candidatePackages.stream()
                        .filter(item -> {
                            Long packageId =
                                    getLong(
                                            item,
                                            "packageId"
                                    );

                            return packageId != null
                                    && comparedPackageIds
                                            .contains(packageId);
                        })
                        .limit(2)
                        .toList();

        if (comparedPackages.size() < 2) {
            return handleAskMore(
                    "Bạn muốn so sánh hai gói nào trong "
                            + "danh sách vừa hiển thị?",
                    consultingContext
            );
        }

        consultingContextService.mergeContext(
                sessionId,
                Map.of(
                        "recentPackageIds",
                        comparedPackageIds
                ),
                List.of()
        );

        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "message",
                buildPackageComparison(
                        comparedPackages.get(0),
                        comparedPackages.get(1),
                        reply
                )
        );

        result.put(
                "action",
                "CONSULTING_COMPARE_PACKAGES"
        );

        result.put(
                "items",
                comparedPackages
        );

        result.put(
                "comparedPackageIds",
                comparedPackageIds
        );

        result.put(
                "comparison",
                Map.of(
                        "left",
                        comparedPackages.get(0),
                        "right",
                        comparedPackages.get(1)
                )
        );

        result.put(
                "consultingDraft",
                consultingContextService.getContextAsMap(
                        sessionId
                )
        );

        return result;
    }

    private Map<String, Object> findPackageById(
            List<Map<String, Object>> packages,
            Long packageId
    ) {
        if (packageId == null
                || packages == null
                || packages.isEmpty()) {
            return null;
        }

        for (Map<String, Object> item : packages) {
            if (packageId.equals(
                    getLong(
                            item,
                            "packageId"
                    )
            )) {
                return item;
            }
        }

        return null;
    }

    private String buildPackageExplanation(
            Map<String, Object> packageItem,
            String aiReply
    ) {
        String packageName =
                safeText(
                        getString(
                                packageItem,
                                "packageName"
                        ),
                        getString(
                                packageItem,
                                "name"
                        )
                );

        String description =
                getString(
                        packageItem,
                        "description"
                );

        BigDecimal price =
                extractPrice(
                        packageItem
                );

        Long durationMinutes =
                getLong(
                        packageItem,
                        "durationMinutes"
                );

        List<String> details =
                new ArrayList<>();

        if (description != null) {
            details.add(description);
        }

        if (price != null) {
            details.add(
                    "Giá tham khảo: "
                            + formatMoney(
                                    price.longValue()
                            )
            );
        }

        if (durationMinutes != null) {
            details.add(
                    "Thời lượng dự kiến: "
                            + durationMinutes
                            + " phút"
            );
        }

        String groundedDetails =
                details.isEmpty()
                        ? "Hiện gói này chưa có thêm mô tả chi tiết."
                        : String.join(". ", details) + ".";

        String prefix =
                aiReply == null || aiReply.isBlank()
                        ? "Thông tin gói "
                                + packageName
                                + ": "
                        : aiReply.trim() + " ";

        return prefix + groundedDetails;
    }

    private String buildPackageComparison(
        Map<String, Object> first,
        Map<String, Object> second,
        String aiReply
) {
    String firstName =
            safeText(
                    getString(first, "packageName"),
                    getString(first, "name")
            );

    String secondName =
            safeText(
                    getString(second, "packageName"),
                    getString(second, "name")
            );

    String firstDescription =
            getString(
                    first,
                    "description"
            );

    String secondDescription =
            getString(
                    second,
                    "description"
            );

    BigDecimal firstPrice =
            extractPrice(first);

    BigDecimal secondPrice =
            extractPrice(second);

    Long firstDuration =
            getLong(
                    first,
                    "durationMinutes"
            );

    Long secondDuration =
            getLong(
                    second,
                    "durationMinutes"
            );

    String firstUnit =
            getString(
                    first,
                    "unit"
            );

    String secondUnit =
            getString(
                    second,
                    "unit"
            );

    StringBuilder message =
            new StringBuilder();

    message.append("Mình so sánh chi tiết hai gói như sau:\n\n");

    /*
     * Gói thứ nhất.
     */
    message.append(firstName).append(":\n");

    if (
            firstDescription != null
            && !firstDescription.isBlank()
    ) {
        message.append("- Nội dung: ")
                .append(firstDescription.trim())
                .append("\n");
    }

    if (firstPrice != null) {
        message.append("- Giá: ")
                .append(
                        formatMoney(
                                firstPrice.longValue()
                        )
                );

        if (
                firstUnit != null
                && !firstUnit.isBlank()
        ) {
            message.append("/")
                    .append(firstUnit.trim());
        }

        message.append("\n");
    }

    if (firstDuration != null) {
        message.append("- Thời lượng: ")
                .append(firstDuration)
                .append(" phút\n");
    }

    message.append("\n");

    /*
     * Gói thứ hai.
     */
    message.append(secondName).append(":\n");

    if (
            secondDescription != null
            && !secondDescription.isBlank()
    ) {
        message.append("- Nội dung: ")
                .append(secondDescription.trim())
                .append("\n");
    }

    if (secondPrice != null) {
        message.append("- Giá: ")
                .append(
                        formatMoney(
                                secondPrice.longValue()
                        )
                );

        if (
                secondUnit != null
                && !secondUnit.isBlank()
        ) {
            message.append("/")
                    .append(secondUnit.trim());
        }

        message.append("\n");
    }

    if (secondDuration != null) {
        message.append("- Thời lượng: ")
                .append(secondDuration)
                .append(" phút\n");
    }

    /*
     * Phần khác nhau.
     */
    List<String> differences =
            new ArrayList<>();

    if (
            firstPrice != null
            && secondPrice != null
    ) {
        int priceCompare =
                firstPrice.compareTo(
                        secondPrice
                );

        long priceDifference =
                firstPrice
                        .subtract(secondPrice)
                        .abs()
                        .longValue();

        if (priceCompare < 0) {
            differences.add(
                    firstName
                            + " rẻ hơn "
                            + secondName
                            + " "
                            + formatMoney(
                                    priceDifference
                            )
            );
        } else if (priceCompare > 0) {
            differences.add(
                    secondName
                            + " rẻ hơn "
                            + firstName
                            + " "
                            + formatMoney(
                                    priceDifference
                            )
            );
        } else {
            differences.add(
                    "Hai gói có cùng mức giá"
            );
        }
    }

    if (
            firstDuration != null
            && secondDuration != null
    ) {
        long durationDifference =
                Math.abs(
                        firstDuration
                                - secondDuration
                );

        if (firstDuration < secondDuration) {
            differences.add(
                    firstName
                            + " ngắn hơn "
                            + secondName
                            + " "
                            + durationDifference
                            + " phút"
            );
        } else if (firstDuration > secondDuration) {
            differences.add(
                    secondName
                            + " ngắn hơn "
                            + firstName
                            + " "
                            + durationDifference
                            + " phút"
            );
        } else {
            differences.add(
                    "Hai gói có cùng thời lượng"
            );
        }
    }

    if (
            firstDescription != null
            && secondDescription != null
            && !firstDescription.trim().equalsIgnoreCase(
                    secondDescription.trim()
            )
    ) {
        differences.add(
                "Nội dung phục vụ của hai gói khác nhau: "
                        + firstName
                        + " tập trung vào "
                        + firstDescription.trim()
                        + ", còn "
                        + secondName
                        + " bao gồm "
                        + secondDescription.trim()
        );
    }

    if (!differences.isEmpty()) {
        message.append("\nĐiểm khác nhau:\n");

        for (String difference : differences) {
            message.append("- ")
                    .append(difference)
                    .append(".\n");
        }
    }

    /*
     * AI reply chỉ dùng như kết luận cuối,
     * không dùng thay dữ liệu thật.
     */
    if (
            aiReply != null
            && !aiReply.isBlank()
    ) {
        message.append("\n")
                .append(aiReply.trim());
    }

    return message.toString().trim();
}

    private List<Long> extractIds(
            List<Map<String, Object>> items,
            String key
    ) {
        if (items == null || items.isEmpty()) {
            return List.of();
        }

        List<Long> result =
                new ArrayList<>();

        for (Map<String, Object> item : items) {
            Long id =
                    getLong(
                            item,
                            key
                    );

            if (id != null && !result.contains(id)) {
                result.add(id);
            }
        }

        return result;
    }

    private String safeText(
            String first,
            String second
    ) {
        if (first != null && !first.isBlank()) {
            return first;
        }

        if (second != null && !second.isBlank()) {
            return second;
        }

        return "gói dịch vụ";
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
            String sessionId,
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
                    "Không lấy được package của serviceId={}",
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

        List<Long> recentPackageIds =
                extractIds(
                        filteredPackages,
                        "packageId"
                );

        consultingContextService.mergeContext(
                sessionId,
                Map.of(
                        "recentPackageIds",
                        recentPackageIds
                ),
                List.of()
        );

        result.put(
                "consultingDraft",
                consultingContextService.getContextAsMap(
                        sessionId
                )
        );

        return result;
    }

    private Object handleShowProviders(
            String sessionId,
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

        Long providerCategoryId =
        selectedService.getParentCategoryId() != null
                ? selectedService.getParentCategoryId()
                : selectedService.getCategoryId();

        if (providerCategoryId == null) {
            return Map.of(
                    "message",
                    "Dịch vụ "
                            + selectedService.getServiceName()
                            + " hiện chưa có nhóm nhà cung cấp phù hợp.",
                    "action",
                    "CONSULTING_SHOW_PROVIDERS",
                    "serviceId",
                    selectedService.getServiceId(),
                    "serviceName",
                    selectedService.getServiceName(),
                    "items",
                    List.of(),
                    "consultingDraft",
                    consultingContext
            );
        }

        log.info(
                "Chuẩn bị tìm provider: serviceId={}, serviceName={}, categoryId={}",
                selectedService.getServiceId(),
                selectedService.getServiceName(),
                providerCategoryId
        );

        List<ProviderPublicSearchDTO> providers;

        try {
            providers =
                    providerClient.getActiveProvidersByCategoryId(
                            providerCategoryId
                    );
        } catch (Exception e) {
            log.error(
                    "Không lấy được provider theo categoryId={}",
                    providerCategoryId,
                    e
            );

            return Map.of(
                    "message",
                    "Hiện tại mình chưa lấy được danh sách "
                            + "nhà cung cấp. Bạn thử lại sau nhé.",
                    "action",
                    "CONSULTING_SHOW_PROVIDERS",
                    "serviceId",
                    selectedService.getServiceId(),
                    "serviceName",
                    selectedService.getServiceName(),
                    "serviceCategoryId",
                    providerCategoryId,
                    "items",
                    List.of(),
                    "consultingDraft",
                    consultingContext
            );
        }

        if (providers == null) {
            providers = List.of();
        }

        log.info(
                "Tìm provider hoàn tất: categoryId={}, providerCount={}",
                providerCategoryId,
                providers.size()
        );

        /*
        * Lấy tất cả package thuộc đúng service khách đang tìm.
        *
        * Method này đã có sẵn trong ServiceClient,
        * không sửa service-service.
        */
        List<Map<String, Object>> servicePackages;

        try {
        servicePackages =
                serviceClient.getPackagesByServiceId(
                        selectedService.getServiceId()
                );

        } catch (Exception exception) {
        log.error(
                "Không lấy được package theo serviceId={}",
                selectedService.getServiceId(),
                exception
        );

        servicePackages = List.of();
        }

        /*
        * Chỉ giữ provider thực sự có package
        * thuộc đúng service đang tư vấn.
        */
        List<Map<String, Object>>
                providerPackageItems =
                        buildProviderPackageItems(
                                providers,
                                servicePackages,
                                selectedService.getServiceId(),
                                selectedService.getServiceName()
                        );

        log.info(
                "Ghép provider-package hoàn tất: "
                        + "serviceId={}, providerCount={}, "
                        + "packageCount={}, resultCount={}",
                selectedService.getServiceId(),
                providers.size(),
                servicePackages.size(),
                providerPackageItems.size()
        );

        Map<String, Object> result =
                new LinkedHashMap<>();

        if (providerPackageItems.isEmpty()) {
            result.put(
                "message",
                "Hiện chưa có nhà cung cấp nào có gói "
                        + selectedService.getServiceName()
                        + " đang hoạt động."
        );
        } else {
            result.put(
                    "message",
                    safeReply(
                            reply,
                            "Mình đã tìm thấy các nhà cung cấp "
                                    + selectedService.getServiceName()
                                    + " phù hợp cho bạn."
                    )
            );
        }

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
                providerCategoryId
        );

        result.put(
                "consultingDraft",
                consultingContext
        );

        result.put(
                "items",
                providerPackageItems
        );

        List<Long> recentProviderIds =
                extractIds(
                        providerPackageItems,
                        "providerId"
                );

        consultingContextService.mergeContext(
                sessionId,
                Map.of(
                        "recentProviderIds",
                        recentProviderIds
                ),
                List.of()
        );

        result.put(
                "consultingDraft",
                consultingContextService.getContextAsMap(
                        sessionId
                )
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
            log.warn(
                    "Không tìm thấy serviceId trong consultingContext={}",
                    consultingContext
            );

            return null;
        }

        try {
            AvailableServiceDTO service =
                    serviceClient.findAvailableServiceById(
                            serviceId
                    );

            if (service != null) {
                log.info(
                        "Xác thực service thành công: serviceId={}, serviceName={}, categoryId={}",
                        service.getServiceId(),
                        service.getServiceName(),
                        service.getCategoryId()
                );
            }

            return service;

        } catch (Exception e) {
            log.error(
                    "Không xác thực được serviceId={}",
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
        if (consultingContext.containsKey(
                "selectedService"
        )) {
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

    private void mergeNonNullValues(
            Map<String, Object> target,
            Map<String, Object> incoming
    ) {
        if (target == null || incoming == null) {
            return;
        }

        incoming.forEach((key, value) -> {
            if (key == null || value == null) {
                return;
            }

            if (value instanceof String text
                    && text.isBlank()) {
                return;
            }

            if (value instanceof Map<?, ?> rawMap) {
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

    private Map<String, Object> convertMap(
            Map<?, ?> rawMap
    ) {
        Map<String, Object> result =
                new LinkedHashMap<>();

        if (rawMap == null) {
            return result;
        }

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


    /**
         * Ghép mỗi provider với các package thuộc đúng service đang tư vấn.
         *
         * Không gọi thêm API mới ở service-service.
         * Tận dụng:
         * - danh sách provider đã lấy theo category;
         * - getPackagesByServiceId() đã có trong ServiceClient.
         */
        private List<Map<String, Object>>
                buildProviderPackageItems(
                List<ProviderPublicSearchDTO> providers,
                List<Map<String, Object>> servicePackages,
                Long serviceId,
                String serviceName
        ) {
        if (providers == null || providers.isEmpty()) {
                return List.of();
        }

        if (servicePackages == null
                || servicePackages.isEmpty()) {
                return List.of();
        }

        Map<Long, List<Map<String, Object>>>
                packagesByProviderProfileId =
                        new LinkedHashMap<>();

        for (Map<String, Object> packageItem
                : servicePackages) {

                if (packageItem == null) {
                continue;
                }

                /*
                * categoryProviderId đang khớp với
                * provider_profiles.profile_id.
                *
                * Ví dụ hiện tại:
                * categoryProviderId = 9
                * HomieByVy.profileId = 9
                */
                Long providerProfileId =
                        getLong(
                                packageItem,
                                "categoryProviderId"
                        );

                /*
                * Fallback để tương thích nếu một số package cũ
                * không có categoryProviderId.
                */
                if (providerProfileId == null) {
                providerProfileId =
                        getLong(
                                packageItem,
                                "providerId"
                        );
                }

                if (providerProfileId == null) {
                log.warn(
                        "Bỏ qua package vì không xác định được provider: "
                                + "packageId={}, providerId={}, categoryProviderId={}",
                        getLong(
                                packageItem,
                                "packageId"
                        ),
                        getLong(
                                packageItem,
                                "providerId"
                        ),
                        getLong(
                                packageItem,
                                "categoryProviderId"
                        )
                );

                continue;
                }

                log.info(
                        "PACKAGE GHÉP PROVIDER: "
                                + "packageId={}, serviceId={}, "
                                + "providerId={}, categoryProviderId={}, "
                                + "providerProfileId dùng ghép={}",
                        getLong(
                                packageItem,
                                "packageId"
                        ),
                        getLong(
                                packageItem,
                                "serviceId"
                        ),
                        getLong(
                                packageItem,
                                "providerId"
                        ),
                        getLong(
                                packageItem,
                                "categoryProviderId"
                        ),
                        providerProfileId
                );

                packagesByProviderProfileId
                        .computeIfAbsent(
                                providerProfileId,
                                ignored ->
                                        new ArrayList<>()
                        )
                        .add(packageItem);
        }

        List<Map<String, Object>> result =
                new ArrayList<>();

        for (ProviderPublicSearchDTO provider
                : providers) {

                if (provider == null
                        || provider.getProfileId() == null) {
                continue;
                }

                List<Map<String, Object>>
                        providerPackages =
                                packagesByProviderProfileId
                                        .getOrDefault(
                                                provider.getProfileId(),
                                                List.of()
                                        );

                log.info(
                        "KẾT QUẢ GHÉP: profileId={}, shopName={}, packageCount={}",
                        provider.getProfileId(),
                        provider.getShopName(),
                        providerPackages.size()
                );

                if (providerPackages.isEmpty()) {
                continue;
                }

                Map<String, Object> item =
                        providerToMap(provider);

                item.put(
                        "serviceId",
                        serviceId
                );

                item.put(
                        "serviceName",
                        serviceName
                );

                item.put(
                        "packages",
                        providerPackages
                );

                result.add(item);
        }

        return result;
        }
        /**
         * Chuyển ProviderPublicSearchDTO thành Map
         * để có thể thêm field packages.
         */
        private Map<String, Object> providerToMap(
                ProviderPublicSearchDTO provider
        ) {
        Map<String, Object> result =
                new LinkedHashMap<>();

        result.put(
                "profileId",
                provider.getProfileId()
        );

        result.put(
                "providerId",
                provider.getProfileId()
        );

        result.put(
                "userId",
                provider.getUserId()
        );

        result.put(
                "serviceCategoryId",
                provider.getServiceCategoryId()
        );

        result.put(
                "shopName",
                provider.getShopName()
        );

        result.put(
                "description",
                provider.getDescription()
        );

        result.put(
                "avatarUrl",
                provider.getAvatarUrl()
        );

        result.put(
                "coverUrl",
                provider.getCoverUrl()
        );

        result.put(
                "phone",
                provider.getPhone()
        );

        result.put(
                "isOpen",
                provider.getIsOpen()
        );

        result.put(
                "ratingAvg",
                provider.getRatingAvg()
        );

        result.put(
                "ratingCount",
                provider.getRatingCount()
        );

        return result;
        }
}