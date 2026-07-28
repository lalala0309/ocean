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
public class ConsultingContextDTO {

    /**
     * Nhu cầu tổng quát của khách.
     */
    private String need;

    /**
     * Vấn đề khách đang gặp.
     */
    private String problem;

    /**
     * Loại không gian: nhà ở, văn phòng, cửa hàng...
     */
    private String spaceType;

    /**
     * Diện tích hoặc mô tả phạm vi.
     */
    private String area;

    /**
     * Số lượng chính xác dạng số.
     *
     * Ví dụ:
     * "8 người" -> 8
     * "3 con mèo" -> 3
     *
     * Không lưu chuỗi như "dưới 10 người" tại đây.
     */
    private Integer quantity;

    /**
     * Mô tả số lượng tự nhiên khi không thể biểu diễn
     * chính xác bằng một Integer.
     *
     * Ví dụ:
     * "dưới 10 người"
     * "khoảng 5 đến 10 người"
     */
    private String quantityDescription;

    /**
     * Đối tượng cần phục vụ.
     */
    private String targetObject;

    private ConsultingBudgetDTO budget;

    /**
     * TODAY, URGENT, THIS_WEEK hoặc nội dung tự nhiên.
     */
    private String urgency;

    private String preferredTime;

    private ConsultingLocationDTO location;

    private SelectedServiceDTO selectedService;

    private SelectedPackageDTO selectedPackage;

    private SelectedProviderDTO selectedProvider;

    private ConsultingPreferencesDTO packagePreferences;

    private ConsultingPreferencesDTO providerPreferences;

    /**
     * PACKAGES hoặc PROVIDERS.
     */
    private String lastRequestedView;

    /**
     * Các package được hiển thị hoặc đề xuất gần nhất.
     */
    @Builder.Default
    private List<Long> recentPackageIds =
            new ArrayList<>();

    /**
     * Các provider được hiển thị gần nhất.
     */
    @Builder.Default
    private List<Long> recentProviderIds =
            new ArrayList<>();
}