package com.booking_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import java.util.UUID;
import java.util.List;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import com.booking_service.client.ProviderClient;
import com.booking_service.client.ServiceClient;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.ServiceResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final GeometryFactory geometryFactory;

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

        List<Booking> bookings =
                bookingRepository.findByProviderIdOrderByCreatedAtDesc(providerId);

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

        boolean hasActiveBooking =
                bookingRepository.existsByProviderIdAndStatusIn(
                        booking.getProviderId(),
                        List.of(
                                BookingStatus.CONFIRMED,
                                BookingStatus.ARRIVING,
                                BookingStatus.ARRIVED,
                                BookingStatus.IN_PROGRESS,
                                BookingStatus.WAITING_CUSTOMER_CONFIRMATION
                        )
                );

        if (hasActiveBooking) {
        throw new RuntimeException( "Bạn đang có đơn đang thực hiện, không thể nhận thêm đơn mới" );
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

    public Booking cancelBooking(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.PENDING) {
                throw new RuntimeException(
                        "Chỉ có thể hủy đơn đang chờ xác nhận");
        }

        booking.setStatus(BookingStatus.CANCELLED);

        return bookingRepository.save(booking);
    }

    public Booking markArriving(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new RuntimeException("Chỉ có thể chuyển đơn đã xác nhận sang trạng thái đang đến");
        }

        booking.setStatus(BookingStatus.ARRIVING);

        return bookingRepository.save(booking);
    }

    public Booking markArrived(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.ARRIVING) {
                throw new RuntimeException("Chỉ có thể báo đã đến khi đang ở trạng thái đang đến");
        }

        booking.setStatus(BookingStatus.ARRIVED);

        return bookingRepository.save(booking);
    }

    public Booking startBooking(Long bookingId) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.ARRIVED) {
                throw new RuntimeException(
                        "Chỉ có thể bắt đầu khi đã đến điểm hẹn");
        }

        booking.setStatus(BookingStatus.IN_PROGRESS);

        return bookingRepository.save(booking);
    }

    public Booking uploadCompletionImage(
                Long bookingId,
                MultipartFile image) {

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
                throw new RuntimeException(
                        "Chỉ có thể upload ảnh khi đơn đang thực hiện");
        }

        if (image == null || image.isEmpty()) {
                throw new RuntimeException("Ảnh hoàn thành không được để trống");
        }

        try {
                String uploadDir = "uploads/bookings/completions/";

                Files.createDirectories(Paths.get(uploadDir));

                String originalFilename = image.getOriginalFilename();
                String extension = "";

                if (originalFilename != null && originalFilename.contains(".")) {
                extension = originalFilename.substring(
                        originalFilename.lastIndexOf("."));
                }

                String fileName = "booking_" + bookingId + "_"
                        + UUID.randomUUID()
                        + extension;

                Path filePath = Paths.get(uploadDir, fileName);

                Files.write(filePath, image.getBytes());

                booking.setCompletionImageUrl(
                        "/" + uploadDir + fileName
                );

                return bookingRepository.save(booking);

        } catch (IOException e) {
                throw new RuntimeException("Upload ảnh hoàn thành thất bại", e);
        }
    }

    public Booking requestCompletion(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
                throw new RuntimeException(
                        "Chỉ có thể gửi yêu cầu hoàn thành khi đơn đang thực hiện");
        }

        if (booking.getCompletionImageUrl() == null
                || booking.getCompletionImageUrl().isBlank()) {

                throw new RuntimeException(
                        "Vui lòng upload ảnh nghiệm thu trước");
        }

        booking.setStatus(
                BookingStatus.WAITING_CUSTOMER_CONFIRMATION);

        return bookingRepository.save(booking);
    }

    public Booking confirmCompletion(Long bookingId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        if (booking.getStatus()
                != BookingStatus.WAITING_CUSTOMER_CONFIRMATION) {

                throw new RuntimeException(
                        "Đơn chưa ở trạng thái chờ khách hàng xác nhận");
        }

        booking.setStatus(BookingStatus.COMPLETED);

        return bookingRepository.save(booking);
    }

    private BookingDetailResponse toResponse(Booking booking) {
        ProviderProfileResponseDTO provider = providerClient.getProvider(
                booking.getProviderId());

        ServiceResponseDTO service = serviceClient.getService(
                booking.getServiceId());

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
                .completionImageUrl(booking.getCompletionImageUrl())
                .serviceCategoryName(booking.getServiceCategoryName())
                .durationMinutes(booking.getDurationMinutes())

                .build();
    }

}
