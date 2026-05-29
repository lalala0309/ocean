package com.service_service.repository;

import com.service_service.entity.ServiceCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ServiceCategoryRepository
        extends JpaRepository<ServiceCategory, Long> {
}