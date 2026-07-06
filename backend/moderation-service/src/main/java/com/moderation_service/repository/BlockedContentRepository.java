package com.moderation_service.repository;

import com.moderation_service.entity.BlockedContent;
import com.moderation_service.enums.SourceType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BlockedContentRepository extends JpaRepository<BlockedContent, Long> {

    List<BlockedContent> findByUserId(Long userId);

    List<BlockedContent> findBySourceType(SourceType sourceType);

    Optional<BlockedContent> findBySourceTypeAndSourceId(SourceType sourceType, Long sourceId);

    boolean existsBySourceTypeAndSourceId(SourceType sourceType, Long sourceId);
}
