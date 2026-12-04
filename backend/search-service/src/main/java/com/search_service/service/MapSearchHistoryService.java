package com.search_service.service;

import com.search_service.dto.MapAddressHistoryRequestDTO;
import com.search_service.dto.MapAddressHistoryResponseDTO;
import com.search_service.dto.MapServiceHistoryRequestDTO;
import com.search_service.dto.MapServiceHistoryResponseDTO;
import com.search_service.entity.MapAddressSearchHistory;
import com.search_service.entity.MapServiceSearchHistory;
import com.search_service.repository.MapAddressSearchHistoryRepository;
import com.search_service.repository.MapServiceSearchHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class MapSearchHistoryService {

    private static final Pattern DIACRITICS_PATTERN =
        Pattern.compile("\\p{M}+");

    private static final Pattern WHITESPACE_PATTERN =
            Pattern.compile("\\s+");

    private final MapServiceSearchHistoryRepository serviceHistoryRepository;
    private final MapAddressSearchHistoryRepository addressHistoryRepository;

    @Transactional
    public void saveServiceHistory(Long authId, MapServiceHistoryRequestDTO request) {
        requireAuthId(authId);
        if (request == null) {
            throw new IllegalArgumentException("Thiếu thông tin tìm kiếm.");
        }

        String keyword = trimToNull(request.keyword());
        Long categoryId = request.categoryId();

        if (categoryId == null && keyword == null) {
            throw new IllegalArgumentException("Cần có từ khóa hoặc danh mục dịch vụ.");
        }
        if (categoryId != null && categoryId <= 0) {
            throw new IllegalArgumentException("Danh mục dịch vụ không hợp lệ.");
        }

        String categoryName = trimToNull(request.categoryName());
        if (keyword != null && keyword.length() > 255) {
            throw new IllegalArgumentException("Từ khóa quá dài.");
        }
        if (categoryName != null && categoryName.length() > 255) {
            throw new IllegalArgumentException("Tên danh mục quá dài.");
        }

        String identity = categoryId != null
                ? "CATEGORY:" + categoryId
                : "KEYWORD:" + normalize(keyword);
        String searchKey = sha256(identity);

        int resultCount = request.resultCount() == null ? 0 : request.resultCount();
        if (resultCount < 0) {
            throw new IllegalArgumentException("Số kết quả không hợp lệ.");
        }

        serviceHistoryRepository.upsertSearch(
                authId, keyword, categoryId, categoryName, searchKey, resultCount
        );
    }

    @Transactional(readOnly = true)
    public List<MapServiceHistoryResponseDTO> getRecentServices(Long authId) {
        requireAuthId(authId);
        return serviceHistoryRepository
                .findTop5ByAuthIdOrderByLastSearchedAtDescHistoryIdDesc(authId)
                .stream()
                .map(this::toServiceResponse)
                .toList();
    }

    @Transactional
    public void deleteServiceHistory(Long authId, Long historyId) {
        requireAuthId(authId);
        requireHistoryId(historyId);
        serviceHistoryRepository.deleteOwnedHistory(authId, historyId);
    }

    @Transactional
    public void clearServiceHistory(Long authId) {
        requireAuthId(authId);
        serviceHistoryRepository.deleteAllOwnedHistory(authId);
    }

    @Transactional
    public void saveAddressHistory(Long authId, MapAddressHistoryRequestDTO request) {
        requireAuthId(authId);
        if (request == null) {
            throw new IllegalArgumentException("Thiếu thông tin địa chỉ.");
        }

        String formattedAddress = trimToNull(request.formattedAddress());
        if (formattedAddress == null || formattedAddress.length() > 500) {
            throw new IllegalArgumentException("Địa chỉ không hợp lệ.");
        }

        String placeId = trimToNull(request.placeId());
        if (placeId != null && placeId.length() > 255) {
            throw new IllegalArgumentException("Mã địa điểm quá dài.");
        }

        Double latitude = request.latitude();
        Double longitude = request.longitude();
        if (latitude == null || longitude == null
                || !Double.isFinite(latitude) || !Double.isFinite(longitude)
                || latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180) {
            throw new IllegalArgumentException("Tọa độ địa chỉ không hợp lệ.");
        }

        BigDecimal safeLatitude = BigDecimal.valueOf(latitude)
                .setScale(7, RoundingMode.HALF_UP);
        BigDecimal safeLongitude = BigDecimal.valueOf(longitude)
                .setScale(7, RoundingMode.HALF_UP);

        String identity = placeId != null
                ? "PLACE:" + placeId
                : "COORD:" + safeLatitude.toPlainString()
                  + ":" + safeLongitude.toPlainString();
        String locationKey = sha256(identity);

        addressHistoryRepository.upsertAddress(
                authId, formattedAddress, placeId,
                safeLatitude, safeLongitude, locationKey
        );
    }

    @Transactional(readOnly = true)
    public List<MapAddressHistoryResponseDTO> getRecentAddresses(Long authId) {
        requireAuthId(authId);
        return addressHistoryRepository
                .findTop3ByAuthIdOrderByLastSelectedAtDescHistoryIdDesc(authId)
                .stream()
                .map(this::toAddressResponse)
                .toList();
    }

    @Transactional
    public void deleteAddressHistory(Long authId, Long historyId) {
        requireAuthId(authId);
        requireHistoryId(historyId);
        addressHistoryRepository.deleteOwnedHistory(authId, historyId);
    }

    @Transactional
    public void clearAddressHistory(Long authId) {
        requireAuthId(authId);
        addressHistoryRepository.deleteAllOwnedHistory(authId);
    }

    private MapServiceHistoryResponseDTO toServiceResponse(MapServiceSearchHistory item) {
        return new MapServiceHistoryResponseDTO(
                item.getHistoryId(),
                item.getKeyword(),
                item.getCategoryId(),
                item.getCategoryName(),
                item.getResultCount(),
                item.getSearchCount(),
                item.getLastSearchedAt()
        );
    }

    private MapAddressHistoryResponseDTO toAddressResponse(MapAddressSearchHistory item) {
        return new MapAddressHistoryResponseDTO(
                item.getHistoryId(),
                item.getFormattedAddress(),
                item.getPlaceId(),
                item.getLatitude().doubleValue(),
                item.getLongitude().doubleValue(),
                item.getSelectedCount(),
                item.getLastSelectedAt()
        );
    }

    private void requireAuthId(Long authId) {
        if (authId == null || authId <= 0) {
            throw new IllegalArgumentException("Tài khoản không hợp lệ.");
        }
    }

    private void requireHistoryId(Long historyId) {
        if (historyId == null || historyId <= 0) {
            throw new IllegalArgumentException("ID lịch sử không hợp lệ.");
        }
    }

    private String trimToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String normalize(String value) {

        String text = Normalizer.normalize(
                value,
                Normalizer.Form.NFD
        );

        text = DIACRITICS_PATTERN
                .matcher(text)
                .replaceAll("");

        text = text
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT)
                .trim();

        return WHITESPACE_PATTERN
                .matcher(text)
                .replaceAll(" ");
    }

    private String sha256(String text) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(text.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("Không hỗ trợ SHA-256.", exception);
        }
    }
}
