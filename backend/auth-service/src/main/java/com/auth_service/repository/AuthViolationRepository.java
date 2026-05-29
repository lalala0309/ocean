package com.auth_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.auth_service.entity.AuthViolation;

@Repository
public interface AuthViolationRepository
        extends JpaRepository<AuthViolation, Long> {
           /*
        * Tìm vi phạm thỏa cả 3 điều kiện:
        * - đúng user
        * - active = true (còn hiệu lực)
        * - unlockAt > now (chưa hết hạn khóa)
        */
        List<AuthViolation> findByUser_AuthIdAndIsActiveTrueAndUnlockAtAfter(
                Long userId, LocalDateTime now);
}