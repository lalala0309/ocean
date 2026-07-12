// StatisticEventRepository.java
package com.service_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.StatisticEvent;
import com.service_service.enums.StatisticEventType;

public interface StatisticEventRepository
        extends JpaRepository<StatisticEvent, Long> {

    boolean existsByEventTypeAndReferenceId(
            StatisticEventType eventType,
            Long referenceId);
}
