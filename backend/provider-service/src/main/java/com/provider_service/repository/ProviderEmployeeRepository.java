package com.provider_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import org.springframework.data.repository.query.Param;

import com.provider_service.entity.ProviderEmployee;

public interface ProviderEmployeeRepository
        extends JpaRepository<ProviderEmployee, Long> {

    List<ProviderEmployee> findByProvider_ProfileId(Long profileId);

    boolean existsByProvider_ProfileIdAndUserId(
            Long profileId,
            Long userId);

    @Query("""
                SELECT e
                FROM ProviderEmployee e
                JOIN FETCH e.provider
                WHERE e.userId = :userId
                AND e.isActive = true
                AND e.workStatus <> 'DELETED'
            """)
    Optional<ProviderEmployee> findMyActiveEmployeeWithProvider(@Param("userId") Long userId);

    Optional<ProviderEmployee> findByProvider_ProfileIdAndUserId(
            Long providerId,
            Long userId);

    /**
     * Khóa dòng nhân viên khi cập nhật thống kê.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT e
            FROM ProviderEmployee e
            WHERE e.employeeId = :employeeId
            """)
    Optional<ProviderEmployee> findByIdForUpdate(
            @Param("employeeId") Long employeeId);
}
