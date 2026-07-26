package com.provider_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.provider_service.dto.ProviderSearchItemDTO;
import com.provider_service.entity.ProviderAddress;

@Repository
public interface ProviderAddressRepository
        extends JpaRepository<ProviderAddress, Long> {

    Optional<ProviderAddress> findByProvider_ProfileIdAndIsPrimaryTrue(
            Long profileId);

    @Query("""
            SELECT DISTINCT new com.provider_service.dto.ProviderSearchItemDTO(
                p.profileId,
                p.userId,
                p.serviceCategoryId,
                p.shopName,
                p.description,
                p.avatarUrl,
                p.coverUrl,
                p.phone,
                p.status,
                p.isOpen,
                p.ratingAvg,
                p.ratingCount,
                a.provinceCode,
                a.communeCode,
                a.addressText
            )
            FROM ProviderAddress a
            JOIN a.provider p
            WHERE p.status = 'ACTIVE'
              AND p.isOpen = true
              AND a.isPrimary = true
              AND (:provinceCode IS NULL
                   OR :provinceCode = ''
                   OR a.provinceCode = :provinceCode)
              AND (:communeCode IS NULL
                   OR :communeCode = ''
                   OR a.communeCode = :communeCode)
            """)
    List<ProviderSearchItemDTO> searchProvidersByLocation(
            @Param("provinceCode") String provinceCode,
            @Param("communeCode") String communeCode);

    @Query("""
            SELECT new com.provider_service.dto.ProviderSearchItemDTO(
                p.profileId,
                p.userId,
                p.serviceCategoryId,
                p.shopName,
                p.description,
                p.avatarUrl,
                p.coverUrl,
                p.phone,
                p.status,
                p.isOpen,
                p.ratingAvg,
                p.ratingCount,
                a.provinceCode,
                a.communeCode,
                a.addressText
            )
            FROM ProviderAddress a
            JOIN a.provider p
            WHERE p.profileId IN :ids
              AND p.status <> 'BANNED'
              AND a.isPrimary = true
            """)
    List<ProviderSearchItemDTO> findProviderSearchItemsByIds(
            @Param("ids") List<Long> ids);

    Optional<ProviderAddress> findFirstByProvider_ProfileIdAndIsPrimaryTrue(
            Long profileId);

    List<ProviderAddress> findByProvider_ProfileIdInAndIsPrimaryTrue(
            Collection<Long> profileIds);
}
