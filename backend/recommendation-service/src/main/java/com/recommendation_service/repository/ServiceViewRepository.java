package com.recommendation_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.recommendation_service.entity.ServiceView;

public interface ServiceViewRepository
        extends JpaRepository<ServiceView, Long> {

    boolean existsByUserIdAndServiceIdAndViewedAtAfter(
            Long userId,
            Long serviceId,
            LocalDateTime viewedAt
    );

    List<ServiceView> findByUserId(
            Long userId
    );
}