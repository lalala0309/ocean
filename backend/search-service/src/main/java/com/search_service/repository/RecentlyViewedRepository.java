package com.search_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.search_service.entity.RecentlyViewed;

@Repository
public interface RecentlyViewedRepository extends JpaRepository<RecentlyViewed, Long> {
    List<RecentlyViewed> findByUserId(Long userId);
    List<RecentlyViewed> findByUserIdOrderByLastViewedAtDesc(Long userId);
    List<RecentlyViewed> findByEntityType(String entityType);
    List<RecentlyViewed> findByUserIdAndEntityType(Long userId, String entityType);
}
