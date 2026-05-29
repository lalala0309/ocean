package com.service_service.repository;

import com.service_service.entity.Service;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ServiceRepository
        extends JpaRepository<Service, Long> {
}