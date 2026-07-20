package com.map_service.service;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.map_service.client.BookingClient;
import com.map_service.client.ProviderClient;
import com.map_service.dto.BookingMapDTO;
import com.map_service.dto.ProviderPublicDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TrackingValidationService {

    private final BookingClient bookingClient;
    private final ProviderClient providerClient;

    public BookingMapDTO getValidOnTheWayBooking(
            Long bookingId
    ) {
        BookingMapDTO booking =
                bookingClient.getBookingForMap(
                        bookingId
                );

        if (booking == null) {
            throw new IllegalArgumentException(
                    "Không tìm thấy booking"
            );
        }

        if (!"ON_THE_WAY".equalsIgnoreCase(
                booking.getStatus())) {
            throw new IllegalStateException(
                    "Booking chưa ở trạng thái ON_THE_WAY"
            );
        }

        if (booking.getProviderId() == null) {
            throw new IllegalStateException(
                    "Booking không có provider"
            );
        }

        return booking;
    }

    /**
     * Xác định chính xác người thực hiện:
     *
     * Provider tập thể:
     * - bắt buộc phải có staffUserId.
     *
     * Provider cá nhân:
     * - chính provider.userId thực hiện.
     */
    public Long resolveMoverUserId(
            BookingMapDTO booking
    ) {
        ProviderPublicDTO provider =
                getProviderOrThrow(
                        booking.getProviderId()
                );

        if (isOrganizationProvider(
                provider.getProviderType())) {

            if (booking.getStaffUserId() == null) {
                throw new IllegalStateException(
                        "Nhà cung cấp tập thể chưa phân công nhân viên thực hiện"
                );
            }

            return booking.getStaffUserId();
        }

        if (isIndividualProvider(
                provider.getProviderType())) {

            if (provider.getUserId() == null) {
                throw new IllegalStateException(
                        "Không xác định được tài khoản provider cá nhân"
                );
            }

            return provider.getUserId();
        }

        throw new IllegalStateException(
                "Loại nhà cung cấp không hợp lệ: "
                        + provider.getProviderType()
        );
    }

    public String resolveMoverType(
            BookingMapDTO booking
    ) {
        ProviderPublicDTO provider =
                getProviderOrThrow(
                        booking.getProviderId()
                );

        if (isOrganizationProvider(
                provider.getProviderType())) {

            if (booking.getStaffUserId() == null) {
                throw new IllegalStateException(
                        "Nhà cung cấp tập thể chưa phân công nhân viên"
                );
            }

            return "STAFF";
        }

        if (isIndividualProvider(
                provider.getProviderType())) {
            return "PROVIDER";
        }

        throw new IllegalStateException(
                "Không xác định được loại người thực hiện"
        );
    }

    public BookingMapDTO validateMoverAndReturnBooking(
            Long bookingId,
            Long currentUserId
    ) {
        if (currentUserId == null) {
            throw new AccessDeniedException(
                    "Không xác định được người dùng"
            );
        }

        BookingMapDTO booking =
                getValidOnTheWayBooking(
                        bookingId
                );

        Long moverUserId =
                resolveMoverUserId(
                        booking
                );

        if (!moverUserId.equals(currentUserId)) {
            throw new AccessDeniedException(
                    "Bạn không phải người thực hiện booking này"
            );
        }

        return booking;
    }

    public void validateMover(
            Long bookingId,
            Long currentUserId
    ) {
        validateMoverAndReturnBooking(
                bookingId,
                currentUserId
        );
    }

    private ProviderPublicDTO getProviderOrThrow(
            Long providerId
    ) {
        ProviderPublicDTO provider =
                providerClient.getProviderPublic(
                        providerId
                );

        if (provider == null) {
            throw new IllegalStateException(
                    "Không tìm thấy thông tin provider"
            );
        }

        if (provider.getProviderType() == null
                || provider.getProviderType().isBlank()) {
            throw new IllegalStateException(
                    "Provider chưa có loại nhà cung cấp"
            );
        }

        return provider;
    }

        private boolean isIndividualProvider(String providerType) {
        return providerType != null
                && "INDIVIDUAL".equalsIgnoreCase(providerType.trim());
        }

        private boolean isOrganizationProvider(String providerType) {
        return providerType != null
                && "ORGANIZATION".equalsIgnoreCase(providerType.trim());
        }
}