package com.notification_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.notification_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;


    // =========================================================
    // JWT FILTER
    // =========================================================

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {

        return new JwtAuthenticationFilter(
                jwtService
        );
    }


    // =========================================================
    // SECURITY FILTER CHAIN
    // =========================================================

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http

                /*
                 * Gateway hiện đang xử lý CORS.
                 */
                .cors(
                        cors ->
                                cors.disable()
                )

                .csrf(
                        csrf ->
                                csrf.disable()
                )

                /*
                 * REST API sử dụng JWT,
                 * không sử dụng HTTP session.
                 */
                .sessionManagement(
                        session ->
                                session.sessionCreationPolicy(
                                        SessionCreationPolicy.STATELESS
                                )
                )

                .authorizeHttpRequests(
                        auth ->
                                auth

                                        // =================================
                                        // PREFLIGHT
                                        // =================================

                                        .requestMatchers(
                                                HttpMethod.OPTIONS,
                                                "/**"
                                        )
                                        .permitAll()


                                        // =================================
                                        // INTERNAL API
                                        //
                                        // Booking / Payment /
                                        // Complaint gọi vào.
                                        //
                                        // API này sau đó sẽ tự kiểm tra
                                        // X-Internal-Service-Key.
                                        // =================================

                                        .requestMatchers(
                                                "/internal/notifications/**"
                                        )
                                        .permitAll()


                                        // =================================
                                        // WEBSOCKET HANDSHAKE
                                        //
                                        // JWT của WebSocket sẽ được
                                        // kiểm tra tại STOMP CONNECT.
                                        // =================================

                                        .requestMatchers(
                                                "/ws-notifications/**",
                                                "/ws-notifications-native/**"
                                        )
                                        .permitAll()


                                        // =================================
                                        // HEALTH CHECK
                                        // =================================

                                        .requestMatchers(
                                                "/actuator/health",
                                                "/error"
                                        )
                                        .permitAll()


                                        // =================================
                                        // CUSTOMER NOTIFICATION API
                                        // =================================

                                        .requestMatchers(
                                                "/api/notifications/**"
                                        )
                                        .authenticated()


                                        // =================================
                                        // CÒN LẠI KHÔNG CHO TRUY CẬP
                                        // =================================

                                        .anyRequest()
                                        .denyAll()
                )

                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class
                );


        return http.build();
    }
}