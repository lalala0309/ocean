
package com.search_service.config;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.search_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
            // REST API sử dụng JWT, không dùng CSRF token
            .csrf(csrf -> csrf.disable())

            // Giữ CORS do API Gateway quản lý
            .cors(cors -> cors.disable())

            // Không tạo HTTP Session
            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // Preflight request
                .requestMatchers(
                    HttpMethod.OPTIONS,
                    "/**"
                ).permitAll()

                // ========================================
                // LỊCH SỬ TÌM KIẾM - BẮT BUỘC ĐĂNG NHẬP
                // ========================================

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/search/history"
                ).authenticated()

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/search/history"
                ).authenticated()

                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/search/history/*"
                ).authenticated()

                // ========================================
                // LỊCH SỬ TÌM KIẾM TRÊN BẢN ĐỒ
                // Bắt buộc đăng nhập
                // ========================================

                .requestMatchers(
                    "/api/search/map/history",
                    "/api/search/map/history/**"
                ).authenticated()

                // ========================================
                // API TÌM KIẾM CÔNG KHAI
                // ========================================
                
                .requestMatchers(
                    "/api/search/**"
                ).permitAll()

                // Giữ hành vi hiện tại của các API khác
                .anyRequest().permitAll()
            )

            // Trả về 401 khi chưa xác thực
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint(
                    (request, response, exception) -> {
                        response.setStatus(
                            HttpStatus.UNAUTHORIZED.value()
                        );
                        response.setContentType(
                            "application/json;charset=UTF-8"
                        );
                        response.getWriter().write(
                            "{\"message\":\"Vui lòng đăng nhập để tiếp tục.\"}"
                        );
                    }
                )
            )

            // Đọc và xác thực JWT trước filter đăng nhập
            .addFilterBefore(
                new JwtAuthenticationFilter(jwtService),
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
