package com.provider_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Collection;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.provider_service.entity.EmployeeLeaveRequest;

public interface EmployeeLeaveRequestRepository
        extends JpaRepository<EmployeeLeaveRequest, Long> {

    List<EmployeeLeaveRequest> findByEmployee_EmployeeIdOrderByCreatedAtDesc(
            Long employeeId);

    List<EmployeeLeaveRequest> findByEmployee_Provider_ProfileIdOrderByCreatedAtDesc(
            Long profileId);

    @Query("""
            SELECT r
            FROM EmployeeLeaveRequest r
            JOIN FETCH r.employee e
            JOIN FETCH e.provider
            WHERE e.employeeId = :employeeId
            ORDER BY r.createdAt DESC
            """)
    List<EmployeeLeaveRequest> findByEmployeeIdWithEmployee(
            @Param("employeeId") Long employeeId);

    @Query("""
            SELECT r
            FROM EmployeeLeaveRequest r
            JOIN FETCH r.employee e
            JOIN FETCH e.provider p
            WHERE p.profileId = :profileId
            ORDER BY r.createdAt DESC
            """)
    List<EmployeeLeaveRequest> findByProviderIdWithEmployee(
            @Param("profileId") Long profileId);

    @Query("""
            SELECT CASE WHEN COUNT(r) > 0 THEN true ELSE false END
            FROM EmployeeLeaveRequest r
            WHERE r.employee.employeeId = :employeeId
            AND r.status = 'APPROVED'
            AND :currentTime BETWEEN r.startDateTime AND r.endDateTime
            """)
    boolean isEmployeeCurrentlyOff(
            @Param("employeeId") Long employeeId,
            @Param("currentTime") LocalDateTime currentTime);

    @Query("""
            SELECT CASE WHEN COUNT(r) > 0 THEN true ELSE false END
            FROM EmployeeLeaveRequest r
            WHERE r.employee.employeeId = :employeeId
            AND r.status IN ('PENDING', 'APPROVED')
            AND r.startDateTime <= :endDateTime
            AND r.endDateTime >= :startDateTime
            """)
    boolean existsOverlappingLeaveRequest(
            @Param("employeeId") Long employeeId,
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime);

    @Query("""
            SELECT CASE WHEN COUNT(r) > 0 THEN true ELSE false END
            FROM EmployeeLeaveRequest r
            WHERE r.employee.employeeId = :employeeId
            AND r.status = 'APPROVED'
            AND r.startDateTime < :endDateTime
            AND r.endDateTime >= :startDateTime
            """)
    boolean existsApprovedLeaveOverlap(
            @Param("employeeId") Long employeeId,
            @Param("startDateTime") LocalDateTime startDateTime,
            @Param("endDateTime") LocalDateTime endDateTime);

    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    @Query("""
            SELECT DISTINCT r.employee.employeeId
            FROM EmployeeLeaveRequest r
            WHERE r.employee.employeeId IN :employeeIds
              AND r.status = 'APPROVED'
              AND :currentTime BETWEEN r.startDateTime AND r.endDateTime
            """)
    List<Long> findCurrentlyOffEmployeeIds(
            @Param("employeeIds") Collection<Long> employeeIds,
            @Param("currentTime") LocalDateTime currentTime);


}