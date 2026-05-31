package com.provider_service.repository;

import com.service_service.entity.ServiceCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import com.provider_service.entity.ProviderEmployee;
import org.springframework.stereotype.Repository;

@Repository
public interface ProviderEmployeeRepository
                extends JpaRepository<ProviderEmployee, Long> {
}