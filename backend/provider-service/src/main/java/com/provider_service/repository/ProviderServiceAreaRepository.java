package com.provider_service.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.provider_service.entity.ProviderServiceArea;

@Repository
public interface ProviderServiceAreaRepository
        extends JpaRepository<ProviderServiceArea, Long> {

    List<ProviderServiceArea>
        findByProvider_ProfileIdOrderByProvinceCodeAscCommuneCodeAsc(
            Long providerId
        );

    boolean existsByProvider_ProfileIdAndProvinceCodeAndCommuneCodeAndIsActiveTrue(
            Long providerId,
            String provinceCode,
            String communeCode
    );

    boolean existsByProvider_ProfileIdAndIsActiveTrue(
            Long providerId
    );

    @Query("""
        SELECT DISTINCT a.provider.profileId
        FROM ProviderServiceArea a
        WHERE a.isActive = true
          AND a.provider.status = 'ACTIVE'
          AND (
              :provinceCode IS NULL
              OR a.provinceCode = :provinceCode
          )
          AND (
              :communeCode IS NULL
              OR a.communeCode = :communeCode
          )
    """)
    List<Long> findActiveProviderIdsByServiceArea(
            @Param("provinceCode") String provinceCode,
            @Param("communeCode") String communeCode
    );

    @Query("""
        SELECT DISTINCT a.provider.profileId
        FROM ProviderServiceArea a
        WHERE a.provider.profileId IN :providerIds
          AND a.isActive = true
          AND a.provinceCode = :provinceCode
          AND a.communeCode = :communeCode
          AND a.provider.status = 'ACTIVE'
    """)
    List<Long> findEligibleProviderIds(
            @Param("providerIds") Collection<Long> providerIds,
            @Param("provinceCode") String provinceCode,
            @Param("communeCode") String communeCode
    );


    // Tìm theo tỉnh/thành phố.
    @Query("""
        SELECT DISTINCT a.provider.profileId
        FROM ProviderServiceArea a
        WHERE a.isActive = true
        AND a.provider.status = 'ACTIVE'
        AND a.provinceCode = :provinceCode
    """)
    List<Long> findActiveProviderIdsByProvince(
            @Param("provinceCode") String provinceCode
    );

    // Tìm theo tỉnh/thành phố và phường/xã.
    @Query("""
        SELECT DISTINCT a.provider.profileId
        FROM ProviderServiceArea a
        WHERE a.isActive = true
        AND a.provider.status = 'ACTIVE'
        AND a.provinceCode = :provinceCode
        AND a.communeCode = :communeCode
    """)
    List<Long> findActiveProviderIdsByProvinceAndCommune(
            @Param("provinceCode") String provinceCode,
            @Param("communeCode") String communeCode
    );
}