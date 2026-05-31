package com.service_service.repository;

import com.service_service.entity.ServicePackageImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ServicePackageImageRepository
        extends JpaRepository<ServicePackageImage, Long> {
}