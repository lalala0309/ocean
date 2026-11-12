package com.payment_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.payment_service.entity.PaymentNotificationOutbox;

public interface PaymentNotificationOutboxRepository
        extends JpaRepository<PaymentNotificationOutbox, Long> {

    boolean existsByDedupKey(String dedupKey);

    @Query("""
        SELECT o.id
        FROM PaymentNotificationOutbox o
        WHERE o.status IN ('PENDING', 'RETRY')
          AND o.nextRetryAt <= :now
        ORDER BY o.id ASC
    """)
    List<Long> findReadyIds(
            @Param("now") LocalDateTime now,
            Pageable pageable
    );

    @Modifying
    @Query("""
        UPDATE PaymentNotificationOutbox o
        SET o.status = 'PROCESSING'
        WHERE o.id = :id
          AND o.status IN ('PENDING', 'RETRY')
          AND o.nextRetryAt <= :now
    """)
    int claim(
            @Param("id") Long id,
            @Param("now") LocalDateTime now
    );
}