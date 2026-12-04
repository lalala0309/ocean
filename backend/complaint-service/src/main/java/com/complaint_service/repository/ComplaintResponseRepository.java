package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintReply;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Collection;

public interface ComplaintResponseRepository extends JpaRepository<ComplaintReply, Long> {

    List<ComplaintReply> findByComplaint_ComplaintIdOrderByCreatedAtAsc(Long complaintId);

    boolean existsByComplaint_ComplaintIdAndResponderRole(
            Long complaintId,
            String responderRole);

    ComplaintReply findFirstByComplaint_ComplaintIdAndResponderRole(
            Long complaintId,
            String responderRole);

    @Query("""
            SELECT r
            FROM ComplaintReply r
            JOIN FETCH r.complaint c
            WHERE c.complaintId IN :complaintIds
            ORDER BY r.createdAt ASC
            """)
    List<ComplaintReply> findByComplaintIdsWithComplaint(
            @Param("complaintIds") Collection<Long> complaintIds);
}