package com.service_service.config;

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
import com.service_service.security.jwt.JwtService;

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
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/error").permitAll() // ← thêm
                        .requestMatchers("/health", "/actuator/health").permitAll()
                        .requestMatchers("/api/service-categories/**").permitAll()
                        .requestMatchers("/uploads/**").permitAll()
                        .requestMatchers("/api/services/**").permitAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/customer/**").hasRole("CUSTOMER")
                        .requestMatchers("/api/provider/**")
                        .hasAnyRole("SERVICE_PROVIDER_INDIVIDUAL", "SERVICE_PROVIDER_ORGANIZATION")
                        .requestMatchers(HttpMethod.GET, "/api/service-packages/**").permitAll()
                        .requestMatchers("/api/service-packages/min-price/by-service-ids").permitAll()
                        .requestMatchers("/api/service-packages/**")
                        .hasAnyRole("SERVICE_PROVIDER_INDIVIDUAL", "SERVICE_PROVIDER_ORGANIZATION")
                        .requestMatchers("/api/staff/**").hasRole("STAFF")
                        .requestMatchers("/api/favorites/internal/**").permitAll()
                        .requestMatchers("/api/favorites/**").authenticated()
                        .requestMatchers(HttpMethod.GET,"/api/documents",
                            "/api/documents/**").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthenticationFilter(), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
