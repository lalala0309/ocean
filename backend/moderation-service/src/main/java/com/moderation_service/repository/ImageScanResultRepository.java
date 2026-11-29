package com.moderation_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.moderation_service.entity.ImageScanResult;

public interface ImageScanResultRepository
        extends JpaRepository<ImageScanResult, Long> {

    // ========================================================
    // LEGACY METHODS
    // Giữ tương thích với Service hiện tại.
    // ========================================================

    List<ImageScanResult> findByIsSafe(Boolean isSafe);

    Optional<ImageScanResult> findTopByLogLogIdOrderByCreatedAtDesc(
            Long logId);

    // ========================================================
    // DB03 - QUERY OPTIMIZATION
    // Chỉ lấy kết quả kiểm duyệt mới nhất.
    // ========================================================

    Optional<ImageScanResult> findTopByLogLogIdOrderByCreatedAtDescResultIdDesc(
            Long logId);

    // ========================================================
    // DB07 / DB18 - PAGINATION
    // Không tải toàn bộ kết quả kiểm duyệt vào RAM.
    // ========================================================

    Slice<ImageScanResult> findByIsSafeOrderByCreatedAtDescResultIdDesc(
            Boolean isSafe,
            Pageable pageable);

    Slice<ImageScanResult> findByLogLogIdOrderByCreatedAtDescResultIdDesc(
            Long logId,
            Pageable pageable);

    // ========================================================
    // DB05 / DB09 - BATCH QUERY / N+1 OPTIMIZATION
    // Chỉ sử dụng khi cần đọc kết quả của nhiều log.
    // Service phải giới hạn số lượng ID trong mỗi batch.
    // ========================================================

    List<ImageScanResult> findByLogLogIdIn(
            Collection<Long> logIds);

    // Tải ModerationLog cùng kết quả khi thực sự cần.
    // Quan hệ ManyToOne nên không gây nhân bản collection.
    @EntityGraph(attributePaths = "log")
    List<ImageScanResult> findByLogLogIdInOrderByResultIdAsc(
            Collection<Long> logIds);

    // ========================================================
    // DB18 - EXISTS OPTIMIZATION
    // ========================================================

    boolean existsByLogLogId(Long logId);

    boolean existsByLogLogIdAndIsSafe(
            Long logId,
            Boolean isSafe);
}
