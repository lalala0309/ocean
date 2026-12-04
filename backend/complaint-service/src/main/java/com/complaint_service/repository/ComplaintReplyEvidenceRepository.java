package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintReplyEvidence;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Collection;

public interface ComplaintReplyEvidenceRepository extends JpaRepository<ComplaintReplyEvidence, Long> {

    List<ComplaintReplyEvidence> findByComplaintReply_ResponseIdOrderByUploadedAtAsc(Long responseId);

    @Query("""
            SELECT e
            FROM ComplaintReplyEvidence e
            JOIN FETCH e.complaintReply r
            WHERE r.responseId IN :responseIds
            ORDER BY e.uploadedAt ASC
            """)
    List<ComplaintReplyEvidence> findByReplyIdsWithReply(
            @Param("responseIds") Collection<Long> responseIds);
}