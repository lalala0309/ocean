package com.review_service.config;

import com.common_security.jwt.SharedJwtService;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ReviewJwtConfig {

    @Bean
    public SharedJwtService sharedJwtService(

            @Value("${jwt.secret}")
            String secret,

            @Value("${jwt.expiration-ms}")
            long expirationMillis
    ) {

        return new SharedJwtService(
                secret,
                expirationMillis
        );
    }
}