package com.service_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.ServiceCategory;

public interface ServiceCategoryRepository extends JpaRepository<ServiceCategory, Long> {
    List<ServiceCategory> findByProviderAndIsActiveTrue(Long provider);

}
