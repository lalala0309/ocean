package com.chatbot_service.service;

import java.util.Collection;
import java.util.Map;

import org.springframework.stereotype.Service;

@Service
public class OceanReplyBuilderService {

    public String buildReply(String intent, Object data) {

        if (data instanceof Map<?, ?> map) {
            Object message = map.get("message");

            if (message != null) {
                return message.toString();
            }

            Object answer = map.get("answer");

            if (answer != null) {
                return answer.toString();
            }
        }

        return switch (intent) {

            case "SEARCH_SERVICES" -> {
                if (data instanceof Collection<?> list) {
                    if (list.isEmpty()) {
                        yield "Xin lỗi, hiện tại mình chưa tìm thấy dịch vụ phù hợp với yêu cầu của bạn.";
                    }

                    yield "Mình đã tìm thấy " + list.size()
                            + " dịch vụ phù hợp cho bạn.";
                }

                yield "Mình đã tìm thấy một số dịch vụ phù hợp cho bạn.";
            }

            case "SEARCH_PROVIDERS" -> {
                if (data instanceof Collection<?> list) {
                    if (list.isEmpty()) {
                        yield "Xin lỗi, hiện tại mình chưa tìm thấy nhà cung cấp phù hợp.";
                    }

                    yield "Mình đã tìm thấy " + list.size()
                            + " nhà cung cấp phù hợp.";
                }

                yield "Mình đã tìm thấy một số nhà cung cấp phù hợp.";
            }

            case "SERVICE_CONSULTING" -> {
                if (data instanceof Map<?, ?> map) {
                    Object message = map.get("message");
                    if (message != null) {
                        yield message.toString();
                    }
                }

                yield "Mình sẽ tư vấn dịch vụ phù hợp cho bạn.";
            }

            case "HOW_TO_BOOK" ->
                    "Đây là hướng dẫn đặt lịch dịch vụ trên Ocean.";

            case "GET_POLICY" ->
                    "Đây là thông tin chính sách liên quan.";

            case "GET_MY_BOOKINGS" ->
                    "Đây là danh sách lịch đặt của bạn.";

            case "GET_BOOKING_STATUS" ->
                    "Đây là trạng thái hiện tại của lịch đặt.";

            case "CANCEL_BOOKING" ->
                    "Mình đã gửi yêu cầu hủy lịch đặt cho bạn.";

            case "GET_FAVORITES" ->
                    "Đây là danh sách yêu thích của bạn.";
            
            case "GET_BOOKING_DETAIL" -> {
                yield "Đây là chi tiết lịch đặt của bạn.";
            }
            case "TRACK_BOOKING_MAP" -> "Mình sẽ mở bản đồ theo dõi đơn cho bạn.";
            default ->
                    "Mình đã xử lý yêu cầu của bạn.";
        };
    }
}