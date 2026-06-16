package com.service_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.ServicePackage;

public interface ServicePackageRepository
        extends JpaRepository<ServicePackage, Long> {
    List<ServicePackage> findByService_ServiceIdOrderByCreatedAtAsc(Long serviceId);

    void deleteByService_ServiceId(Long serviceId);

    List<ServicePackage> findByIsActiveTrue();

    List<ServicePackage> findByProviderIdAndIsActiveTrue(Long providerId);

    List<ServicePackage> findByProviderIdInAndIsActiveTrue(
        List<Long> providerIds);

}
