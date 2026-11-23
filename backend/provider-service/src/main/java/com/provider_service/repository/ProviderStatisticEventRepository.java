package com.provider_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.provider_service.entity.ProviderStatisticEvent;
import com.provider_service.enums.ProviderStatisticEventType;

public interface ProviderStatisticEventRepository
        extends JpaRepository<ProviderStatisticEvent, Long> {

    boolean existsByEventTypeAndReferenceId(
            ProviderStatisticEventType eventType,
            Long referenceId);
}