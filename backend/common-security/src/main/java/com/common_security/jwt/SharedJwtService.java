package com.common_security.jwt;

import java.time.Instant;
import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.stereotype.Service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Service
public class SharedJwtService {

    private final SecretKey signingKey;
    private final long expirationMillis;

    public SharedJwtService(
            String secret,
            long expirationMillis
    ) {
        this.signingKey =
                Keys.hmacShaKeyFor(
                        secret.getBytes()
                );

        this.expirationMillis =
                expirationMillis;
    }

    public String generateToken(
            String email,
            Long authId,
            String role
    ) {
        Instant now =
                Instant.now();

        Instant expiresAt =
                now.plusMillis(
                        expirationMillis
                );

        return Jwts.builder()
                .subject(email)
                .issuedAt(
                        Date.from(now)
                )
                .expiration(
                        Date.from(expiresAt)
                )
                .claim(
                        "authId",
                        authId
                )
                .claim(
                        "role",
                        role
                )
                .signWith(signingKey)
                .compact();
    }

    public Claims parseClaims(
            String token
    ) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public boolean isTokenValid(
            String token
    ) {
        try {
            parseClaims(token);
            return true;
        } catch (Exception ex) {
            return false;
        }
    }

    public String extractEmail(
            String token
    ) {
        return parseClaims(token)
                .getSubject();
    }

    public Long extractAuthId(
            String token
    ) {
        return parseClaims(token)
                .get(
                        "authId",
                        Long.class
                );
    }

    public String extractRole(
            String token
    ) {
        return parseClaims(token)
                .get(
                        "role",
                        String.class
                );
    }
}