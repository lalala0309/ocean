package com.service_service.repository;

import java.util.List;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.service_service.entity.ServicePackage;

public interface ServicePackageRepository extends JpaRepository<ServicePackage, Long> {

    List<ServicePackage> findByService_ServiceIdOrderByCreatedAtAsc(Long serviceId);

    void deleteByService_ServiceId(Long serviceId);

    List<ServicePackage> findByIsActiveTrue();

    List<ServicePackage> findByProviderIdAndIsActiveTrue(Long providerId);

    List<ServicePackage> findByProviderIdInAndIsActiveTrue(List<Long> providerIds);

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
            OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%'))

            OR LOWER(s.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(s.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(s.shortDescription) LIKE LOWER(CONCAT('%', :keyword, '%'))

            OR LOWER(c.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(c.description) LIKE LOWER(CONCAT('%', :keyword, '%'))

            OR LOWER(parent.name) LIKE LOWER(CONCAT('%', :keyword, '%'))
            OR LOWER(parent.description) LIKE LOWER(CONCAT('%', :keyword, '%'))
        )
        ORDER BY p.createdAt DESC
    """)
    List<ServicePackage> searchPublicPackages(
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId,
            Pageable pageable
    );
}