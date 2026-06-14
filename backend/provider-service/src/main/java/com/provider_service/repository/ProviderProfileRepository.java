package com.provider_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.provider_service.entity.ProviderProfile;

public interface ProviderProfileRepository
        extends JpaRepository<ProviderProfile, Long> {

    boolean existsByShopName(String shopName);

    boolean existsByShopNameAndStatusIn(
            String shopName,
            List<String> statuses);

    Optional<ProviderProfile> findByUserId(Long userId);

    List<ProviderProfile> findByServiceCategoryIdAndStatus(
            Long serviceCategoryId,
            String status);

    long countByServiceCategoryIdAndStatus(
            Long serviceCategoryId,
            String status);

    List<ProviderProfile> findByUserIdIn(List<Long> userIds);

    List<ProviderProfile> findByProfileIdIn(List<Long> profileIds);

    List<ProviderProfile> findByStatus(String status);

    List<ProviderProfile> findByStatusAndServiceCategoryId(String status, Long serviceCategoryId);
}
