package com.provider_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.provider_service.entity.ProviderRegistrationRequest;

public interface ProviderRegistrationRequestRepository
        extends JpaRepository<ProviderRegistrationRequest, Long> {

    boolean existsByShopName(String shopName);

    List<ProviderRegistrationRequest> findByStatus(String status);

    boolean existsByShopNameAndStatusIn(
            String shopName,
            List<String> statuses
    );
}