package com.recommendation_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.recommendation_service.entity.ServiceView;

public interface ServiceViewRepository
        extends JpaRepository<ServiceView, Long> {

    /*
     * =====================================================
     * CHECK RECENT SERVICE VIEW
     * =====================================================
     */

    boolean existsByUserIdAndServiceIdAndViewedAtAfter(
            Long userId,
            Long serviceId,
            LocalDateTime viewedAt
    );

    /*
     * =====================================================
     * FIND SERVICE VIEWS
     * =====================================================
     */

    List<ServiceView> findByUserId(
            Long userId
    );

    /*
     * =====================================================
     * SCALAR PROJECTION
     * =====================================================
     *
     * Chỉ truy xuất serviceId phục vụ đề xuất.
     *
     * Không tải toàn bộ Entity.
     * Không loại bỏ các lượt xem trùng serviceId.
     * Giữ nguyên số lượng tương tác của người dùng.
     */

    @Query("""
            SELECT sv.serviceId
            FROM ServiceView sv
            WHERE sv.userId = :userId
            """)
    List<Long> findServiceIdsByUserId(
            @Param("userId") Long userId
    );
}