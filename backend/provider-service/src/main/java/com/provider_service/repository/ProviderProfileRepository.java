package com.provider_service.repository;

import com.service_service.entity.ServiceCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import com.provider_service.entity.ProviderProfile;

@Repository
public interface ProviderProfileRepository
                extends JpaRepository<ProviderProfile, Long> {
}