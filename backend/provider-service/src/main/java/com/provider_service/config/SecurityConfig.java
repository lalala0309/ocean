package com.provider_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityCustomizer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.provider_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

/**
 * Security Configuration for Provider Service
 *
 * Responsibilities:
 * - Configure JWT authentication filter
 * - Define role-based authorization for endpoints
 * - Configure CORS, CSRF, session management
 *
 * Note: Does NOT use CustomUserDetailsService or password validation
 * All authentication is stateless JWT-based
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;

    /**
     * Create JWT Authentication Filter bean
     */
    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtService);
    }

    @Bean
    public WebSecurityCustomizer webSecurityCustomizer() {
        return web -> web.ignoring()
                .requestMatchers(
                        "/api/providers/internal/**",
                        "/api/providers/internal/chat/**",
                        "/error");
    }

    /**
     * Configure the security filter chain
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/providers/service-areas/search").permitAll()
                        // Provider phải đăng nhập để quản lý khu vực hoạt động.
                        .requestMatchers( HttpMethod.GET, "/api/providers/service-areas/me").authenticated()

                        .requestMatchers( HttpMethod.PUT, "/api/providers/service-areas/me").authenticated()
                        // API nội bộ cho search-service gọi
                        .requestMatchers("/api/providers/internal/chat/**").permitAll()
                        .requestMatchers("/api/providers/internal/**").permitAll()

                        // Public API
                        .requestMatchers("/api/providers/profile/**").permitAll()
                        .requestMatchers("/api/providers/search/**").permitAll()
                        .requestMatchers("/uploads/**").permitAll()
                        .requestMatchers("/health", "/actuator/health").permitAll()

                        // API thống kê doanh thu Provider bắt buộc đăng nhập
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/providers/*/revenue/statistics",
                                "/api/providers/*/revenue/chart"
                        ).authenticated()

                        // Tạm thời mở toàn bộ provider để debug
                        .requestMatchers("/api/providers/**").permitAll()
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/providers/profile/search-read/suggestion-sources"
                        ).permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
    // @Bean
    // public SecurityFilterChain securityFilterChain(HttpSecurity http) throws
    // Exception {
    // http
    // .csrf(csrf -> csrf.disable())
    // .cors(cors -> cors.disable())
    // .authorizeHttpRequests(auth -> auth
    // .anyRequest().permitAll());

    // return http.build();
    // }
}
