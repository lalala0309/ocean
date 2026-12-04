package com.provider_service.repository;

import java.util.List;
import java.util.Optional;
import java.util.Collection;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.provider_service.entity.ProviderWorkingHour;

@Repository
public interface ProviderWorkingHourRepository
        extends JpaRepository<ProviderWorkingHour, Long> {

    /**
     * Lấy toàn bộ lịch hoạt động của một provider,
     * sắp xếp từ Thứ 2 đến Chủ nhật.
     */
    List<ProviderWorkingHour>
            findByProvider_ProfileIdOrderByDayOfWeekAsc(
                    Long profileId
            );

    /**
     * Lấy lịch hoạt động của provider theo một ngày cụ thể.
     */
    Optional<ProviderWorkingHour>
            findByProvider_ProfileIdAndDayOfWeek(
                    Long profileId,
                    Integer dayOfWeek
            );

    // PERFORMANCE OPTIMIZATION - BATCH QUERY
    @Query("""
            SELECT h
            FROM ProviderWorkingHour h
            JOIN FETCH h.provider p
            WHERE p.profileId IN :providerIds
            """)
    List<ProviderWorkingHour> findAllByProviderProfileIds(
            @Param("providerIds") Collection<Long> providerIds);
}