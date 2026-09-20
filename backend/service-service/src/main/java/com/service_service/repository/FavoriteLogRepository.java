package com.service_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.FavoriteLog;

public interface FavoriteLogRepository
        extends JpaRepository<FavoriteLog, Long> {
}