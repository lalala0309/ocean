package com.provider_service.repository;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.provider_service.entity.ProviderRegistrationRequest;

public interface ProviderRegistrationRequestRepository
        extends JpaRepository<ProviderRegistrationRequest, Long> {

    List<ProviderRegistrationRequest> findByStatus(String status);

    boolean existsByShopNameAndStatusIn(
            String shopName,
            List<String> statuses);

    boolean existsByEmailAndStatusIn(
            String email,
            List<String> statuses);

    boolean existsByPhoneAndStatusIn(
            String phone,
            List<String> statuses);

    long countByStatus(String status);

    @Query("""
            SELECT r FROM ProviderRegistrationRequest r
            WHERE (:status IS NULL OR r.status = :status)
              AND (:keyword IS NULL
                   OR LOWER(CONCAT('hs', CAST(r.requestId AS string)))
                        LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(r.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(r.shopName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(r.email) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR r.phone LIKE CONCAT('%', :keyword, '%'))
            """)
    Page<ProviderRegistrationRequest> search(
            @Param("status") String status,
            @Param("keyword") String keyword,
            Pageable pageable);
}