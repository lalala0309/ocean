package com.auth_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.auth_service.entity.AuthViolation;

@Repository
public interface AuthViolationRepository
        extends JpaRepository<AuthViolation, Long> {
}