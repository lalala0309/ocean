package com.payment_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.payment_service.security.jwt.JwtService;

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

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // Cho phép kiểm tra tình trạng service.
                        .requestMatchers(
                                "/actuator/health",
                                "/actuator/info",
                                "/error"
                        ).permitAll()

                        // Tạm mở để test Booking -> Payment bằng Postman.
                        .requestMatchers(
                                "/internal/payments/**",
                                "/internal/payment-refunds/**",
                                "/internal/provider-payouts/**"
                        ).permitAll()

                        // Cho phép SePay gọi webhook mà không cần JWT.
                        .requestMatchers(
                                "/api/payments/webhook/sepay",
                                "/api/payments/webhook/sepay/outgoing-test",
                                "/api/wallet/banks/webhook/**",
                                "/api/wallet/banks/webhook/**",
                                "/api/wallet/top-up/webhook/**",
                                "/api/wallet/withdraw/webhook/**"
                        ).permitAll()

                        // Cho phép request preflight CORS.
                        .requestMatchers(
                                org.springframework.http.HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        // Các API khác bắt buộc có JWT.
                        .anyRequest().authenticated()
                )

                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}