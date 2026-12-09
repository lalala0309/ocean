package com.service_service.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.service_service.dto.MapPackageSearchDTO;
import com.service_service.dto.ServiceMinPriceDTO;
import com.service_service.entity.ServicePackage;

import jakarta.persistence.LockModeType;

public interface ServicePackageRepository extends JpaRepository<ServicePackage, Long> {

    List<ServicePackage> findByService_ServiceIdOrderByCreatedAtAsc(Long serviceId);

    void deleteByService_ServiceId(Long serviceId);

    List<ServicePackage> findByIsActiveTrue();

    List<ServicePackage> findByProviderIdAndIsActiveTrue(Long providerId);

    List<ServicePackage> findByProviderIdInAndIsActiveTrue(List<Long> providerIds);

    @Query("""
                SELECT DISTINCT p
                FROM ServicePackage p
                WHERE p.isActive = true
                AND p.providerId IN :providerIds
                ORDER BY p.createdAt DESC
            """)
    List<ServicePackage> findPublicPackagesByProviderIds(
            @Param("providerIds") List<Long> providerIds);

    @Query("""
                SELECT DISTINCT p
                FROM ServicePackage p
                LEFT JOIN p.service s
                LEFT JOIN s.category c
                LEFT JOIN c.parent parent
                WHERE p.isActive = true
                AND (
                    :categoryId IS NULL
                    OR c.categoryId = :categoryId
                    OR parent.categoryId = :categoryId
                )
                AND (
                    :keyword IS NULL
                    OR :keyword = ''
                    OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
                ORDER BY p.createdAt DESC
            """)
    List<ServicePackage> searchPublicPackages(
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId,
            Pageable pageable);


        @Query("""
                SELECT new com.service_service.dto.MapPackageSearchDTO(
                p.packageId,
                s.serviceId,
                c.provider,
                p.name,
                s.name,
                s.imageUrl,
                p.basePrice,
                c.categoryId
                )
                FROM ServicePackage p
                JOIN p.service s
                JOIN s.category c
                LEFT JOIN c.parent parent

                WHERE p.isActive = true
                AND s.isActive = true
                AND c.isActive = true

                AND (
                :serviceCategoryId IS NULL
                OR c.categoryId = :serviceCategoryId
                OR parent.categoryId = :serviceCategoryId
                )

                AND (
                :keyword IS NULL
                OR :keyword = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )

                AND (
                :minPrice IS NULL
                OR p.basePrice >= :minPrice
                )

                AND (
                :maxPrice IS NULL
                OR p.basePrice <= :maxPrice
                )
                """)
        List<MapPackageSearchDTO> findPackagesForMapSearch(
                @Param("serviceCategoryId") Long serviceCategoryId,
                @Param("minPrice") BigDecimal minPrice,
                @Param("maxPrice") BigDecimal maxPrice,
                @Param("keyword") String keyword
        );

    // AND giữa các từ, OR giữa các trường; cùng điều kiện như truy vấn cũ.
        @Query("""
                SELECT new com.service_service.dto.MapPackageSearchDTO(
                p.packageId,
                s.serviceId,
                c.provider,
                p.name,
                s.name,
                s.imageUrl,
                p.basePrice,
                c.categoryId
                )
                FROM ServicePackage p
                JOIN p.service s
                JOIN s.category c
                LEFT JOIN c.parent parent

                WHERE p.isActive = true
                AND s.isActive = true
                AND c.isActive = true

                AND (
                :serviceCategoryId IS NULL
                OR c.categoryId = :serviceCategoryId
                OR parent.categoryId = :serviceCategoryId
                )

                AND (
                :term1 IS NULL
                OR :term1 = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :term1, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :term1, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term1, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :term1, '%'))
                )

                AND (
                :term2 IS NULL
                OR :term2 = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :term2, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :term2, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term2, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :term2, '%'))
                )

                AND (
                :term3 IS NULL
                OR :term3 = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :term3, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :term3, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term3, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :term3, '%'))
                )

                AND (
                :term4 IS NULL
                OR :term4 = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :term4, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :term4, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term4, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :term4, '%'))
                )

                AND (
                :term5 IS NULL
                OR :term5 = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :term5, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :term5, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term5, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :term5, '%'))
                )

                AND (
                :term6 IS NULL
                OR :term6 = ''
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :term6, '%'))
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :term6, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :term6, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :term6, '%'))
                )

                AND (
                :minPrice IS NULL
                OR p.basePrice >= :minPrice
                )

                AND (
                :maxPrice IS NULL
                OR p.basePrice <= :maxPrice
                )
                """)
        List<MapPackageSearchDTO> findPackagesForMapSearchByTerms(
                @Param("serviceCategoryId") Long serviceCategoryId,
                @Param("minPrice") BigDecimal minPrice,
                @Param("maxPrice") BigDecimal maxPrice,
                @Param("term1") String term1,
                @Param("term2") String term2,
                @Param("term3") String term3,
                @Param("term4") String term4,
                @Param("term5") String term5,
                @Param("term6") String term6
        );



    @Query("""
                SELECT new com.service_service.dto.ServiceMinPriceDTO(
                    p.service.serviceId,
                    MIN(p.basePrice)
                )
                FROM ServicePackage p
                WHERE p.service.serviceId IN :serviceIds
                  AND p.isActive = true
                GROUP BY p.service.serviceId
            """)
    List<ServiceMinPriceDTO> findMinPriceByServiceIds(@Param("serviceIds") List<Long> serviceIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM ServicePackage p
            LEFT JOIN FETCH p.service
            WHERE p.packageId = :packageId
            """)
    Optional<ServicePackage> findByIdForUpdate(
            @Param("packageId") Long packageId);

        
        /**
         * Tìm gói dịch vụ công khai theo danh sách provider
         * đã đăng ký phục vụ khu vực khách chọn.
         *
         * Lọc khu vực ngay tại database, trước khi phân trang.
         *
         * Provider ID lấy từ ServiceCategory.provider,
         * không lấy từ ServicePackage.providerId.
         */
        @Query("""
        SELECT p
        FROM ServicePackage p
        JOIN p.service s
        JOIN s.category c
        LEFT JOIN c.parent parent

        WHERE p.isActive = true
        AND s.isActive = true
        AND c.isActive = true

        AND c.provider IN :providerIds

        AND (
                :categoryId IS NULL
                OR c.categoryId = :categoryId
                OR parent.categoryId = :categoryId
        )

        AND (
                :keyword IS NULL
                OR :keyword = ''
                OR LOWER(p.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
                OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )

        ORDER BY p.createdAt DESC
        """)
        List<ServicePackage> searchPublicPackagesByServiceArea(
                @Param("keyword") String keyword,
                @Param("categoryId") Long categoryId,
                @Param("providerIds") List<Long> providerIds,
                Pageable pageable
        );

        // =========================================================
        // LẤY GÓI DỊCH VỤ ĐANG HOẠT ĐỘNG THEO DANH SÁCH SERVICE ID
        // =========================================================

        @Query("""
                SELECT p
                FROM ServicePackage p
                JOIN FETCH p.service s
                WHERE s.serviceId IN :serviceIds
                AND p.isActive = true
                ORDER BY p.createdAt ASC
                """)
        List<ServicePackage> findActivePackagesByServiceIds(
                @Param("serviceIds") List<Long> serviceIds
        );

}
