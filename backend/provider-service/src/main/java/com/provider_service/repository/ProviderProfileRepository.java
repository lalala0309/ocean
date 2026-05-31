package com.provider_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.provider_service.entity.ProviderProfile;
import org.springframework.stereotype.Repository;

@Repository
public interface ProviderProfileRepository
        extends JpaRepository<ProviderProfile, Long> {
}