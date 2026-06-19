package com.favorite_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.favorite_service.entity.FavoriteLog;

public interface FavoriteLogRepository
        extends JpaRepository<FavoriteLog, Long> {
}