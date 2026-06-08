package com.auth_service.security.jwt;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.common_security.jwt.SharedJwtService;

/**
 * Auth Service JWT Service
 *
 * Wraps the shared JwtService and configures it for auth-service
 * with environment-based properties
 */
@Component
public class JwtService extends SharedJwtService {

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMillis) {
        super(secret, expirationMillis);
    }
}
