package com.moderation_service.repository;

import com.moderation_service.entity.TextScanResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TextScanResultRepository extends JpaRepository<TextScanResult, Long> {

    List<TextScanResult> findByIsSafe(Boolean isSafe);

    Optional<TextScanResult> findTopByLogLogIdOrderByCreatedAtDesc(Long logId);
}
