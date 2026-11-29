package com.service_service.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.service_service.dto.admin.service.AdminServiceSearchDTO;
import com.service_service.entity.Service;
import com.service_service.dto.ServiceSearchSuggestionDTO;
import com.service_service.dto.ServiceBookingCountDTO;
import jakarta.persistence.LockModeType;

public interface ServiceRepository extends JpaRepository<Service, Long> {

    List<Service> findByCategory_CategoryId(Long categoryId);

    List<Service> findByCategory_CategoryIdIn(List<Long> categoryIds);

    List<Service> findByServiceIdIn(List<Long> serviceIds);

    List<Service> findByCategory_Provider(Long providerId);

    /**
     * Khóa dòng service trong lúc cập nhật thống kê,
     * tránh hai request cập nhật cùng lúc làm mất dữ liệu.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT s
            FROM Service s
            WHERE s.serviceId = :serviceId
            """)
    Optional<Service> findByIdForUpdate(
            @Param("serviceId") Long serviceId);

    @Query("""
            SELECT DISTINCT s
            FROM Service s
            JOIN ServicePackage p
                ON p.service = s
            JOIN ServicePackageDiscount d
                ON d.service = s
                OR d.servicePackage = p
            WHERE s.isActive = true
              AND p.isActive = true
              AND d.isActive = true
              AND d.startAt <= CURRENT_TIMESTAMP
              AND d.endAt >= CURRENT_TIMESTAMP
            """)
    List<Service> findServicesHavingEffectiveDiscount();

    @Query(value = """
            SELECT new com.service_service.dto.admin.service.AdminServiceSearchDTO(
                s.serviceId,
                s.name,
                s.shortDescription,
                s.imageUrl,

                c.provider,

                c.categoryId,
                c.name,

                parent.categoryId,
                parent.name,

                MIN(p.basePrice),

                s.ratingAvg,
                s.ratingCount,
                s.bookingCount,

                s.createdAt
            )

            FROM Service s

            JOIN s.category c

            LEFT JOIN c.parent parent

            LEFT JOIN ServicePackage p
                ON p.service = s
                AND p.isActive = true

            WHERE
                (
                    :serviceId IS NULL
                    OR s.serviceId = :serviceId
                )

                AND
                (
                    :nameKeyword IS NULL
                    OR :nameKeyword = ''
                    OR LOWER(s.name)
                        LIKE LOWER(CONCAT('%', :nameKeyword, '%'))
                )

                AND
                (
                    :parentCategoryId IS NULL
                    OR parent.categoryId = :parentCategoryId
                )

                AND
                (
                    :minRating IS NULL
                    OR s.ratingAvg >= :minRating
                )

                AND
                (
                    :filterByProvider = false
                    OR c.provider IN :providerIds
                )

            GROUP BY
                s.serviceId,
                s.name,
                s.shortDescription,
                s.imageUrl,

                c.provider,

                c.categoryId,
                c.name,

                parent.categoryId,
                parent.name,

                s.ratingAvg,
                s.ratingCount,
                s.bookingCount,

                s.createdAt

            HAVING
                (
                    :minPrice IS NULL
                    OR MIN(p.basePrice) >= :minPrice
                )

                AND
                (
                    :maxPrice IS NULL
                    OR MIN(p.basePrice) <= :maxPrice
                )
            """,

            countQuery = """
                    SELECT COUNT(DISTINCT s.serviceId)

                    FROM Service s

                    JOIN s.category c

                    LEFT JOIN c.parent parent

                    WHERE
                        (
                            :serviceId IS NULL
                            OR s.serviceId = :serviceId
                        )

                        AND
                        (
                            :nameKeyword IS NULL
                            OR :nameKeyword = ''
                            OR LOWER(s.name)
                                LIKE LOWER(CONCAT('%', :nameKeyword, '%'))
                        )

                        AND
                        (
                            :parentCategoryId IS NULL
                            OR parent.categoryId = :parentCategoryId
                        )

                        AND
                        (
                            :minRating IS NULL
                            OR s.ratingAvg >= :minRating
                        )

                        AND
                        (
                            :filterByProvider = false
                            OR c.provider IN :providerIds
                        )

                        AND
                        (
                            :minPrice IS NULL
                            OR (
                                SELECT MIN(p2.basePrice)
                                FROM ServicePackage p2
                                WHERE p2.service = s
                                  AND p2.isActive = true
                            ) >= :minPrice
                        )

                        AND
                        (
                            :maxPrice IS NULL
                            OR (
                                SELECT MIN(p3.basePrice)
                                FROM ServicePackage p3
                                WHERE p3.service = s
                                  AND p3.isActive = true
                            ) <= :maxPrice
                        )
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


    // =========================================================
    // DỮ LIỆU NHẸ PHỤC VỤ GỢI Ý TÌM KIẾM
    // =========================================================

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

    // =========================================================
    // LẤY LƯỢT ĐẶT DỊCH VỤ PHỤC VỤ TÌM KIẾM MAP
    // =========================================================

    @Query("""
            SELECT new com.service_service.dto.ServiceBookingCountDTO(
                s.serviceId,
                COALESCE(s.bookingCount, 0L)
            )
            FROM Service s
            WHERE s.serviceId IN :serviceIds
            """)
    List<ServiceBookingCountDTO> findBookingCountsByServiceIds(

            @Param("serviceIds") List<Long> serviceIds

    );
}
