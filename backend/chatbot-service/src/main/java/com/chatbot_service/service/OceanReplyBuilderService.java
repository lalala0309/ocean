package com.chatbot_service.service;

import java.util.Collection;
import java.util.Map;

import org.springframework.stereotype.Service;

@Service
public class OceanReplyBuilderService {

    public String buildReply(
            String intent,
            Object data
    ) {
        /*
         * Ưu tiên nội dung do tool/service trả về.
         *
         * Ví dụ:
         * {
         *   "message": "Bạn cần đăng nhập..."
         * }
         *
         * hoặc RAG:
         * {
         *   "answer": "Theo chính sách Ocean..."
         * }
         */
        if (data instanceof Map<?, ?> map) {
            String message =
                    getNonBlankText(
                            map.get("message")
                    );

            if (message != null) {
                return message;
            }

            String answer =
                    getNonBlankText(
                            map.get("answer")
                    );

            if (answer != null) {
                return answer;
            }
        }

        String safeIntent =
                intent == null || intent.isBlank()
                        ? "UNKNOWN"
                        : intent.trim();

        return switch (safeIntent) {

            case "GENERAL_CHAT" ->
                    "Mình đây ạ. Bạn muốn tìm dịch vụ, "
                            + "tìm nhà cung cấp hay xem lịch đặt?";

            case "AI_UNAVAILABLE" ->
                    "Hệ thống AI đang phản hồi chậm. "
                            + "Bạn vui lòng thử lại sau ít giây nhé.";

            case "SEARCH_SERVICES" -> {
                if (data instanceof Collection<?> items) {
                    if (items.isEmpty()) {
                        yield "Xin lỗi, hiện tại mình chưa tìm thấy "
                                + "dịch vụ phù hợp với yêu cầu của bạn.";
                    }

                    yield "Mình đã tìm thấy "
                            + items.size()
                            + " dịch vụ phù hợp cho bạn.";
                }

                yield "Mình đã tìm thấy một số dịch vụ "
                        + "phù hợp cho bạn.";
            }

            case "SEARCH_PROVIDERS" -> {
                if (data instanceof Collection<?> items) {
                    if (items.isEmpty()) {
                        yield "Xin lỗi, hiện tại mình chưa tìm thấy "
                                + "nhà cung cấp phù hợp.";
                    }

                    yield "Mình đã tìm thấy "
                            + items.size()
                            + " nhà cung cấp phù hợp.";
                }

                yield "Mình đã tìm thấy một số nhà cung cấp "
                        + "phù hợp.";
            }

            case "SERVICE_CONSULTING" ->
                    "Mình sẽ tư vấn dịch vụ phù hợp cho bạn.";

            case "HOW_TO_BOOK" ->
                    "Đây là hướng dẫn đặt lịch dịch vụ trên Ocean.";

            case "GET_POLICY" ->
                    "Đây là thông tin chính sách liên quan.";

            case "GET_MY_BOOKINGS" ->
                    "Đây là danh sách lịch đặt của bạn.";

            case "GET_BOOKING_STATUS" ->
                    "Đây là trạng thái hiện tại của lịch đặt.";

            case "GET_BOOKING_DETAIL" ->
                    "Đây là chi tiết lịch đặt của bạn.";

            case "TRACK_BOOKING_MAP" ->
                    "Mình sẽ mở bản đồ theo dõi đơn cho bạn.";

            case "CANCEL_BOOKING" ->
                    "Mình đã xử lý yêu cầu hủy lịch đặt của bạn.";

            case "GET_FAVORITES" ->
                    "Đây là danh sách dịch vụ yêu thích của bạn.";

            case "NAVIGATE_PROVIDER_REGISTER" ->
                    "Bạn có thể đăng ký kinh doanh trên Ocean.";

            case "UNKNOWN" ->
                    "Mình chưa hiểu rõ yêu cầu của bạn. "
                            + "Bạn có thể nói rõ hơn không ạ?";

            default ->
                    "Mình đã xử lý yêu cầu của bạn.";
        };
    }

    /**
     * Chuyển dữ liệu thành chuỗi nhưng không chấp nhận
     * giá trị null hoặc chuỗi rỗng.
     */
    private String getNonBlankText(
            Object value
    ) {
        if (value == null) {
            return null;
        }

        String text =
                value.toString().trim();

        return text.isBlank()
                ? null
                : text;
    }
}