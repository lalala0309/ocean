package com.provider_service.repository;

import com.provider_service.entity.ProviderAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ProviderAddressRepository
        extends JpaRepository<ProviderAddress, Long> {
}