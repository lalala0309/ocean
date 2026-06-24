package com.booking_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.booking_service.client.ProviderClient;
import com.booking_service.client.ServiceClient;
import com.booking_service.dto.AssignStaffRequestDTO;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.ServiceResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingProofImage;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingProofImageRepository;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final GeometryFactory geometryFactory;
    private final BookingAssignmentRepository bookingAssignmentRepository;
    private final BookingProofImageRepository bookingProofImageRepository;

    private final ProviderClient providerClient;
    private final ServiceClient serviceClient;

    public Booking createBooking(CreateBookingRequestDTO request) {
        System.out.println("CUSTOMER ID = " + request.getCustomerId());
        System.out.println("CUSTOMER NAME = " + request.getCustomerName());
        System.out.println("CUSTOMER PHONE = " + request.getCustomerPhone());
        System.out.println("PAYMENT METHOD = " + request.getPaymentMethod());
        Point customerLocation = geometryFactory.createPoint(
                new Coordinate(
                        request.getLongitude(),
                        request.getLatitude()));

        customerLocation.setSRID(4326);

        Booking booking = Booking.builder()
                .customerId(request.getCustomerId())
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .providerId(request.getProviderId())
                .serviceId(request.getServiceId())
                .packageId(request.getPackageId())
                .serviceName(request.getServiceName())
                .packageName(request.getPackageName())
                .scheduledTime(request.getScheduledTime())

                .customerLocation(customerLocation)

                .note(request.getNote())
                .basePrice(request.getBasePrice())
                .extraFee(request.getExtraFee())
                .totalPrice(request.getTotalPrice())

                .paymentMethod(request.getPaymentMethod())
                .serviceCategoryName(request.getServiceCategoryName())
                .durationMinutes(request.getDurationMinutes())

                .status(BookingStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)
                .build();

        return bookingRepository.save(booking);
    }

    public BookingDetailResponse getBookingDetail(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        return toResponse(booking);
    }

    public List<BookingDetailResponse> getCustomerBookings(Long customerId) {

        List<Booking> bookings = bookingRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    public List<BookingDetailResponse> getProviderBookings(Long providerId) {

        List<Booking> bookings = bookingRepository.findByProviderIdOrderByCreatedAtDesc(providerId);

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    public Booking confirmBooking(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể xác nhận đơn đang chờ");
        }

        booking.setStatus(BookingStatus.CONFIRMED);

        return bookingRepository.save(booking);
    }

    public Booking rejectBooking(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể từ chối đơn đang chờ");
        }

        booking.setStatus(BookingStatus.REJECTED);

        return bookingRepository.save(booking);
    }

    private BookingDetailResponse toResponse(Booking booking) {

        ProviderProfileResponseDTO provider = providerClient.getProvider(
                booking.getProviderId());

        ServiceResponseDTO service = serviceClient.getService(
                booking.getServiceId());

        BookingAssignment assignment = booking.getAssignments() != null &&
                !booking.getAssignments().isEmpty()
                        ? booking.getAssignments().get(0)
                        : null;

        List<String> proofImageUrls = bookingProofImageRepository
                .findByBooking_BookingId(booking.getBookingId())
                .stream()
                .map(BookingProofImage::getImageUrl)
                .toList();

        return BookingDetailResponse.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .scheduledTime(booking.getScheduledTime())
                .note(booking.getNote())
                .basePrice(booking.getBasePrice())
                .extraFee(booking.getExtraFee())
                .totalPrice(booking.getTotalPrice())

                .providerId(provider.getProfileId())
                .providerName(provider.getShopName())
                .providerAvatar(provider.getAvatarUrl())
                .providerPhone(provider.getShopPhone())

                .serviceId(service.getServiceId())
                .serviceName(service.getName())
                .serviceImage(service.getImageUrl())

                .packageId(booking.getPackageId())
                .packageName(booking.getPackageName())

                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
                .createdAt(booking.getCreatedAt())

                .paymentMethod(booking.getPaymentMethod())
                .serviceCategoryName(booking.getServiceCategoryName())
                .durationMinutes(booking.getDurationMinutes())

                .employeeId(assignment != null ? assignment.getEmployeeId() : null)
                .staffUserId(assignment != null ? assignment.getStaffUserId() : null)
                .staffName(assignment != null ? assignment.getStaffName() : null)
                .staffPhone(assignment != null ? assignment.getStaffPhone() : null)
                .completionImageUrl(booking.getCompletionImageUrl())
                .proofImageUrls(proofImageUrls)
                .build();
    }

    public Booking assignStaff(Long bookingId, AssignStaffRequestDTO request) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể phân công đơn đang chờ");
        }

        if (!getBusyEmployeeIds(List.of(request.getEmployeeId())).isEmpty()) {
            throw new RuntimeException("Nhân viên này đang bận");
        }

        BookingAssignment assignment = BookingAssignment.builder()
                .booking(booking)
                .employeeId(request.getEmployeeId())
                .staffUserId(request.getStaffUserId())
                .staffName(request.getStaffName())
                .staffPhone(request.getStaffPhone())
                .status("ASSIGNED")
                .build();

        bookingAssignmentRepository.save(assignment);

        booking.setStatus(BookingStatus.ON_THE_WAY);

        return bookingRepository.save(booking);
    }

    public List<Long> getBusyEmployeeIds(List<Long> employeeIds) {
        if (employeeIds == null || employeeIds.isEmpty()) {
            return List.of();
        }

        List<BookingStatus> activeStatuses = List.of(
                BookingStatus.CONFIRMED,
                BookingStatus.ASSIGNED,
                BookingStatus.ON_THE_WAY,
                BookingStatus.ARRIVAL_CONFIRMING,
                BookingStatus.ARRIVED,
                BookingStatus.START_WORK_CONFIRMING,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETION_CONFIRMING);

        return bookingAssignmentRepository.findBusyEmployeeIds(
                employeeIds,
                activeStatuses);
    }

    public List<BookingDetailResponse> getStaffBookings(Long staffUserId) {
        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findByStaffUserIdOrderByAssignedAtDesc(staffUserId);

        return assignments.stream()
                .map(BookingAssignment::getBooking)
                .map(this::toResponse)
                .toList();
    }

    public Booking confirmArrival(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        if (booking.getStatus() != BookingStatus.CONFIRMED
                && booking.getStatus() != BookingStatus.ASSIGNED
                && booking.getStatus() != BookingStatus.ON_THE_WAY) {
            throw new RuntimeException(
                    "Chỉ đơn đã xác nhận, đã phân công hoặc đang di chuyển mới được xác nhận đến nơi. Status hiện tại: "
                            + booking.getStatus());
        }

        booking.setStatus(BookingStatus.ARRIVAL_CONFIRMING);

        return bookingRepository.save(booking);
    }

    public Booking completeBooking(Long bookingId, MultipartFile image) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        if (booking.getStatus() != BookingStatus.ARRIVAL_CONFIRMING
                && booking.getStatus() != BookingStatus.ARRIVED
                && booking.getStatus() != BookingStatus.START_WORK_CONFIRMING
                && booking.getStatus() != BookingStatus.IN_PROGRESS
                && booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {
            throw new RuntimeException(
                    "Trạng thái hiện tại không thể xác nhận hoàn thành: " + booking.getStatus());
        }

        if (image == null || image.isEmpty()) {
            throw new RuntimeException("Vui lòng tải ảnh nghiệm thu");
        }

        try {
            Path uploadDir = Paths.get("uploads/booking-completions");
            Files.createDirectories(uploadDir);

            String originalName = image.getOriginalFilename();
            String ext = "";

            if (originalName != null && originalName.contains(".")) {
                ext = originalName.substring(originalName.lastIndexOf("."));
            }

            String fileName = UUID.randomUUID() + ext;
            Path filePath = uploadDir.resolve(fileName);

            Files.copy(
                    image.getInputStream(),
                    filePath,
                    StandardCopyOption.REPLACE_EXISTING);

            String imageUrl = "/uploads/booking-completions/" + fileName;

            booking.setCompletionImageUrl(imageUrl);
            booking.setStatus(BookingStatus.COMPLETED);

            return bookingRepository.save(booking);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh nghiệm thu");
        }
    }

    public Booking requestCompleteBooking(
            Long bookingId,
            Long staffId,
            List<MultipartFile> images) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        if (booking.getStatus() != BookingStatus.ARRIVAL_CONFIRMING
                && booking.getStatus() != BookingStatus.ARRIVED
                && booking.getStatus() != BookingStatus.START_WORK_CONFIRMING
                && booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Trạng thái hiện tại không thể gửi hoàn thành: " + booking.getStatus());
        }

        if (images == null || images.isEmpty()) {
            throw new RuntimeException("Vui lòng tải ít nhất 1 ảnh nghiệm thu");
        }

        try {
            Path uploadDir = Paths.get("uploads/booking-proofs");
            Files.createDirectories(uploadDir);

            int index = 1;

            for (MultipartFile image : images) {
                if (image.isEmpty())
                    continue;

                String originalName = image.getOriginalFilename();
                String ext = ".jpg";

                if (originalName != null && originalName.contains(".")) {
                    ext = originalName.substring(originalName.lastIndexOf("."));
                }

                String fileName = bookingId + "_" + staffId + "_" + index + ext;
                Path filePath = uploadDir.resolve(fileName);

                Files.copy(
                        image.getInputStream(),
                        filePath,
                        StandardCopyOption.REPLACE_EXISTING);

                BookingProofImage proof = BookingProofImage.builder()
                        .booking(booking)
                        .imageUrl("/uploads/booking-proofs/" + fileName)
                        .build();

                bookingProofImageRepository.save(proof);

                index++;
            }

            booking.setStatus(BookingStatus.COMPLETION_CONFIRMING);

            return bookingRepository.save(booking);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh nghiệm thu");
        }
    }

    public Booking customerConfirmComplete(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        if (booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {
            throw new RuntimeException("Chỉ đơn đang chờ khách xác nhận mới được hoàn thành");
        }
        booking.setStatus(BookingStatus.COMPLETED);
        return bookingRepository.save(booking);
    }
}
