package com.service_service.repository;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.service_service.dto.ServiceBookingCountDTO;
import com.service_service.dto.ServiceSearchSuggestionDTO;
import com.service_service.dto.admin.service.AdminServiceSearchDTO;
import com.service_service.entity.Service;

import jakarta.persistence.LockModeType;

public interface ServiceRepository extends JpaRepository<Service, Long> {

    List<Service> findByCategory_CategoryId(Long categoryId);

    List<Service> findByCategory_CategoryIdIn(List<Long> categoryIds);

    List<Service> findByServiceIdIn(List<Long> serviceIds);

    List<Service> findByCategory_Provider(Long providerId);

    /** Khóa dòng service khi cập nhật thống kê. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT s FROM Service s
            WHERE s.serviceId = :serviceId
            """)
    Optional<Service> findByIdForUpdate(@Param("serviceId") Long serviceId);

    @Query("""
            SELECT DISTINCT s
            FROM Service s
            JOIN ServicePackage p ON p.service = s
            JOIN ServicePackageDiscount d ON d.service = s OR d.servicePackage = p
            WHERE s.isActive = true
              AND p.isActive = true
              AND d.isActive = true
              AND d.startAt <= :now
              AND d.endAt >= :now
            """)
    List<Service> findServicesHavingEffectiveDiscount(
            @Param("now") LocalDateTime now);

    // Tìm kiếm dịch vụ cho admin, giữ nguyên điều kiện và phân trang.
    @Query(value = """
            SELECT new com.service_service.dto.admin.service.AdminServiceSearchDTO(
                s.serviceId, s.name, s.shortDescription, s.imageUrl,
                c.provider, c.categoryId, c.name,
                parent.categoryId, parent.name,
                MIN(p.basePrice), s.ratingAvg, s.ratingCount, s.bookingCount,
                s.createdAt
            )
            FROM Service s
            JOIN s.category c
            LEFT JOIN c.parent parent
            LEFT JOIN ServicePackage p ON p.service = s AND p.isActive = true
            WHERE (:serviceId IS NULL OR s.serviceId = :serviceId)
              AND (:nameKeyword IS NULL OR :nameKeyword = ''
                   OR LOWER(s.name) LIKE LOWER(CONCAT('%', :nameKeyword, '%')))
              AND (:parentCategoryId IS NULL OR parent.categoryId = :parentCategoryId)
              AND (:minRating IS NULL OR s.ratingAvg >= :minRating)
              AND (:filterByProvider = false OR c.provider IN :providerIds)
            GROUP BY s.serviceId, s.name, s.shortDescription, s.imageUrl,
                c.provider, c.categoryId, c.name, parent.categoryId, parent.name,
                s.ratingAvg, s.ratingCount, s.bookingCount, s.createdAt
            HAVING (:minPrice IS NULL OR MIN(p.basePrice) >= :minPrice)
               AND (:maxPrice IS NULL OR MIN(p.basePrice) <= :maxPrice)
            """, countQuery = """
            SELECT COUNT(DISTINCT s.serviceId)
            FROM Service s
            JOIN s.category c
            LEFT JOIN c.parent parent
            WHERE (:serviceId IS NULL OR s.serviceId = :serviceId)
              AND (:nameKeyword IS NULL OR :nameKeyword = ''
                   OR LOWER(s.name) LIKE LOWER(CONCAT('%', :nameKeyword, '%')))
              AND (:parentCategoryId IS NULL OR parent.categoryId = :parentCategoryId)
              AND (:minRating IS NULL OR s.ratingAvg >= :minRating)
              AND (:filterByProvider = false OR c.provider IN :providerIds)
              AND (:minPrice IS NULL OR (
                    SELECT MIN(p2.basePrice) FROM ServicePackage p2
                    WHERE p2.service = s AND p2.isActive = true
                  ) >= :minPrice)
              AND (:maxPrice IS NULL OR (
                    SELECT MIN(p3.basePrice) FROM ServicePackage p3
                    WHERE p3.service = s AND p3.isActive = true
                  ) <= :maxPrice)
            """)
    Page<AdminServiceSearchDTO> searchAdminServices(
            @Param("nameKeyword") String nameKeyword,
            @Param("serviceId") Long serviceId,
            @Param("parentCategoryId") Long parentCategoryId,
            @Param("minRating") BigDecimal minRating,
            @Param("minPrice") BigDecimal minPrice,
            @Param("maxPrice") BigDecimal maxPrice,
            @Param("providerIds") List<Long> providerIds,
            @Param("filterByProvider") boolean filterByProvider,
            Pageable pageable);

    // Thống kê dashboard admin (HoangTram).
    @Query("SELECT COUNT(s) FROM Service s WHERE s.isActive = true")
    long countActiveServices();

    @Query("SELECT SUM(s.ratingSum) FROM Service s")
    Long sumRatingSum();

    @Query("SELECT SUM(s.ratingCount) FROM Service s")
    Long sumRatingCount();

    // Dữ liệu nhẹ phục vụ gợi ý tìm kiếm (ThaoVy).
    @Query("""
            SELECT new com.service_service.dto.ServiceSearchSuggestionDTO(
                s.serviceId,
                c.provider,
                s.name,
                c.name
            )
            FROM Service s
            LEFT JOIN s.category c
            WHERE s.isActive = true
            ORDER BY s.serviceId ASC
            """)
    List<ServiceSearchSuggestionDTO> findSearchSuggestionSources();

    // Lấy lượt đặt dịch vụ hàng loạt cho tìm kiếm Map.
    @Query("""
            SELECT new com.service_service.dto.ServiceBookingCountDTO(
                s.serviceId,
                COALESCE(s.bookingCount, 0L)
            )
            FROM Service s
            WHERE s.serviceId IN :serviceIds
            """)
    List<ServiceBookingCountDTO> findBookingCountsByServiceIds(
            @Param("serviceIds") List<Long> serviceIds);

    // =====================================================
    // LẤY DỊCH VỤ PHỤC VỤ TÌM KIẾM THEO LÔ
    // =====================================================

    @Query("""
            SELECT s
            FROM Service s
            LEFT JOIN FETCH s.category c
            LEFT JOIN FETCH c.parent
            WHERE s.serviceId IN :serviceIds
            AND s.isActive = true
            ORDER BY s.serviceId ASC
            """)
    List<Service> findActiveSearchServicesByIds(
            @Param("serviceIds") List<Long> serviceIds);

    // =====================================================
    // DANH SÁCH DỊCH VỤ PHỤC VỤ TRANG HOME
    // =====================================================

    @Query("""
            SELECT s FROM Service s
            JOIN s.category c
            WHERE s.isActive = true
            AND c.isActive = true
            AND EXISTS (
                    SELECT p.packageId
                    FROM ServicePackage p
                    WHERE p.service = s
                    AND p.isActive = true
            )
            AND (
                    :discountOnly = false
                    OR EXISTS (
                    SELECT d
                    FROM ServicePackageDiscount d
                    LEFT JOIN d.servicePackage dp
                    WHERE d.isActive = true
                            AND d.startAt <= :now
                            AND d.endAt >= :now
                            AND (
                            d.service = s
                            OR (
                                    dp.service = s
                                    AND dp.isActive = true
                            )
                            )
                    )
            )
            ORDER BY s.bookingCount DESC, s.serviceId DESC
            """)
    List<Service> findHomeCandidates(
            @Param("discountOnly") boolean discountOnly,
            @Param("now") LocalDateTime now,
            Pageable pageable);

    // =====================================================
    // HOME - PHÂN TRANG DANH SÁCH DỊCH VỤ
    // =====================================================

    @Query("""
            SELECT s
            FROM Service s
            JOIN s.category c
            WHERE s.isActive = true
              AND c.isActive = true

              AND (
                  :popularOnly = false
                  OR COALESCE(s.bookingCount, 0L) > 0
              )

              AND EXISTS (
                  SELECT p.packageId
                  FROM ServicePackage p
                  WHERE p.service = s
                    AND p.isActive = true
              )

              AND (
                  :discountOnly = false
                  OR EXISTS (
                      SELECT d
                      FROM ServicePackageDiscount d
                      LEFT JOIN d.servicePackage dp
                      WHERE d.isActive = true
                        AND d.startAt <= :now
                        AND d.endAt >= :now
                        AND (
                            d.service = s
                            OR (
                                dp.service = s
                                AND dp.isActive = true
                            )
                        )
                  )
              )

              AND (
                  :afterId IS NULL

                  OR COALESCE(s.bookingCount, 0L) < :afterCount

                  OR (
                      COALESCE(s.bookingCount, 0L) = :afterCount
                      AND s.serviceId < :afterId
                  )
              )

            ORDER BY
                COALESCE(s.bookingCount, 0L) DESC,
                s.serviceId DESC
            """)
    List<Service> findPagedHomeCandidates(

            @Param("discountOnly") boolean discountOnly,

            @Param("popularOnly") boolean popularOnly,

            @Param("afterCount") Long afterCount,

            @Param("afterId") Long afterId,

            @Param("now") LocalDateTime now,

            Pageable pageable);

}
