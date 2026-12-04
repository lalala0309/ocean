package com.complaint_service.repository;

import com.complaint_service.enums.ComplaintPriority;
import com.complaint_service.enums.ComplaintStatus;
import com.complaint_service.enums.ComplaintType;

import com.complaint_service.entity.Complaint;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    List<Complaint> findByCustomerId(
            Long customerId,
            Pageable pageable
    );

    List<Complaint> findByProviderIdAndStatusNot(
            Long providerId,
            ComplaintStatus status,
            Pageable pageable
    );

    List<Complaint> findByStaffUserIdAndStatusNot(
            Long staffUserId,
            ComplaintStatus status,
            Pageable pageable
    );

    List<Complaint> findByStatus(
            ComplaintStatus status,
            Pageable pageable
    );

    // Trang khiếu nại cho admin: lọc trạng thái + từ khóa ở server
    @Query("""
            SELECT c FROM Complaint c
            WHERE c.status IN :statuses
              AND (:keyword IS NULL
                   OR LOWER(c.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR CONCAT('kn', CAST(c.complaintId AS string)) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR CONCAT('booking #', CAST(c.bookingId AS string)) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR c.customerId IN :customerIds
                   OR c.providerId IN :providerIds)
            """)
    Page<Complaint> searchForAdmin(
            @Param("statuses") List<ComplaintStatus> statuses,
            @Param("keyword") String keyword,
            @Param("customerIds") List<Long> customerIds,
            @Param("providerIds") List<Long> providerIds,
            Pageable pageable
    );

    @Query("SELECT c.status, COUNT(c) FROM Complaint c GROUP BY c.status")
    List<Object[]> countGroupByStatus();
}