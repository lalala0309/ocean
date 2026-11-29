
package com.auth_service.repository;

import com.auth_service.entity.CustomerDeletionOperation;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerDeletionOperationRepository
        extends JpaRepository<CustomerDeletionOperation, String> {

    long countByCustomerId(Long customerId);
}
