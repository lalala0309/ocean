package com.moderation_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;

import com.moderation_service.entity.ModerationLog;
import com.moderation_service.enums.ModerationLogStatus;
import com.moderation_service.enums.SourceType;

public interface ModerationLogRepository
        extends JpaRepository<ModerationLog, Long> {

    // ========================================================
    // LEGACY METHODS
    // Giữ tương thích với Service hiện tại.
    // ========================================================

    List<ModerationLog> findByUserId(Long userId);

    List<ModerationLog> findByStatus(
            ModerationLogStatus status);

    List<ModerationLog> findBySourceType(
            SourceType sourceType);

    List<ModerationLog> findBySourceTypeAndSourceId(
            SourceType sourceType,
            Long sourceId);

    Optional<ModerationLog> findTopBySourceTypeAndSourceIdOrderByCreatedAtDesc(
            SourceType sourceType,
            Long sourceId);

    // ========================================================
    // DB01 / DB02 / DB07 / DB18
    // COMPOSITE INDEX + SERVER-SIDE PAGINATION
    // ========================================================

    // Tận dụng idx_ml_user_created.
    Slice<ModerationLog> findByUserIdOrderByCreatedAtDescLogIdDesc(
            Long userId,
            Pageable pageable);

    // Tận dụng idx_ml_status_created.
    Slice<ModerationLog> findByStatusOrderByCreatedAtDescLogIdDesc(
            ModerationLogStatus status,
            Pageable pageable);

    Slice<ModerationLog> findBySourceTypeOrderByCreatedAtDescLogIdDesc(
            SourceType sourceType,
            Pageable pageable);

    // Tận dụng idx_ml_source_created.
    Slice<ModerationLog> findBySourceTypeAndSourceIdOrderByCreatedAtDescLogIdDesc(
            SourceType sourceType,
            Long sourceId,
            Pageable pageable);

    // Lịch sử kiểm duyệt có thứ tự ổn định.
    Slice<ModerationLog> findAllByOrderByCreatedAtDescLogIdDesc(
            Pageable pageable);

    // ========================================================
    // DB03 - LATEST RESULT QUERY
    // Chỉ đọc bản ghi mới nhất từ database.
    // ========================================================

    Optional<ModerationLog> findTopBySourceTypeAndSourceIdOrderByCreatedAtDescLogIdDesc(
            SourceType sourceType,
            Long sourceId);

    // ========================================================
    // DB18 - EXISTS OPTIMIZATION
    // Không tải Entity nếu chỉ cần kiểm tra tồn tại.
    // ========================================================

    boolean existsBySourceTypeAndSourceId(
            SourceType sourceType,
            Long sourceId);

    boolean existsBySourceTypeAndSourceIdAndStatus(
            SourceType sourceType,
            Long sourceId,
            ModerationLogStatus status);

    boolean existsByUserId(Long userId);
}
