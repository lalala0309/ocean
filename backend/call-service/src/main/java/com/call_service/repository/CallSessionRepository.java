package com.call_service.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.call_service.entity.CallSession;
import com.call_service.entity.CallStatus;

public interface CallSessionRepository
        extends JpaRepository<CallSession, Long> {

    List<CallSession>
    findByBookingIdOrderByCreatedAtDesc(
            Long bookingId
    );

    List<CallSession> findByStatus(
            CallStatus status
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT callSession
            FROM CallSession callSession
            WHERE callSession.callSessionId = :callSessionId
            """)
    Optional<CallSession> findByIdForUpdate(
            @Param("callSessionId")
            Long callSessionId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT callSession
            FROM CallSession callSession
            WHERE callSession.bookingId = :bookingId
              AND callSession.status IN :statuses
            ORDER BY callSession.createdAt DESC
            """)
    List<CallSession> findActiveCallsForUpdate(
            @Param("bookingId")
            Long bookingId,

            @Param("statuses")
            Collection<CallStatus> statuses
    );

    @Query("""
        SELECT callSession
        FROM CallSession callSession
        WHERE (
                callSession.callerId = :userId
                OR callSession.receiverId = :userId
              )
          AND callSession.status IN :statuses
        ORDER BY callSession.createdAt DESC
        """)
        List<CallSession> findActiveCallsByUserId(
                @Param("userId")
                Long userId,

                @Param("statuses")
                Collection<CallStatus> statuses
        );


        @Query("""
        SELECT COUNT(callSession)
        FROM CallSession callSession
        WHERE callSession.bookingId = :bookingId
          AND callSession.callerId = :callerId
          AND callSession.receiverId = :receiverId
          AND callSession.status = com.call_service.entity.CallStatus.MISSED
          AND callSession.startedAt >= :fromTime
          AND callSession.startedAt <= :toTime
        """)
        long countValidMissedCalls(
                @Param("bookingId") Long bookingId,
                @Param("callerId") Long callerId,
                @Param("receiverId") Long receiverId,
                @Param("fromTime") LocalDateTime fromTime,
                @Param("toTime") LocalDateTime toTime
        );

        @Query("""
                SELECT COUNT(callSession)
                FROM CallSession callSession
                WHERE callSession.bookingId = :bookingId
                AND callSession.callerId = :callerId
                AND callSession.receiverId = :receiverId
                AND callSession.acceptedAt IS NOT NULL
                AND callSession.startedAt >= :fromTime
                AND callSession.startedAt <= :toTime
                """)
        long countAcceptedCalls(
                @Param("bookingId") Long bookingId,
                @Param("callerId") Long callerId,
                @Param("receiverId") Long receiverId,
                @Param("fromTime") LocalDateTime fromTime,
                @Param("toTime") LocalDateTime toTime
        );

        @Query("""
                SELECT COUNT(callSession)
                FROM CallSession callSession
                WHERE callSession.bookingId = :bookingId
                AND callSession.callerId = :callerId
                AND callSession.receiverId = :receiverId
                AND callSession.status = :status
                AND callSession.startedAt >= :fromTime
                AND callSession.startedAt <= :toTime
                """)
        long countCallsByStatus(
                @Param("bookingId") Long bookingId,
                @Param("callerId") Long callerId,
                @Param("receiverId") Long receiverId,
                @Param("status") CallStatus status,
                @Param("fromTime") LocalDateTime fromTime,
                @Param("toTime") LocalDateTime toTime
        );


        @Query("""
                SELECT COUNT(callSession)
                FROM CallSession callSession
                WHERE callSession.bookingId = :bookingId
                AND callSession.callerId = :callerId
                AND callSession.receiverId = :receiverId
                AND callSession.startedAt >= :fromTime
                AND callSession.startedAt <= :toTime
                """)
        long countArrivalEvidenceCalls(
                @Param("bookingId")
                Long bookingId,

                @Param("callerId")
                Long callerId,

                @Param("receiverId")
                Long receiverId,

                @Param("fromTime")
                LocalDateTime fromTime,

                @Param("toTime")
                LocalDateTime toTime
        );
}