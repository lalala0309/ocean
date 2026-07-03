package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintReply;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintResponseRepository extends JpaRepository<ComplaintReply, Long> {

    List<ComplaintReply> findByComplaint_ComplaintIdOrderByCreatedAtAsc(Long complaintId);

    boolean existsByComplaint_ComplaintIdAndResponderRole(
            Long complaintId,
            String responderRole);

    ComplaintReply findFirstByComplaint_ComplaintIdAndResponderRole(
            Long complaintId,
            String responderRole);
}