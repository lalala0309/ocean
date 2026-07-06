package com.moderation_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.moderation_service.entity.ModerationLog;
import com.moderation_service.enums.ModerationLogStatus;
import com.moderation_service.enums.SourceType;

public interface ModerationLogRepository extends JpaRepository<ModerationLog, Long> {

    List<ModerationLog> findByUserId(Long userId);

    List<ModerationLog> findByStatus(ModerationLogStatus status);

    List<ModerationLog> findBySourceType(SourceType sourceType);

    List<ModerationLog> findBySourceTypeAndSourceId(SourceType sourceType, Long sourceId);

    Optional<ModerationLog> findTopBySourceTypeAndSourceIdOrderByCreatedAtDesc(
            SourceType sourceType,
            Long sourceId);
}
