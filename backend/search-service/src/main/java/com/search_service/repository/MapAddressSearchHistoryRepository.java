package com.search_service.repository;

import com.search_service.entity.MapAddressSearchHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface MapAddressSearchHistoryRepository
        extends JpaRepository<MapAddressSearchHistory, Long> {

    List<MapAddressSearchHistory> findTop3ByAuthIdOrderByLastSelectedAtDescHistoryIdDesc(
            Long authId
    );

    @Modifying
    @Query(value = """
            INSERT INTO search_map_address_history (
                auth_id, formatted_address, place_id, latitude, longitude,
                location_key, selected_count, created_at, last_selected_at
            ) VALUES (
                :authId, :formattedAddress, :placeId, :latitude, :longitude,
                :locationKey, 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)
            )
            ON DUPLICATE KEY UPDATE
                formatted_address = VALUES(formatted_address),
                place_id = VALUES(place_id),
                latitude = VALUES(latitude),
                longitude = VALUES(longitude),
                selected_count = selected_count + 1,
                last_selected_at = UTC_TIMESTAMP(6)
            """, nativeQuery = true)
    int upsertAddress(
            @Param("authId") Long authId,
            @Param("formattedAddress") String formattedAddress,
            @Param("placeId") String placeId,
            @Param("latitude") BigDecimal latitude,
            @Param("longitude") BigDecimal longitude,
            @Param("locationKey") String locationKey
    );

    @Modifying
    @Query(value = """
            DELETE FROM search_map_address_history
            WHERE history_id = :historyId AND auth_id = :authId
            """, nativeQuery = true)
    int deleteOwnedHistory(
            @Param("authId") Long authId,
            @Param("historyId") Long historyId
    );

    @Modifying
    @Query(value = """
            DELETE FROM search_map_address_history WHERE auth_id = :authId
            """, nativeQuery = true)
    int deleteAllOwnedHistory(@Param("authId") Long authId);
}
