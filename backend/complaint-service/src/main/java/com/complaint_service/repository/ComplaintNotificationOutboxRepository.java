
package com.complaint_service.repository;

import com.complaint_service.entity.ComplaintNotificationOutbox;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ComplaintNotificationOutboxRepository
        extends JpaRepository<ComplaintNotificationOutbox, Long> {

    List<ComplaintNotificationOutbox>
        findByStatusAndNextRetryAtLessThanEqualOrderByCreatedAtAsc(
            String status,
            LocalDateTime now,
            Pageable pageable
        );

    @Modifying
    @Query("""
        UPDATE ComplaintNotificationOutbox o
        SET o.status = 'PROCESSING',
            o.claimedAt = :claimedAt
        WHERE o.id = :id
          AND o.status = 'PENDING'
          AND o.nextRetryAt <= :now
    """)
    int claim(
        @Param("id") Long id,
        @Param("now") LocalDateTime now,
        @Param("claimedAt") LocalDateTime claimedAt
    );

    @Modifying
    @Query("""
        UPDATE ComplaintNotificationOutbox o
        SET o.status = 'SENT',
            o.sentAt = :now,
            o.claimedAt = null,
            o.lastError = null
        WHERE o.id = :id
          AND o.status = 'PROCESSING'
          AND o.claimedAt = :claimedAt
    """)
    int markSent(
        @Param("id") Long id,
        @Param("claimedAt") LocalDateTime claimedAt,
        @Param("now") LocalDateTime now
    );

    @Modifying
    @Query("""
        UPDATE ComplaintNotificationOutbox o
        SET o.status = :newStatus,
            o.retryCount = :retryCount,
            o.nextRetryAt = :nextRetryAt,
            o.claimedAt = null,
            o.lastError = :lastError
        WHERE o.id = :id
          AND o.status = 'PROCESSING'
          AND o.claimedAt = :claimedAt
    """)
    int markFailure(
        @Param("id") Long id,
        @Param("claimedAt") LocalDateTime claimedAt,
        @Param("newStatus") String newStatus,
        @Param("retryCount") Integer retryCount,
        @Param("nextRetryAt") LocalDateTime nextRetryAt,
        @Param("lastError") String lastError
    );

    @Modifying
    @Query("""
        UPDATE ComplaintNotificationOutbox o
        SET o.status = 'PENDING',
            o.claimedAt = null,
            o.nextRetryAt = :now
        WHERE o.status = 'PROCESSING'
          AND o.claimedAt < :cutoff
    """)
    int releaseExpiredClaims(
        @Param("cutoff") LocalDateTime cutoff,
        @Param("now") LocalDateTime now
    );
}
