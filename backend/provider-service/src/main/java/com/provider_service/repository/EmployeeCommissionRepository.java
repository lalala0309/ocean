package com.provider_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.provider_service.entity.EmployeeCommission;

public interface EmployeeCommissionRepository
        extends JpaRepository<EmployeeCommission, Long> {

    boolean existsByBookingId(Long bookingId);

    List<EmployeeCommission>
            findByProviderIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                    Long providerId,
                    LocalDateTime from,
                    LocalDateTime to);

    List<EmployeeCommission>
            findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                    Long providerId,
                    Long employeeId,
                    LocalDateTime from,
                    LocalDateTime to);
}