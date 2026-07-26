package com.payment_service.security.jwt;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.common_security.jwt.SharedJwtService;

@Component
public class JwtService extends SharedJwtService {

    public JwtService(
            @Value("${jwt.secret}") String secret,
            @Value("${jwt.expiration-ms:86400000}") long expirationMillis
    ) {
        super(secret, expirationMillis);
    }
}