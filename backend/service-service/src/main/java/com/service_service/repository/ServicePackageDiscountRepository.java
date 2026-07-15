package com.service_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.service_service.entity.ServicePackageDiscount;

public interface ServicePackageDiscountRepository
        extends JpaRepository<ServicePackageDiscount, Long> {

    /*
     * Lấy toàn bộ giảm giá liên quan đến một package:
     *
     * - giảm riêng của package;
     * - giảm toàn service chứa package đó.
     */
    @Query("""
            SELECT d
            FROM ServicePackageDiscount d
            WHERE
                (
                    d.scope = com.service_service.entity.DiscountScope.PACKAGE
                    AND d.servicePackage.packageId = :packageId
                )
                OR
                (
                    d.scope = com.service_service.entity.DiscountScope.SERVICE
                    AND d.service.serviceId = :serviceId
                )
            ORDER BY d.createdAt DESC
            """)
    List<ServicePackageDiscount> findRelevantDiscounts(
            @Param("packageId") Long packageId,
            @Param("serviceId") Long serviceId);

    /*
     * Lấy giảm giá đang hiệu lực riêng của package.
     */
    @Query("""
            SELECT d
            FROM ServicePackageDiscount d
            WHERE d.scope = com.service_service.entity.DiscountScope.PACKAGE
              AND d.servicePackage.packageId = :packageId
              AND d.isActive = true
              AND d.startAt <= :now
              AND d.endAt >= :now
            ORDER BY d.createdAt DESC
            """)
    List<ServicePackageDiscount> findActivePackageDiscounts(
            @Param("packageId") Long packageId,
            @Param("now") LocalDateTime now);

    /*
     * Lấy giảm giá đang hiệu lực áp dụng toàn service.
     */
    @Query("""
            SELECT d
            FROM ServicePackageDiscount d
            WHERE d.scope = com.service_service.entity.DiscountScope.SERVICE
              AND d.service.serviceId = :serviceId
              AND d.isActive = true
              AND d.startAt <= :now
              AND d.endAt >= :now
            ORDER BY d.createdAt DESC
            """)
    List<ServicePackageDiscount> findActiveServiceDiscounts(
            @Param("serviceId") Long serviceId,
            @Param("now") LocalDateTime now);

    /*
     * Lấy danh sách giảm giá do một service quản lý.
     */
    List<ServicePackageDiscount> findByService_ServiceIdOrderByCreatedAtDesc(
            Long serviceId);
}
