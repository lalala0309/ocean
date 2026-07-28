package com.chatbot_service.config;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.common_security.jwt.SharedJwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class JwtConfig {

    @Bean
    public SharedJwtService sharedJwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms:86400000}")
            long expirationMillis
    ) {
        return new SharedJwtService(
                secret,
                expirationMillis
        );
    }

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter(
            SharedJwtService sharedJwtService
    ) {
        return new JwtAuthenticationFilter(
                sharedJwtService
        );
    }
}