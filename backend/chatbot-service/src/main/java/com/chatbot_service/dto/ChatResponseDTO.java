package com.chatbot_service.dto;

import java.util.ArrayList;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponseDTO {

    private String sessionId;

    private String intent;

    /**
     * Nội dung chính hiển thị cho khách.
     */
    private String message;

    /**
     * React dựa vào action để chọn component render.
     */
    private String action;

    /**
     * Context tư vấn hiện tại sau khi đã merge.
     */
    private ConsultingContextDTO consultingContext;

    /**
     * Danh sách service/package/provider/booking.
     */
    @Builder.Default
    private List<?> items = new ArrayList<>();

    /**
     * Dữ liệu so sánh package hoặc provider.
     */
    private Object comparison;

    /**
     * Các câu gợi ý tiếp theo.
     */
    @Builder.Default
    private List<String> suggestions = new ArrayList<>();

    /*
     * Các field tương thích code/frontend cũ.
     * Giữ trong thời gian chuyển đổi để frontend hiện tại không bị hỏng.
     */

    private String reply;

    private Object data;

    private String type;

    private String step;
}