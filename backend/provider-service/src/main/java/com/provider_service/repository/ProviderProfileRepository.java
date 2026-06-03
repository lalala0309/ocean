package com.provider_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.provider_service.entity.ProviderProfile;

public interface ProviderProfileRepository
        extends JpaRepository<ProviderProfile, Long> {

    boolean existsByShopName(String shopName);

    boolean existsByShopNameAndStatusIn(
            String shopName,
            List<String> statuses
    );
}