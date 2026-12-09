package com.service_service.client;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import com.service_service.dto.ProviderInfoDTO;
import com.service_service.dto.admin.service.AdminServiceDetailResponseDTO.ProviderInfo;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    /*
     * Đếm số Provider theo loại hình dịch vụ.
     */
    @GetMapping("/api/providers/profile/count-by-service-category/{categoryId}")
    Long countProvidersByServiceCategory(
            @PathVariable("categoryId") Long categoryId);

    /*
     * Đếm số Provider cho nhiều loại hình dịch vụ trong một lần gọi.
     * Trả về Map<categoryId, số Provider đang ACTIVE>.
     */
    @PostMapping("/api/providers/profile/count-by-service-categories")
    Map<Long, Long> countProvidersByServiceCategories(
            @RequestBody List<Long> categoryIds);

    /*
     * Lấy thông tin Provider theo profileId.
     *
     * Dùng để hiển thị tên cửa hàng và avatar
     * trong danh sách dịch vụ Admin.
     */
    @GetMapping("/api/providers/profile/public/{profileId}")
    ProviderInfoDTO getProviderProfile(
            @PathVariable("profileId") Long profileId);

    /*
     * Lấy danh sách providerId theo khu vực.
     *
     * Nếu provinceCode hoặc communeCode không có giá trị
     * thì Provider Service sẽ bỏ qua điều kiện tương ứng.
     */
    @GetMapping("/api/providers/internal/areas/provider-ids")
    List<Long> getProviderIdsByLocation(
            @RequestParam(value = "provinceCode", required = false) String provinceCode,

            @RequestParam(value = "communeCode", required = false) String communeCode);

    @GetMapping("/api/providers/internal/admin/{profileId}")
    ProviderInfo getAdminProviderDetail(
            @PathVariable("profileId") Long profileId);

        @GetMapping("/api/providers/service-areas/search")
        List<Long> getProviderIdsByServiceArea(
                @RequestParam("provinceCode") String provinceCode,
                @RequestParam(value = "communeCode", required = false)
                String communeCode
        );

}
