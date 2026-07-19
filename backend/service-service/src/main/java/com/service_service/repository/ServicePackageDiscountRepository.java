package com.service_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.service_service.entity.ServicePackageDiscount;
import com.service_service.enums.DiscountScope;

public interface ServicePackageDiscountRepository
        extends JpaRepository<ServicePackageDiscount, Long> {

    @Query("""
            SELECT d
            FROM ServicePackageDiscount d
            WHERE
                (
                    d.scope = :packageScope
                    AND d.servicePackage.packageId = :packageId
                )
                OR
                (
                    d.scope = :serviceScope
                    AND d.service.serviceId = :serviceId
                )
            ORDER BY d.createdAt DESC
            """)
    List<ServicePackageDiscount> findRelevantDiscounts(
            @Param("packageId") Long packageId,
            @Param("serviceId") Long serviceId,
            @Param("packageScope") DiscountScope packageScope,
            @Param("serviceScope") DiscountScope serviceScope);

    @Query("""
            SELECT d
            FROM ServicePackageDiscount d
            WHERE d.scope = :scope
              AND d.servicePackage.packageId = :packageId
              AND d.isActive = true
              AND d.startAt <= :now
              AND d.endAt >= :now
            ORDER BY d.createdAt DESC
            """)
    List<ServicePackageDiscount> findActivePackageDiscounts(
            @Param("packageId") Long packageId,
            @Param("now") LocalDateTime now,
            @Param("scope") DiscountScope scope);

    @Query("""
            SELECT d
            FROM ServicePackageDiscount d
            WHERE d.scope = :scope
              AND d.service.serviceId = :serviceId
              AND d.isActive = true
              AND d.startAt <= :now
              AND d.endAt >= :now
            ORDER BY d.createdAt DESC
            """)
    List<ServicePackageDiscount> findActiveServiceDiscounts(
            @Param("serviceId") Long serviceId,
            @Param("now") LocalDateTime now,
            @Param("scope") DiscountScope scope);

    List<ServicePackageDiscount> findByService_ServiceIdOrderByCreatedAtDesc(
            Long serviceId);
}
