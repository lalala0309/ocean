package com.booking_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.booking_service.security.jwt.JwtService;
import com.common_security.jwt.JwtAuthenticationFilter;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtService);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
                .csrf(csrf -> csrf.disable())

                // CORS đã xử lý tại Gateway
                .cors(cors -> cors.disable())

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Cho phép preflight
                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/*/call-access"
                        ).authenticated()

                        // API nội bộ giữa các service
                        .requestMatchers(
                                "/api/bookings/internal/**"
                        ).permitAll()

                                /*
                        * Call Service gọi endpoint này bằng JWT của user.
                        */
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/*/call-access"
                        ).authenticated()

                        // Thống kê công việc Staff - bắt buộc đăng nhập
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/staff/me/statistics",
                                "/api/bookings/staff/me/statistics/**"
                        ).authenticated()

                        // API đọc booking tạm giữ như hiện tại
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/**"
                        ).permitAll()

                        // Báo đến bắt buộc JWT
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/confirm-arrival"
                        ).authenticated()

                        // Khách tự hủy trong thời gian chờ bắt buộc có JWT
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/arrival/customer-cancel"
                        ).authenticated()
                        .requestMatchers(
                                "/internal/bookings/**"
                        ).permitAll()
                        // Các API khác tạm giữ để không phá frontend cũ
                        .anyRequest().permitAll()
                )

                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}