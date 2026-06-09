package com.service_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.ServiceImage;

public interface ServiceImageRepository
        extends JpaRepository<ServiceImage, Long> {

    List<ServiceImage> findByService_ServiceIdOrderBySortOrderAsc(Long serviceId);
}
