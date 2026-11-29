package com.moderation_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.moderation_service.entity.TextScanResult;

public interface TextScanResultRepository
        extends JpaRepository<TextScanResult, Long> {

    // ========================================================
    // LEGACY METHODS
    // Giữ tương thích với Service hiện tại.
    // ========================================================

    List<TextScanResult> findByIsSafe(Boolean isSafe);

    Optional<TextScanResult> findTopByLogLogIdOrderByCreatedAtDesc(
            Long logId);

    // ========================================================
    // DB03 - QUERY OPTIMIZATION
    // Lấy kết quả mới nhất với thứ tự ổn định.
    // ========================================================

    Optional<TextScanResult> findTopByLogLogIdOrderByCreatedAtDescResultIdDesc(
            Long logId);

    // ========================================================
    // DB07 / DB18 - SERVER-SIDE PAGINATION
    // ========================================================

    Slice<TextScanResult> findByIsSafeOrderByCreatedAtDescResultIdDesc(
            Boolean isSafe,
            Pageable pageable);

    Slice<TextScanResult> findByLogLogIdOrderByCreatedAtDescResultIdDesc(
            Long logId,
            Pageable pageable);

    // ========================================================
    // DB05 / DB09 - BATCH QUERY
    // Tránh gọi Repository riêng cho từng logId.
    // ========================================================

    List<TextScanResult> findByLogLogIdIn(
            Collection<Long> logIds);

    // Chỉ fetch ModerationLog khi nghiệp vụ yêu cầu.
    @EntityGraph(attributePaths = "log")
    List<TextScanResult> findByLogLogIdInOrderByResultIdAsc(
            Collection<Long> logIds);

    // ========================================================
    // DB18 - EXISTS OPTIMIZATION
    // ========================================================

    boolean existsByLogLogId(Long logId);

    boolean existsByLogLogIdAndIsSafe(
            Long logId,
            Boolean isSafe);
}
