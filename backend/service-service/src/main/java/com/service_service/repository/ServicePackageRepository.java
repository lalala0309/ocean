package com.service_service.repository;

import com.service_service.entity.ServicePackage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.math.BigDecimal;
import java.util.List;

public interface ServicePackageRepository
        extends JpaRepository<ServicePackage, Long> {
}