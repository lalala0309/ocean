package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintProviderReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintProviderReportRepository
        extends JpaRepository<ComplaintProviderReport, Long> {

    List<ComplaintProviderReport> findByComplaintId(Long complaintId);
}