package com.booking_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Modifying;

import com.booking_service.entity.ProviderScheduleLock;

import jakarta.persistence.LockModeType;

@Repository
public interface ProviderScheduleLockRepository
        extends JpaRepository<ProviderScheduleLock, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM ProviderScheduleLock p
            WHERE p.providerId = :providerId
            """)
    Optional<ProviderScheduleLock> findByProviderIdForUpdate(
            @Param("providerId") Long providerId);

    @Modifying
    @Query(
        value = """
                INSERT IGNORE INTO provider_schedule_lock (provider_id)
                VALUES (:providerId)
                """,
        nativeQuery = true
    )
    int ensureProviderLockExists(@Param("providerId") Long providerId);
}