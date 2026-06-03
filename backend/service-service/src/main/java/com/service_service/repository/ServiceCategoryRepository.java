package com.service_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.ServiceCategory;

public interface ServiceCategoryRepository
        extends JpaRepository<ServiceCategory, Long> {
}
