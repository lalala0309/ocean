package com.service_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.service_service.entity.Service;

public interface ServiceRepository extends JpaRepository<Service, Long> {

    List<Service> findByCategory_CategoryId(Long categoryId);

    List<Service> findByCategory_CategoryIdIn(List<Long> categoryIds);

    List<Service> findByServiceIdIn(List<Long> serviceIds);

    List<Service> findByCategory_Provider(Long providerId);
}
