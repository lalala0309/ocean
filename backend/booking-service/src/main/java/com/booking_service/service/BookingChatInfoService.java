package com.booking_service.service;

import org.springframework.stereotype.Service;

import com.booking_service.dto.chat.BookingChatInfoResponseDTO;
import com.booking_service.dto.chat.BookingChatPermissionResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BookingChatInfoService {

    private final BookingRepository bookingRepository;
    private final BookingAssignmentRepository bookingAssignmentRepository;

    public BookingChatInfoResponseDTO getBookingChatInfo(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        BookingAssignment assignment = bookingAssignmentRepository
                .findTopByBooking_BookingIdOrderByAssignedAtDesc(bookingId)
                .orElse(null);

        return BookingChatInfoResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .customerId(booking.getCustomerId())
                .providerId(booking.getProviderId())
                .employeeId(assignment != null ? assignment.getEmployeeId() : null)
                .staffUserId(assignment != null ? assignment.getStaffUserId() : null)
                .bookingStatus(String.valueOf(booking.getStatus()))
                .serviceName(booking.getServiceName())
                .packageName(booking.getPackageName())
                .scheduledTime(booking.getScheduledTime())
                .staffName(assignment != null ? assignment.getStaffName() : null)
                .staffPhone(assignment != null ? assignment.getStaffPhone() : null)
                .build();
    }

    public BookingChatPermissionResponseDTO checkChatPermission(
            Long bookingId,
            Long customerId,
            Long staffUserId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        String bookingStatus = String.valueOf(booking.getStatus());

        if (!booking.getCustomerId().equals(customerId)) {
            return denied(
                    booking,
                    staffUserId,
                    "Khách hàng không thuộc booking này");
        }

        boolean assigned =
                bookingAssignmentRepository
                        .existsByBooking_BookingIdAndStaffUserId(
                                bookingId,
                                staffUserId
                        );

        if (!assigned) {
            return denied(
                    booking,
                    staffUserId,
                    "Nhân viên không được phân công booking này");
        }

        if (isClosedStatus(bookingStatus)) {
            return denied(
                    booking,
                    staffUserId,
                    "Booking đã kết thúc, không thể chat với nhân viên");
        }

        return BookingChatPermissionResponseDTO.builder()
                .allowed(true)
                .reason("OK")
                .bookingId(booking.getBookingId())
                .customerId(booking.getCustomerId())
                .providerId(booking.getProviderId())
                .staffUserId(staffUserId)
                .bookingStatus(bookingStatus)
                .build();
    }

    private BookingChatPermissionResponseDTO denied(
            Booking booking,
            Long staffUserId,
            String reason) {

        return BookingChatPermissionResponseDTO.builder()
                .allowed(false)
                .reason(reason)
                .bookingId(booking.getBookingId())
                .customerId(booking.getCustomerId())
                .providerId(booking.getProviderId())
                .staffUserId(staffUserId)
                .bookingStatus(String.valueOf(booking.getStatus()))
                .build();
    }

        private boolean isClosedStatus(String status) {
                return "COMPLETED".equalsIgnoreCase(status)
                        || "CANCELLED".equalsIgnoreCase(status)
                        || "REJECTED".equalsIgnoreCase(status)
                        || "BOOM".equalsIgnoreCase(status);
                }
}
