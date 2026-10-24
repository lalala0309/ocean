package com.booking_service.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.entity.BookingNotificationOutbox;
import com.booking_service.entity.OutboxStatus;
import com.booking_service.repository.BookingNotificationOutboxRepository;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class BookingOutboxClaimService {

    private final BookingNotificationOutboxRepository
            outboxRepository;


    @Transactional
    public List<BookingNotificationOutbox>
    claimBatch(
            int batchSize
    ) {

        List<BookingNotificationOutbox> events =
                outboxRepository
                        .lockNextBatch(
                                batchSize
                        );


        LocalDateTime now =
                LocalDateTime.now();


        for (
                BookingNotificationOutbox event
                : events
        ) {

            event.setStatus(
                    OutboxStatus.PROCESSING
            );

            event.setLockedAt(
                    now
            );
        }


        outboxRepository.flush();

        return events;
    }


    @Transactional
    public int recoverStale(
            LocalDateTime cutoff
    ) {

        return outboxRepository
                .recoverStaleProcessing(
                        cutoff
                );
    }
}