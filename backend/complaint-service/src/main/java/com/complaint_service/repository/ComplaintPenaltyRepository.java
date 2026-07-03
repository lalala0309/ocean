package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintPenalty;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintPenaltyRepository
        extends JpaRepository<ComplaintPenalty, Long> {

    List<ComplaintPenalty> findByComplaintId(Long complaintId);

    List<ComplaintPenalty> findByProviderId(Long providerId);

}