package com.moderation_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;

import com.moderation_service.entity.BlockedContent;
import com.moderation_service.enums.SourceType;

public interface BlockedContentRepository
        extends JpaRepository<BlockedContent, Long> {

    // ========================================================
    // LEGACY METHODS
    // Giữ tương thích với Service hiện tại.
    // ========================================================

    List<BlockedContent> findByUserId(Long userId);

    List<BlockedContent> findBySourceType(SourceType sourceType);

    Optional<BlockedContent> findBySourceTypeAndSourceId(
            SourceType sourceType,
            Long sourceId);

    // DB18: Chỉ kiểm tra tồn tại, không tải Entity.
    boolean existsBySourceTypeAndSourceId(
            SourceType sourceType,
            Long sourceId);

    // ========================================================
    // DB07 / DB18 - SERVER-SIDE PAGINATION
    // Slice tránh COUNT query khi không cần tổng số trang.
    // ========================================================

    // Tận dụng idx_bc_user_created.
    Slice<BlockedContent> findByUserIdOrderByCreatedAtDescBlockIdDesc(
            Long userId,
            Pageable pageable);

    Slice<BlockedContent> findBySourceTypeOrderByCreatedAtDescBlockIdDesc(
            SourceType sourceType,
            Pageable pageable);

    // Tận dụng idx_bc_source_created.
    Slice<BlockedContent> findBySourceTypeAndSourceIdOrderByCreatedAtDescBlockIdDesc(
            SourceType sourceType,
            Long sourceId,
            Pageable pageable);

    // Chỉ lấy bản ghi mới nhất.
    // Dùng blockId để đảm bảo thứ tự khi trùng createdAt.
    Optional<BlockedContent> findTopBySourceTypeAndSourceIdOrderByCreatedAtDescBlockIdDesc(
            SourceType sourceType,
            Long sourceId);
}
