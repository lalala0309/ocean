package com.complaint_service.repository;

import com.complaint_service.enums.ComplaintPriority;
import com.complaint_service.enums.ComplaintStatus;
import com.complaint_service.enums.ComplaintType;

import com.complaint_service.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ComplaintRepository extends JpaRepository<Complaint, Long> {

    Optional<Complaint> findByBookingId(Long bookingId);

    boolean existsByBookingId(Long bookingId);

    List<Complaint> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    List<Complaint> findByProviderIdOrderByCreatedAtDesc(Long providerId);

    List<Complaint> findByStaffUserIdOrderByCreatedAtDesc(Long staffUserId);

    List<Complaint> findByProviderIdAndStatusNotOrderByCreatedAtDesc(
            Long providerId,
            ComplaintStatus status
    );

    List<Complaint> findByStaffUserIdAndStatusNotOrderByCreatedAtDesc(
            Long staffUserId,
            ComplaintStatus status
    );

    List<Complaint> findAllByOrderByCreatedAtDesc();

    List<Complaint> findByStatusOrderByCreatedAtDesc(ComplaintStatus status);

    List<Complaint> findByPriorityOrderByCreatedAtDesc(ComplaintPriority priority);

    List<Complaint> findByComplaintTypeOrderByCreatedAtDesc(ComplaintType complaintType);
}