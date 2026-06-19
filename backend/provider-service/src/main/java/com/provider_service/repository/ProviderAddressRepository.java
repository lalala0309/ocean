package com.provider_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.provider_service.entity.ProviderAddress;

@Repository
public interface ProviderAddressRepository
        extends JpaRepository<ProviderAddress, Long> {
    Optional<ProviderAddress> findByProvider_ProfileIdAndIsPrimaryTrue(Long profileId);
}
