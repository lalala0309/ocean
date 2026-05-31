package com.auth_service.security.userdetails;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import com.auth_service.entity.AuthUser;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final AuthUserRepository repository;

    /**
     * Hàm này được Spring Security gọi khi login
     * Input: username (nhưng database dùng email)
     * Output: UserDetails (dữ liệu user cho Spring Security)
     */
    @Override
    public UserDetails loadUserByUsername(String email)
            throws UsernameNotFoundException {

        /**
         * Tìm user trong database theo email
         */
        AuthUser user = repository.findByEmailWithRole(email)
        .orElseThrow(() -> new UsernameNotFoundException("User not found: " + email));

        /**
         * Nếu tìm thấy user:
         * - chuyển từ entity (AuthUser)
         * - sang UserDetails (CustomUserDetails)
         * để Spring Security sử dụng
         */
        return new CustomUserDetails(user);
    }
}