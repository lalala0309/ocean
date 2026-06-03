package com.service_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.ServicePackageDiscount;

public interface ServicePackageDiscountRepository
        extends JpaRepository<ServicePackageDiscount, Long> {
}
