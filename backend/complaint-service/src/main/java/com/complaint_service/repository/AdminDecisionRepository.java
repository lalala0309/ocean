package com.complaint_service.repository;

import com.complaint_service.entity.AdminDecision;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface AdminDecisionRepository
        extends JpaRepository<AdminDecision, Long> {

    Optional<AdminDecision> findByComplaintId(Long complaintId);

    boolean existsByComplaintId(Long complaintId);

}