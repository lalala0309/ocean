
package com.complaint_service.config;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.common_security.jwt.SharedJwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Value("${jwt.secret}")
    private String jwtSecret;

    @Value("${jwt.expiration-ms}")
    private long jwtExpirationMs;

    @Bean
    public SharedJwtService sharedJwtService() {
        return new SharedJwtService(
                jwtSecret,
                jwtExpirationMs
        );
    }

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            SharedJwtService sharedJwtService
    ) {
        return new JwtAuthenticationFilter(sharedJwtService);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter
    ) throws Exception {

        http
                // =====================================================
                // 1. CSRF
                // =====================================================
                .csrf(csrf -> csrf.disable())

                // =====================================================
                // 2. CORS
                // =====================================================
                .cors(cors -> {})

                // =====================================================
                // 3. SESSION
                // =====================================================
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                // =====================================================
                // 4. PHÂN QUYỀN API
                // =====================================================
                .authorizeHttpRequests(auth -> auth

                        // =================================================
                        // INTERNAL ACCOUNT DELETION
                        // =================================================
                        // Auth Service gọi bằng X-Internal-Token.
                        //
                        // Không yêu cầu JWT tại Spring Security.
                        // Controller tự kiểm tra internal token.
                        //
                        // Chỉ kiểm tra điều kiện xóa tài khoản CUSTOMER.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/internal/account-deletion/customers/*"
                        ).permitAll()

                        // =================================================
                        // INTERNAL COMPLAINT APIS
                        // =================================================
                        // Giữ nguyên cấu hình hiện tại.
                        .requestMatchers(
                                "/api/complaints/internal/**"
                        ).permitAll()

                        // =================================================
                        // UPLOADS
                        // =================================================
                        .requestMatchers(
                                "/uploads/**"
                        ).permitAll()

                        // =================================================
                        // ERROR
                        // =================================================
                        .requestMatchers(
                                "/error"
                        ).permitAll()

                        // =================================================
                        // COMPLAINT APIS
                        // =================================================
                        .requestMatchers(
                                "/api/complaints/**"
                        ).authenticated()

                        // =================================================
                        // GIỮ NGUYÊN QUY TẮC MẶC ĐỊNH HIỆN TẠI
                        // =================================================
                        .anyRequest().permitAll()
                )

                // =====================================================
                // 5. JWT FILTER
                // =====================================================
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}
