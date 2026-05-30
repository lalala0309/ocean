package com.service_service.repository;

import com.service_service.entity.ServicePackageDiscount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ServicePackageDiscountRepository
        extends JpaRepository<ServicePackageDiscount, Long> {
}