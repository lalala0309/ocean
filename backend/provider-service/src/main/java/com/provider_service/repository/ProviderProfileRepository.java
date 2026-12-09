package com.provider_service.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.provider_service.dto.ProviderMapInfoDTO;
import com.provider_service.entity.ProviderProfile;

import jakarta.persistence.LockModeType;

public interface ProviderProfileRepository
        extends JpaRepository<ProviderProfile, Long> {

    boolean existsByShopName(String shopName);

    boolean existsByShopNameAndStatusIn(
            String shopName,
            List<String> statuses);

    Optional<ProviderProfile> findByUserId(Long userId);

    List<ProviderProfile> findByServiceCategoryIdAndStatus(
            Long serviceCategoryId,
            String status);

    long countByServiceCategoryIdAndStatus(
            Long serviceCategoryId,
            String status);

    @Query("""
            SELECT p.serviceCategoryId, COUNT(p)
            FROM ProviderProfile p
            WHERE p.status = 'ACTIVE'
              AND p.serviceCategoryId IN :categoryIds
            GROUP BY p.serviceCategoryId
            """)
    List<Object[]> countActiveByServiceCategoryIds(
            @Param("categoryIds") Collection<Long> categoryIds);

    List<ProviderProfile> findByUserIdIn(List<Long> userIds);

    List<ProviderProfile> findByProfileIdIn(List<Long> profileIds);

    List<ProviderProfile> findByProfileIdInAndStatus(
            List<Long> profileIds,
            String status);

    List<ProviderProfile> findByProfileIdInAndStatusNot(
            List<Long> profileIds,
            String status);

    List<ProviderProfile> findByStatus(String status);

    long countByStatus(String status);

    List<ProviderProfile> findByStatusAndServiceCategoryId(
            String status,
            Long serviceCategoryId);

    @Query("""
                SELECT p
                FROM ProviderProfile p
                WHERE p.status = 'ACTIVE'
                AND (
                    :keyword IS NULL
                    OR :keyword = ''
                    OR LOWER(p.shopName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                )
                ORDER BY p.ratingAvg DESC, p.createdAt DESC
            """)
    List<ProviderProfile> searchActiveProvidersByKeyword(
            @Param("keyword") String keyword,
            Pageable pageable);

    @Query("""
                SELECT p
                FROM ProviderProfile p
                WHERE p.profileId IN :profileIds
            """)
    List<ProviderProfile> findProvidersByIdsForGuestSearch(
            @Param("profileIds") Collection<Long> profileIds);

    @Query("""
            SELECT new com.provider_service.dto.ProviderMapInfoDTO(
                    p.profileId,
                    p.userId,
                    p.providerType,
                    p.shopName,
                    p.avatarUrl,
                    p.ratingAvg,
                    p.isOpen,
                    p.status,
                    CAST(FUNCTION('ST_Y', a.location) AS double),
                    CAST(FUNCTION('ST_X', a.location) AS double)
            )
            FROM ProviderProfile p
            LEFT JOIN ProviderAddress a
            ON a.provider.profileId = p.profileId
            AND a.isPrimary = true
            WHERE p.profileId IN :profileIds
            AND p.status = 'ACTIVE'
            """)
    List<ProviderMapInfoDTO> findMapInfoByProfileIds(
            @Param("profileIds") List<Long> profileIds);

    Optional<ProviderProfile> findByProfileId(Long profileId);

    List<ProviderProfile> findAllByProfileIdIn(
            Collection<Long> profileIds);

    /**
     * Khóa dòng provider khi cập nhật thống kê,
     * tránh hai request cập nhật cùng lúc làm mất dữ liệu.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM ProviderProfile p
            WHERE p.profileId = :profileId
            """)
    Optional<ProviderProfile> findByIdForUpdate(
            @Param("profileId") Long profileId);

    @Query("""
            SELECT p
            FROM ProviderProfile p
            WHERE p.serviceCategoryId = :categoryId
              AND p.status = 'ACTIVE'
              AND (
                    :type IS NULL
                    OR (:type = 'ORGANIZATION' AND p.providerType = 'ORGANIZATION')
                    OR (:type = 'INDIVIDUAL' AND p.providerType <> 'ORGANIZATION')
              )
              AND (
                    :keyword IS NULL
                    OR LOWER(p.shopName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                    OR p.userId IN :ownerIds
              )
            """)
    org.springframework.data.domain.Page<ProviderProfile> searchActiveByCategory(
            @Param("categoryId") Long categoryId,
            @Param("type") String type,
            @Param("keyword") String keyword,
            @Param("ownerIds") Collection<Long> ownerIds,
            Pageable pageable);

    /** Tìm chủ nhà cung cấp theo tên hoặc số điện thoại cửa hàng. */
    @Query("""
            SELECT p.userId FROM ProviderProfile p
            WHERE LOWER(p.shopName) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR p.phone LIKE CONCAT('%', :keyword, '%')
            """)
    List<Long> findUserIdsByShopKeyword(@Param("keyword") String keyword);
}
