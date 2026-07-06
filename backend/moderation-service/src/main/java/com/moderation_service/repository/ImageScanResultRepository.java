package com.moderation_service.repository;

import com.moderation_service.entity.ImageScanResult;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ImageScanResultRepository extends JpaRepository<ImageScanResult, Long> {

    List<ImageScanResult> findByIsSafe(Boolean isSafe);

    Optional<ImageScanResult> findTopByLogLogIdOrderByCreatedAtDesc(Long logId);
}
