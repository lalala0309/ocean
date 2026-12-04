package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintEvidence;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Collection;

public interface ComplaintEvidenceRepository
        extends JpaRepository<ComplaintEvidence, Long> {

    List<ComplaintEvidence> findByComplaintId(Long complaintId);

    List<ComplaintEvidence> findByComplaintIdInOrderByEvidenceIdAsc(
            Collection<Long> complaintIds);
}