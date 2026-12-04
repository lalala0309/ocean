package com.provider_service.service;

import java.util.ArrayList;
import java.util.List;
import java.util.HashSet;
import java.util.Set;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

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

    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    // Tính currentOpen cho nhiều provider bằng 1 query lịch thay vì ~5 query mỗi provider.
    // Provider không phải ORGANIZATION: không có trong kết quả (tương đương null).
    @Transactional
    public Map<Long, Boolean> getCurrentOpenByProfiles(
            Collection<ProviderProfile> profiles) {

        Map<Long, Boolean> result = new HashMap<>();
        List<ProviderProfile> candidates = new ArrayList<>();

        for (ProviderProfile profile : profiles) {

            if (!"ORGANIZATION".equalsIgnoreCase(profile.getProviderType())) {
                continue;
            }

            if (!"ACTIVE".equalsIgnoreCase(profile.getStatus())
                    || !Boolean.TRUE.equals(profile.getIsOpen())) {
                result.put(profile.getProfileId(), false);
            } else {
                candidates.add(profile);
            }
        }

        if (candidates.isEmpty()) {
            return result;
        }

        Map<Long, List<ProviderWorkingHour>> hoursByProvider =
                providerWorkingHourRepository
                        .findAllByProviderProfileIds(
                                candidates.stream()
                                        .map(ProviderProfile::getProfileId)
                                        .toList())
                        .stream()
                        .collect(Collectors.groupingBy(
                                hour -> hour.getProvider().getProfileId()));

        ZonedDateTime now = ZonedDateTime.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        int currentDay = now.getDayOfWeek().getValue();
        LocalTime currentTime = now.toLocalTime();

        for (ProviderProfile profile : candidates) {

            List<ProviderWorkingHour> hours =
                    hoursByProvider.getOrDefault(profile.getProfileId(), List.of());

            long dayCount = hours.stream()
                    .map(ProviderWorkingHour::getDayOfWeek)
                    .filter(Objects::nonNull)
                    .filter(day -> day >= 1 && day <= 7)
                    .distinct()
                    .count();

            // Thiếu lịch: dùng đúng luồng cũ (tự tạo lịch mặc định rồi kiểm tra)
            if (dayCount < 7) {
                result.put(profile.getProfileId(),
                        isWithinWorkingHours(profile.getUserId()));
                continue;
            }

            ProviderWorkingHour today = hours.stream()
                    .filter(hour -> hour.getDayOfWeek() != null
                            && hour.getDayOfWeek() == currentDay)
                    .findFirst()
                    .orElse(null);

            result.put(profile.getProfileId(), isOpenAt(today, currentTime));
        }

        return result;
    }

    private boolean isOpenAt(ProviderWorkingHour workingHour, LocalTime currentTime) {

        if (workingHour == null
                || Boolean.TRUE.equals(workingHour.getIsClosed())) {
            return false;
        }

        LocalTime openTime = workingHour.getOpenTime();
        LocalTime closeTime = workingHour.getCloseTime();

        if (openTime == null || closeTime == null) {
            return false;
        }

        return !currentTime.isBefore(openTime)
                && currentTime.isBefore(closeTime);
    }


        @Transactional
        public boolean isAvailableForScheduledBooking(
                Long userId,
                LocalDateTime scheduledTime,
                Integer durationMinutes) {

        ProviderProfile provider = getOrganizationProvider(userId);

        // 1. Provider phải đang hoạt động trên hệ thống.
        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
                return false;
        }

        // KHÔNG kiểm tra provider.getIsOpen() ở đây.
        // isOpen chỉ dùng để chặn đặt ngay.

        // 2. Kiểm tra thời gian và thời lượng.
        if (scheduledTime == null
                || durationMinutes == null
                || durationMinutes <= 0) {
                return false;
        }

        // 3. Thời gian đặt phải ở tương lai.
        LocalDateTime now = LocalDateTime.now(
                ZoneId.of("Asia/Ho_Chi_Minh")
        );

        if (!scheduledTime.isAfter(now)) {
                return false;
        }

        // 4. Tính thời gian kết thúc dịch vụ.
        LocalDateTime endTime =
                scheduledTime.plusMinutes(durationMinutes);

        // Không cho phép lịch kéo dài sang ngày khác.
        if (!scheduledTime.toLocalDate()
                .equals(endTime.toLocalDate())) {
                return false;
        }

        // 5. Đảm bảo có lịch làm việc cho 7 ngày.
        ensureDefaultWorkingHours(provider);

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

        // 6. Không nhận lịch vào ngày nghỉ.
        if (Boolean.TRUE.equals(workingHour.getIsClosed())) {
                return false;
        }

        LocalTime openTime = workingHour.getOpenTime();
        LocalTime closeTime = workingHour.getCloseTime();

        if (openTime == null || closeTime == null) {
                return false;
        }

        // 7. Toàn bộ thời lượng dịch vụ phải nằm trong giờ làm việc.
        LocalTime start = scheduledTime.toLocalTime();
        LocalTime end = endTime.toLocalTime();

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
                || !"ACTIVE".equalsIgnoreCase(provider.getStatus())) {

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