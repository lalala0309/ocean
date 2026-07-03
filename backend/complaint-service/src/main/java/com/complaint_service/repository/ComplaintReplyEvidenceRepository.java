package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintReplyEvidence;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintReplyEvidenceRepository extends JpaRepository<ComplaintReplyEvidence, Long> {

    List<ComplaintReplyEvidence> findByComplaintReply_ResponseIdOrderByUploadedAtAsc(Long responseId);
}