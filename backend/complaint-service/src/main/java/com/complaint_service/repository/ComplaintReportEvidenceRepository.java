package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintReportEvidence;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintReportEvidenceRepository
        extends JpaRepository<ComplaintReportEvidence, Long> {

    List<ComplaintReportEvidence> findByReportId(Long reportId);

}