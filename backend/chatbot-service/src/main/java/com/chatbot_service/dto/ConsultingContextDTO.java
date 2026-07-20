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
     * Ví dụ: tổ chức tiệc nhỏ tại nhà.
     */
    private String need;

    /**
     * Vấn đề khách đang gặp.
     * Ví dụ: máy lạnh có mùi.
     */
    private String problem;

    /**
     * Loại không gian.
     * Ví dụ: nhà ở, văn phòng, cửa hàng.
     */
    private String spaceType;

    /**
     * Diện tích hoặc mô tả phạm vi.
     */
    private String area;

    /**
     * Số người, số vật nuôi, số phòng...
     *
     * Giai đoạn đầu dùng Integer cho trường hợp phổ biến.
     * Các mô tả phức tạp vẫn có thể lưu thêm trong targetObject.
     */
    private Integer quantity;

    /**
     * Đối tượng cần phục vụ.
     * Ví dụ: chó, mèo, máy lạnh, khách dự tiệc.
     */
    private String targetObject;

    private ConsultingBudgetDTO budget;

    /**
     * Ví dụ:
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
     * Các package được hiển thị gần nhất.
     * Phase compare package sẽ sử dụng.
     */
    @Builder.Default
    private List<Long> lastPackageIds = new ArrayList<>();

    /**
     * Các provider được hiển thị gần nhất.
     * Phase compare provider sẽ sử dụng.
     */
    @Builder.Default
    private List<Long> lastProviderIds = new ArrayList<>();
}