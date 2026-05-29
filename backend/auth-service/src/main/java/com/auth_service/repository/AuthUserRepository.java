package com.auth_service.repository;

import com.auth_service.entity.AuthUser;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface AuthUserRepository
                extends JpaRepository<AuthUser, Long> {
        /**
         * Tìm user theo email
         * SELECT * FROM auth_user WHERE email = ?
         * Trả về Optional:
         * - Có user: trả về AuthUser
         * - Không có: trả về Optional.empty()
         */
        Optional<AuthUser> findByEmail(String email);

        /**
         * Kiểm tra email đã tồn tại chưa
         * */
        boolean existsByEmail(String email); 
}