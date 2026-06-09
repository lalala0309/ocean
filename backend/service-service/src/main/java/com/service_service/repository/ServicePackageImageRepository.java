package com.service_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.ServicePackageImage;

public interface ServicePackageImageRepository
        extends JpaRepository<ServicePackageImage, Long> {
}
