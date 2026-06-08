package com.provider_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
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

    /**
     * Configure the security filter chain
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // Disable CSRF for stateless API
                .csrf(csrf -> csrf.disable())

                // Set session policy to STATELESS (no session cookies)
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // Configure authorization
                .authorizeHttpRequests(auth -> auth
                        // Allow OPTIONS requests (CORS preflight)
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        // Public health check endpoints
                        .requestMatchers("/health", "/actuator/health").permitAll()

                        // Public provider profile endpoints
                        .requestMatchers("/api/providers/profile/**", "/api/providers/search/**").permitAll()

                        // Admin-only endpoints
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")

                        // Service provider endpoints (can manage their own profiles/requests)
                        .requestMatchers("/api/provider/**")
                        .permitAll()
                        .requestMatchers("/api/providers/**").permitAll()

                        // Customer endpoints (can view provider profiles)
                        .requestMatchers("/api/customer/**").permitAll()

                        // Staff endpoints
                        .requestMatchers("/api/staff/**").permitAll()

                        .requestMatchers(
                                "/uploads/**",
                                "/health",
                                "/actuator/health")
                        .permitAll()

                        // All other requests require authentication
                        .anyRequest().authenticated())

                // Add JWT filter before Spring's default UsernamePasswordAuthenticationFilter
                .addFilterBefore(jwtAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
