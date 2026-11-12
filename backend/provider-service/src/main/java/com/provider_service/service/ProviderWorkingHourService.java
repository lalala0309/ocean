package com.provider_service.service;

import java.util.ArrayList;
import java.util.List;
import java.util.HashSet;
import java.util.Set;

import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.LocalDateTime;
import java.time.LocalDate;

import com.provider_service.dto.ProviderWorkingHourRequestDTO;
import com.provider_service.dto.UpdateWorkingHoursRequestDTO;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.provider_service.dto.ProviderWorkingHourResponseDTO;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.entity.ProviderWorkingHour;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.repository.ProviderWorkingHourRepository;
import com.provider_service.dto.AvailableSlotsResponseDTO;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderWorkingHourService {

    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderWorkingHourRepository providerWorkingHourRepository;

    private static final LocalTime DEFAULT_OPEN_TIME = LocalTime.of(8, 0);
    private static final LocalTime DEFAULT_CLOSE_TIME = LocalTime.of(20, 0);

    /**
     * Lấy lịch hoạt động của provider.
     *
     * Nếu provider chưa có lịch thì tự tạo lịch mặc định:
     * Thứ 2 -> Chủ nhật: 08:00 - 20:00.
     */
    @Transactional
    public List<ProviderWorkingHourResponseDTO> getWorkingHours(Long userId) {

        ProviderProfile provider = getOrganizationProvider(userId);

        ensureDefaultWorkingHours(provider);

        return providerWorkingHourRepository
                .findByProvider_ProfileIdOrderByDayOfWeekAsc(
                        provider.getProfileId()
                )
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    @Transactional
    public List<ProviderWorkingHourResponseDTO> updateWorkingHours(
            Long userId,
            UpdateWorkingHoursRequestDTO request
    ) {

        ProviderProfile provider = getOrganizationProvider(userId);

        if (request == null || request.getWorkingHours() == null) {
            throw new IllegalArgumentException(
                    "Lịch hoạt động không được để trống"
            );
        }

        List<ProviderWorkingHourRequestDTO> requestHours =
                request.getWorkingHours();

        // Phải gửi đủ lịch của 7 ngày
        if (requestHours.size() != 7) {
            throw new IllegalArgumentException(
                    "Lịch hoạt động phải có đủ 7 ngày trong tuần"
            );
        }

        Set<Integer> daySet = new HashSet<>();

        for (ProviderWorkingHourRequestDTO item : requestHours) {

            validateWorkingHour(item);

            // Không cho phép gửi trùng ngày
            if (!daySet.add(item.getDayOfWeek())) {
                throw new IllegalArgumentException(
                        "Ngày trong tuần không được trùng nhau"
                );
            }
        }

        // Nếu provider chưa có đủ 7 ngày thì tạo bổ sung mặc định
        ensureDefaultWorkingHours(provider);

        List<ProviderWorkingHour> existingHours =
                providerWorkingHourRepository
                        .findByProvider_ProfileIdOrderByDayOfWeekAsc(
                                provider.getProfileId()
                        );

        for (ProviderWorkingHourRequestDTO item : requestHours) {

            ProviderWorkingHour workingHour = existingHours.stream()
                    .filter(hour ->
                            hour.getDayOfWeek().equals(item.getDayOfWeek())
                    )
                    .findFirst()
                    .orElseThrow(() ->
                            new RuntimeException(
                                    "Không tìm thấy lịch của ngày "
                                            + item.getDayOfWeek()
                            )
                    );

            workingHour.setIsClosed(item.getIsClosed());

            if (Boolean.TRUE.equals(item.getIsClosed())) {

                // Ngày nghỉ
                workingHour.setOpenTime(null);
                workingHour.setCloseTime(null);

            } else {

                // Ngày hoạt động
                workingHour.setOpenTime(item.getOpenTime());
                workingHour.setCloseTime(item.getCloseTime());
            }
        }

        providerWorkingHourRepository.saveAll(existingHours);

        return providerWorkingHourRepository
                .findByProvider_ProfileIdOrderByDayOfWeekAsc(
                        provider.getProfileId()
                )
                .stream()
                .map(this::toResponseDTO)
                .toList();
    }

    @Transactional
    public boolean isWithinWorkingHours(Long userId) {

        ProviderProfile provider = getOrganizationProvider(userId);

        // Đảm bảo luôn có đủ lịch 7 ngày
        ensureDefaultWorkingHours(provider);

        ZonedDateTime now =
                ZonedDateTime.now(
                        ZoneId.of("Asia/Ho_Chi_Minh")
                );

        // Java trả:
        // Monday = 1
        // ...
        // Sunday = 7
        // Đúng luôn với dayOfWeek của chúng ta.
        int currentDay = now.getDayOfWeek().getValue();

        LocalTime currentTime = now.toLocalTime();

        ProviderWorkingHour workingHour =
                providerWorkingHourRepository
                        .findByProvider_ProfileIdAndDayOfWeek(
                                provider.getProfileId(),
                                currentDay
                        )
                        .orElseThrow(() ->
                                new RuntimeException(
                                        "Không tìm thấy lịch hoạt động hôm nay"
                                )
                        );

        // Hôm nay là ngày nghỉ
        if (Boolean.TRUE.equals(
                workingHour.getIsClosed()
        )) {
            return false;
        }

        LocalTime openTime = workingHour.getOpenTime();
        LocalTime closeTime = workingHour.getCloseTime();

        // Dữ liệu lịch không đầy đủ
        if (openTime == null || closeTime == null) {
            return false;
        }

        return !currentTime.isBefore(openTime)
                && currentTime.isBefore(closeTime);
    }

    @Transactional
    public boolean isCurrentlyOpen(Long userId) {

        ProviderProfile provider = getOrganizationProvider(userId);

        // Provider phải đang ACTIVE
        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
            return false;
        }

        // Provider đang chủ động tạm đóng cửa
        if (!Boolean.TRUE.equals(provider.getIsOpen())) {
            return false;
        }

        // Cuối cùng kiểm tra lịch hoạt động
        return isWithinWorkingHours(userId);
    }

    @Transactional
    public boolean isAvailableForScheduledBooking(
                Long userId,
                LocalDateTime scheduledTime,
                Integer durationMinutes
    ) {

        ProviderProfile provider = getOrganizationProvider(userId);

        // Kiểm tra trạng thái Provider
        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
                return false;
        }

        // Provider chủ động tạm đóng cửa
        if (!Boolean.TRUE.equals(provider.getIsOpen())) {
                return false;
        }

        // Kiểm tra dữ liệu thời gian
        if (scheduledTime == null
                || durationMinutes == null
                || durationMinutes <= 0) {
                return false;
        }

        // Không cho đặt lịch trong quá khứ
        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Ho_Chi_Minh")
        );

        if (!scheduledTime.isAfter(now)) {
                return false;
        }

        LocalDateTime endTime =
                scheduledTime.plusMinutes(durationMinutes);

        // Phiên bản hiện tại: không cho lịch kéo dài qua ngày khác
        if (!scheduledTime.toLocalDate()
                .equals(endTime.toLocalDate())) {
                return false;
        }

        // Đảm bảo Provider có đủ lịch 7 ngày
        ensureDefaultWorkingHours(provider);

        // Lấy thứ trong tuần: Thứ 2 = 1, Chủ nhật = 7
        int dayOfWeek = scheduledTime.getDayOfWeek().getValue();

        ProviderWorkingHour workingHour =
                providerWorkingHourRepository
                        .findByProvider_ProfileIdAndDayOfWeek(
                                provider.getProfileId(),
                                dayOfWeek
                        )
                        .orElse(null);

        if (workingHour == null) {
                return false;
        }

        // Ngày nghỉ
        if (Boolean.TRUE.equals(workingHour.getIsClosed())) {
                return false;
        }

        LocalTime openTime = workingHour.getOpenTime();
        LocalTime closeTime = workingHour.getCloseTime();

        if (openTime == null || closeTime == null) {
                return false;
        }

        LocalTime start = scheduledTime.toLocalTime();
        LocalTime end = endTime.toLocalTime();

        // Toàn bộ thời gian dịch vụ phải nằm trong giờ hoạt động
        return !start.isBefore(openTime)
                && !end.isAfter(closeTime);
    }

    
        @Transactional
        public AvailableSlotsResponseDTO getAvailableSlots(
                Long userId,
                LocalDate date,
                Integer durationMinutes
        ) {
        if (date == null || durationMinutes == null || durationMinutes <= 0) {
                throw new IllegalArgumentException(
                        "Ngày hoặc thời lượng không hợp lệ"
                );
        }

        ProviderProfile provider = getOrganizationProvider(userId);

        List<String> availableSlots = new ArrayList<>();

        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Ho_Chi_Minh")
        );

        if (date.isBefore(now.toLocalDate())
                || !"ACTIVE".equalsIgnoreCase(provider.getStatus())
                || !Boolean.TRUE.equals(provider.getIsOpen())) {

                return new AvailableSlotsResponseDTO(
                        date, durationMinutes, availableSlots
                );
        }

        ensureDefaultWorkingHours(provider);

        ProviderWorkingHour workingHour =
                providerWorkingHourRepository
                        .findByProvider_ProfileIdAndDayOfWeek(
                                provider.getProfileId(),
                                date.getDayOfWeek().getValue()
                        )
                        .orElse(null);

        if (workingHour == null
                || Boolean.TRUE.equals(workingHour.getIsClosed())
                || workingHour.getOpenTime() == null
                || workingHour.getCloseTime() == null) {

                return new AvailableSlotsResponseDTO(
                        date, durationMinutes, availableSlots
                );
        }

        LocalTime openTime = workingHour.getOpenTime();
        LocalTime closeTime = workingHour.getCloseTime();

        for (int minute = 8 * 60; minute <= 23 * 60; minute += 30) {

                LocalTime startTime = LocalTime.of(
                        minute / 60,
                        minute % 60
                );

                LocalDateTime start = date.atTime(startTime);
                LocalDateTime end = start.plusMinutes(durationMinutes);

                if (!start.isAfter(now)
                        || !end.toLocalDate().equals(date)
                        || startTime.isBefore(openTime)
                        || end.toLocalTime().isAfter(closeTime)) {
                continue;
                }

                availableSlots.add(startTime.toString());
        }

        return new AvailableSlotsResponseDTO(
                date,
                durationMinutes,
                availableSlots
        );
        }


    /**
     * Đảm bảo provider luôn có đủ lịch 7 ngày.
     *
     * Ngày nào chưa tồn tại thì tạo mặc định 08:00 - 20:00.
     */
    private void ensureDefaultWorkingHours(ProviderProfile provider) {

        List<ProviderWorkingHour> existingHours =
                providerWorkingHourRepository
                        .findByProvider_ProfileIdOrderByDayOfWeekAsc(
                                provider.getProfileId()
                        );

        List<ProviderWorkingHour> newHours = new ArrayList<>();

        for (int day = 1; day <= 7; day++) {

            int currentDay = day;

            boolean exists = existingHours.stream()
                    .anyMatch(hour ->
                            hour.getDayOfWeek() != null
                                    && hour.getDayOfWeek() == currentDay
                    );

            if (!exists) {

                ProviderWorkingHour workingHour =
                        ProviderWorkingHour.builder()
                                .provider(provider)
                                .dayOfWeek(day)
                                .openTime(DEFAULT_OPEN_TIME)
                                .closeTime(DEFAULT_CLOSE_TIME)
                                .isClosed(false)
                                .build();

                newHours.add(workingHour);
            }
        }

        if (!newHours.isEmpty()) {
            providerWorkingHourRepository.saveAll(newHours);
        }
    }

    /**
     * Chỉ provider tập thể mới được sử dụng lịch hoạt động.
     */
    private ProviderProfile getOrganizationProvider(Long userId) {

        ProviderProfile provider = providerProfileRepository
                .findByUserId(userId)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Không tìm thấy hồ sơ nhà cung cấp"
                        )
                );

        if (!"ORGANIZATION".equalsIgnoreCase(
                provider.getProviderType()
        )) {
            throw new IllegalStateException(
                    "Lịch hoạt động chỉ áp dụng cho nhà cung cấp tập thể"
            );
        }

        return provider;
    }

    private void validateWorkingHour(
            ProviderWorkingHourRequestDTO item
    ) {

        if (item == null) {
            throw new IllegalArgumentException(
                    "Thông tin lịch hoạt động không hợp lệ"
            );
        }

        if (item.getDayOfWeek() == null
                || item.getDayOfWeek() < 1
                || item.getDayOfWeek() > 7) {

            throw new IllegalArgumentException(
                    "Ngày trong tuần phải từ 1 đến 7"
            );
        }

        if (item.getIsClosed() == null) {
            throw new IllegalArgumentException(
                    "Trạng thái ngày hoạt động không được để trống"
            );
        }

        // Ngày nghỉ thì không cần openTime / closeTime
        if (Boolean.TRUE.equals(item.getIsClosed())) {
            return;
        }

        if (item.getOpenTime() == null
                || item.getCloseTime() == null) {

            throw new IllegalArgumentException(
                    "Ngày hoạt động phải có giờ mở cửa và giờ đóng cửa"
            );
        }

        if (!item.getOpenTime().isBefore(item.getCloseTime())) {
            throw new IllegalArgumentException(
                    "Giờ mở cửa phải trước giờ đóng cửa"
            );
        }
    }

    /**
     * Chuyển Entity -> DTO.
     */
    private ProviderWorkingHourResponseDTO toResponseDTO(
            ProviderWorkingHour workingHour
    ) {

        return ProviderWorkingHourResponseDTO.builder()
                .workingHourId(workingHour.getWorkingHourId())
                .dayOfWeek(workingHour.getDayOfWeek())
                .openTime(workingHour.getOpenTime())
                .closeTime(workingHour.getCloseTime())
                .isClosed(workingHour.getIsClosed())
                .build();
    }
}