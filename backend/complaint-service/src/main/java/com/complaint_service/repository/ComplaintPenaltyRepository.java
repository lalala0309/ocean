package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintPenalty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.Collection;

public interface ComplaintPenaltyRepository
        extends JpaRepository<ComplaintPenalty, Long> {

    List<ComplaintPenalty> findByComplaintId(Long complaintId);

    List<ComplaintPenalty> findByProviderId(Long providerId);

    long countByProviderId(Long providerId);

    Optional<ComplaintPenalty> findTopByComplaintIdOrderByCreatedAtDesc(Long complaintId);

    List<ComplaintPenalty> findByComplaintIdIn(Collection<Long> complaintIds);
}