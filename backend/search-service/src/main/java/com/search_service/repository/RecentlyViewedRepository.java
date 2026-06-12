package com.search_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.search_service.entity.RecentlyViewed;

@Repository
public interface RecentlyViewedRepository extends JpaRepository<RecentlyViewed, Long> {
    List<RecentlyViewed> findByUserId(Long userId);

    List<RecentlyViewed> findByUserIdOrderByLastViewedAtDesc(Long userId);

    List<RecentlyViewed> findByEntityType(String entityType);

    List<RecentlyViewed> findByUserIdAndEntityType(Long userId, String entityType);

    Optional<RecentlyViewed> findByUserIdAndEntityTypeAndEntityId(
            Long userId, String entityType, Long entityId);

    @Modifying
    @Transactional
    @Query("""
                UPDATE RecentlyViewed r
                SET r.viewCount = r.viewCount + 1,
                    r.lastViewedAt = CURRENT_TIMESTAMP
                WHERE r.viewId = :id
            """)
    void incrementViewCount(@Param("id") Long id);
}
