package com.chatbot_service.service;

import com.chatbot_service.client.BookingClient;
import com.chatbot_service.client.FavoriteClient;
import com.chatbot_service.client.ProviderClient;
import com.chatbot_service.client.SearchClient;
import com.chatbot_service.client.ServiceClient;
import com.chatbot_service.dto.RagAnswerResponseDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class OceanToolRouterService {

    private final ServiceClient serviceClient;
    private final ProviderClient providerClient;
    private final BookingClient bookingClient;
    private final FavoriteClient favoriteClient;
    private final AiClientService aiClientService;
    private final SearchClient searchClient;

    public Object execute(
            String intent,
            Map<String, Object> params,
            String originalMessage,
            Long userId,
            boolean isAuthenticated
    ) {
        String safeIntent = intent == null || intent.isBlank() ? "UNKNOWN" : intent;

        return switch (safeIntent) {

            case "GENERAL_CHAT" -> Map.of(
                    "message", "Mình đây ạ. Bạn muốn tìm dịch vụ, tìm nhà cung cấp hay xem lịch đặt của mình?",
                    "intent", "GENERAL_CHAT"
            );

            case "UNKNOWN" -> Map.of(
                    "message", "Mình chưa hiểu rõ yêu cầu của bạn. Bạn có thể nói rõ hơn không ạ?",
                    "intent", "UNKNOWN"
            );

            case "SEARCH_SERVICES" ->
                    serviceClient.searchServices(getString(params, "keyword"));

            case "SEARCH_PROVIDERS" -> {
                Double latitude = getDouble(params, "latitude");
                Double longitude = getDouble(params, "longitude");
                Double radiusKm = getDouble(params, "radiusKm");

                String keyword = getString(params, "keyword");

                Long serviceCategoryId = getLong(params, "serviceCategoryId");
                Long minPrice = getLong(params, "minPrice");
                Long maxPrice = getLong(params, "maxPrice");
                if (serviceCategoryId == null && keyword != null && !keyword.isBlank()) {
                    serviceCategoryId = resolveServiceCategoryId(keyword);
                }

                System.out.println("KEYWORD = " + keyword);
                System.out.println("RESOLVED CATEGORY ID = " + serviceCategoryId);

                if (latitude != null && longitude != null) {
                    if (keyword != null && !keyword.isBlank() && serviceCategoryId == null) {
                        System.out.println("Không xác định được category cho keyword = " + keyword);
                        yield List.of();
                    }

                    Map<String, Object> body = new HashMap<>();
                    body.put("latitude", latitude);
                    body.put("longitude", longitude);
                    body.put("radiusKm", radiusKm == null ? 5.0 : radiusKm);
                    body.put("serviceCategoryId", serviceCategoryId);
                    body.put("minPrice", minPrice);
                    body.put("maxPrice", maxPrice);

                    System.out.println("MAP SEARCH BODY = " + body);

                    yield searchClient.searchMapProviders(body);
                }

                yield searchProvidersByServiceKeyword(params);
            }

            case "HOW_TO_BOOK", "GET_POLICY" ->
                    handleRagPolicyOrGuide(params, originalMessage);

            case "GET_MY_BOOKINGS" -> {
                if (!isAuthenticated || userId == null) {
                    yield Map.of(
                            "message", "Bạn cần đăng nhập để xem lịch đặt của mình.",
                            "action", "LOGIN_REQUIRED"
                    );
                }

                yield bookingClient.getMyBookings(userId);
            }

            case "GET_BOOKING_STATUS" -> {
                if (!isAuthenticated || userId == null) {
                    yield Map.of(
                            "message", "Bạn cần đăng nhập để kiểm tra trạng thái đơn.",
                            "action", "LOGIN_REQUIRED"
                    );
                }

                Long bookingId = getLong(params, "bookingId");

                if (bookingId == null) {
                    yield Map.of(
                            "message", "Bạn vui lòng cho mình biết mã đơn cần kiểm tra nhé.",
                            "needClarification", true
                    );
                }

                yield bookingClient.getBookingStatus(userId, bookingId);
            }

            case "GET_BOOKING_DETAIL" -> {
                if (!isAuthenticated || userId == null) {
                    yield Map.of(
                            "message", "Bạn cần đăng nhập để xem chi tiết lịch đặt.",
                            "action", "LOGIN_REQUIRED"
                    );
                }

                Long bookingId = getLong(params, "bookingId");

                if (bookingId == null) {
                    yield Map.of(
                            "message", "Bạn vui lòng cho mình biết mã đơn cần xem chi tiết nhé.",
                            "needClarification", true
                    );
                }

                yield bookingClient.getBookingDetail(userId, bookingId);
            }

            case "TRACK_BOOKING_MAP" -> {
                if (!isAuthenticated || userId == null) {
                    yield Map.of(
                            "message", "Bạn cần đăng nhập để theo dõi vị trí nhân viên.",
                            "action", "LOGIN_REQUIRED"
                    );
                }

                Long bookingId = getLong(params, "bookingId");

                if (bookingId == null) {
                    yield Map.of(
                            "message", "Bạn vui lòng cho mình biết mã đơn cần theo dõi nhé.",
                            "needClarification", true
                    );
                }

                yield Map.of(
                        "message", "Mình đã sẵn sàng mở bản đồ theo dõi đơn #" + bookingId + ".",
                        "bookingId", bookingId,
                        "action", "OPEN_TRACKING_MAP"
                );
            }

            case "CANCEL_BOOKING" -> {
                if (!isAuthenticated || userId == null) {
                    yield Map.of(
                            "message", "Bạn cần đăng nhập để hủy lịch đặt.",
                            "action", "LOGIN_REQUIRED"
                    );
                }

                Long bookingId = getLong(params, "bookingId");

                if (bookingId == null) {
                    yield Map.of(
                            "message", "Bạn vui lòng cho mình biết mã đơn cần hủy nhé.",
                            "needClarification", true
                    );
                }

                yield Map.of(
                        "message", "Hiện tại chatbot chưa hỗ trợ hủy lịch tự động. Bạn có thể vào mục lịch đặt để hủy đơn #" + bookingId + ".",
                        "bookingId", bookingId,
                        "action", "CANCEL_NOT_AVAILABLE"
                );
            }

            case "GET_FAVORITES" -> {
                if (!isAuthenticated || userId == null) {
                    yield Map.of(
                            "message", "Bạn cần đăng nhập để xem danh sách yêu thích.",
                            "action", "LOGIN_REQUIRED"
                    );
                }

                yield favoriteClient.getFavorites(userId);
            }

            default -> Map.of(
                    "message", "Mình có thể giúp bạn tìm dịch vụ, tìm nhà cung cấp, hướng dẫn đặt lịch hoặc xem chính sách Ocean.",
                    "intent", "UNKNOWN"
            );
        };
    }

    private Long resolveServiceCategoryId(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return null;
        }

        Object packagesResult = serviceClient.searchPublicPackages(keyword);
        Long categoryId = extractProviderCategoryIdFromPackages(packagesResult);

        if (categoryId != null) {
            return categoryId;
        }

        Object categoriesResult = serviceClient.getActiveCategories();

        if (!(categoriesResult instanceof List<?> list)) {
            return null;
        }

        String normalizedKeyword = normalizeText(keyword);

        for (Object item : list) {
            if (!(item instanceof Map<?, ?> map)) continue;

            String name = getMapString(map, "name");
            String categoryName = getMapString(map, "categoryName");

            if (
                    normalizeText(name).contains(normalizedKeyword)
                    || normalizedKeyword.contains(normalizeText(name))
                    || normalizeText(categoryName).contains(normalizedKeyword)
                    || normalizedKeyword.contains(normalizeText(categoryName))
            ) {
                Object id = map.get("categoryId");
                if (id == null) id = map.get("id");

                if (id != null) {
                    return toLong(id);
                }
            }
        }

        return null;
    }

    private String normalizeText(String value) {
        if (value == null) return "";

        String text = java.text.Normalizer.normalize(value, java.text.Normalizer.Form.NFD);
        text = text.replaceAll("\\p{M}", "");
        text = text.replace("đ", "d").replace("Đ", "D");

        return text.toLowerCase().trim();
    }

    private Double getDouble(Map<String, Object> params, String key) {
        if (params == null) return null;

        Object value = params.get(key);
        if (value == null) return null;

        if (value instanceof Number number) {
            return number.doubleValue();
        }

        return Double.parseDouble(value.toString());
    }

    private Object handleRagPolicyOrGuide(
            Map<String, Object> params,
            String originalMessage
    ) {
        String question = originalMessage;

        if (params != null && params.get("question") != null) {
            question = params.get("question").toString();
        }

        RagAnswerResponseDTO rag = aiClientService.answerFromRag(question);

        return Map.of(
                "answer", rag.getAnswer(),
                "sources", rag.getSources() == null ? List.of() : rag.getSources()
        );
    }

    private Object searchProvidersByServiceKeyword(Map<String, Object> params) {
        String keyword = getString(params, "keyword");

        Long serviceCategoryId = getLong(params, "serviceCategoryId");

        if (serviceCategoryId != null) {
            return providerClient.getActiveProvidersByCategoryId(serviceCategoryId);
        }

        Object packagesResult = serviceClient.searchPublicPackages(keyword);

        Long providerCategoryId = extractProviderCategoryIdFromPackages(packagesResult);

        if (providerCategoryId != null) {
            return providerClient.getActiveProvidersByCategoryId(providerCategoryId);
        }

        Object activeProviders = providerClient.getActiveProviders();

        return filterProvidersByKeyword(activeProviders, keyword);
    }

    private Object filterProvidersByKeyword(Object providersResult, String keyword) {
        if (!(providersResult instanceof List<?> list)) {
            return List.of();
        }

        if (keyword == null || keyword.isBlank()) {
            return list;
        }

        String normalizedKeyword = keyword.toLowerCase().trim();

        return list.stream()
                .filter(item -> {
                    if (!(item instanceof Map<?, ?> map)) return false;

                    String shopName = getMapString(map, "shopName");
                    String description = getMapString(map, "description");
                    String phone = getMapString(map, "phone");

                    return containsIgnoreCase(shopName, normalizedKeyword)
                            || containsIgnoreCase(description, normalizedKeyword)
                            || containsIgnoreCase(phone, normalizedKeyword);
                })
                .toList();
    }

    private String getMapString(Map<?, ?> map, String key) {
        Object value = map.get(key);
        return value == null ? "" : value.toString();
    }

    private boolean containsIgnoreCase(String text, String keyword) {
        if (text == null || keyword == null) return false;
        return text.toLowerCase().contains(keyword.toLowerCase());
    }

    private Long extractProviderCategoryIdFromPackages(Object packagesResult) {
        if (!(packagesResult instanceof List<?> list) || list.isEmpty()) {
            return null;
        }

        Object first = list.get(0);

        if (!(first instanceof Map<?, ?> map)) {
            return null;
        }

        Object parentCategoryId = map.get("parentCategoryId");
        if (parentCategoryId != null) {
            return toLong(parentCategoryId);
        }

        Object categoryId = map.get("categoryId");
        if (categoryId != null) {
            return toLong(categoryId);
        }

        return null;
    }

    private Long toLong(Object value) {
        if (value == null) return null;

        if (value instanceof Number number) {
            return number.longValue();
        }

        return Long.parseLong(value.toString());
    }

    private String getString(Map<String, Object> params, String key) {
        if (params == null) return null;

        Object value = params.get(key);
        return value == null ? null : value.toString();
    }

    private Long getLong(Map<String, Object> params, String key) {
        if (params == null) return null;

        Object value = params.get(key);
        if (value == null) return null;

        return toLong(value);
    }
}