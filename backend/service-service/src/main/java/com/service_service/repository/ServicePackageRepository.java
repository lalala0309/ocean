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

}
