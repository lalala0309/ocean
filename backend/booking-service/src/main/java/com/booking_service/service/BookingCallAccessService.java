package com.booking_service.service;

import java.util.EnumSet;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.client.ProviderClient;
import com.booking_service.dto.BookingCallAccessResponseDTO;
import com.booking_service.dto.ProviderCallIdentityResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingRepository;
import com.booking_service.security.jwt.CurrentUserService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class BookingCallAccessService {

    private static final Set<BookingStatus> CALL_ALLOWED_STATUSES =
            EnumSet.of(
                    BookingStatus.CONFIRMED,
                    BookingStatus.ON_THE_WAY,
                    BookingStatus.ARRIVAL_CONFIRMING,
                    BookingStatus.ARRIVED,
                    BookingStatus.IN_PROGRESS,
                    BookingStatus.COMPLETION_CONFIRMING
            );

    private final BookingRepository bookingRepository;
    private final BookingAssignmentRepository bookingAssignmentRepository;
    private final ProviderClient providerClient;
    private final CurrentUserService currentUserService;

    @Transactional(readOnly = true)
    public BookingCallAccessResponseDTO getCallAccess(
            Long bookingId
    ) {
        log.info("CALL-ACCESS start bookingId={}", bookingId);

        Long currentUserId =
                currentUserService.getCurrentUserId();

        log.info(
                "CALL-ACCESS currentUserId={}",
                currentUserId
        );

        Booking booking =
                bookingRepository
                        .findById(bookingId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Không tìm thấy booking"
                                )
                        );

        log.info(
                "CALL-ACCESS booking found: bookingId={}, customerId={}, providerId={}, status={}",
                booking.getBookingId(),
                booking.getCustomerId(),
                booking.getProviderId(),
                booking.getStatus()
        );

        Long customerAuthId =
                booking.getCustomerId();

        if (customerAuthId == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Booking chưa có customer hợp lệ"
            );
        }

        BookingAssignment assignment;

        try {
            assignment =
                    bookingAssignmentRepository
                            .findFirstByBooking_BookingIdAndStatusOrderByAssignedAtDesc(
                                    bookingId,
                                    "ASSIGNED"
                            )
                            .orElse(null);
        } catch (Exception exception) {
            log.error(
                    "CALL-ACCESS lỗi truy vấn assignment bookingId={}",
                    bookingId,
                    exception
            );

            throw exception;
        }

        log.info(
                "CALL-ACCESS assignment={}",
                assignment == null
                        ? "NONE"
                        : "id="
                        + assignment.getAssignmentId()
                        + ", staffUserId="
                        + assignment.getStaffUserId()
                        + ", status="
                        + assignment.getStatus()
        );

        Long executorAuthId;
        String executorType;

        if (assignment != null
                && assignment.getStaffUserId() != null) {

            executorAuthId =
                    assignment.getStaffUserId();

            executorType =
                    "STAFF";

            log.info(
                    "CALL-ACCESS executor STAFF authId={}",
                    executorAuthId
            );

        } else {
            log.info(
                    "CALL-ACCESS gọi ProviderClient với providerId={}",
                    booking.getProviderId()
            );

            ProviderCallIdentityResponseDTO providerIdentityDTO;

            try {
                providerIdentityDTO =
                        providerClient.getProviderCallIdentity(
                                booking.getProviderId()
                        );
            } catch (Exception exception) {
                log.error(
                        "CALL-ACCESS ProviderClient lỗi providerId={}",
                        booking.getProviderId(),
                        exception
                );

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Không thể lấy tài khoản provider: "
                                + exception.getMessage(),
                        exception
                );
            }

            log.info(
                    "CALL-ACCESS ProviderClient response={}",
                    providerIdentityDTO
            );

            if (providerIdentityDTO == null
                    || providerIdentityDTO.authId() == null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Không xác định được tài khoản provider"
                );
            }

            executorAuthId =
                    providerIdentityDTO.authId();

            executorType =
                    "PROVIDER";
        }

        boolean participant =
                currentUserId.equals(customerAuthId)
                        || currentUserId.equals(executorAuthId);

        log.info(
                "CALL-ACCESS participant={}, customerAuthId={}, executorAuthId={}",
                participant,
                customerAuthId,
                executorAuthId
        );

        if (!participant) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không thuộc booking này"
            );
        }

        boolean canCreateCall =
                CALL_ALLOWED_STATUSES.contains(
                        booking.getStatus()
                );

        BookingCallAccessResponseDTO responseDTO =
                new BookingCallAccessResponseDTO(
                        booking.getBookingId(),
                        customerAuthId,
                        executorAuthId,
                        executorType,
                        booking.getStatus().name(),
                        true,
                        canCreateCall
                );

        log.info(
                "CALL-ACCESS success response={}",
                responseDTO
        );

        return responseDTO;
    }
}