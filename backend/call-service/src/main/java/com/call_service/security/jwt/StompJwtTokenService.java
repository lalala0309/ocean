package com.call_service.security.jwt;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Component
public class StompJwtTokenService {

    private final SecretKey secretKey;

    public StompJwtTokenService(
            @Value("${jwt.secret}")
            String secret
    ) {
        this.secretKey =
                Keys.hmacShaKeyFor(
                        secret.getBytes(
                                StandardCharsets.UTF_8
                        )
                );
    }

    public Long extractAuthId(
            String authorizationHeader
    ) {
        if (authorizationHeader == null
                || !authorizationHeader.startsWith(
                        "Bearer "
                )) {

            throw new IllegalArgumentException(
                    "Thiếu JWT cho WebSocket"
            );
        }

        String token =
                authorizationHeader.substring(7);

        Claims claims =
                Jwts.parser()
                        .verifyWith(secretKey)
                        .build()
                        .parseSignedClaims(token)
                        .getPayload();

        Object authIdValue =
                claims.get("authId");

        if (authIdValue instanceof Number number) {
            return number.longValue();
        }

        if (authIdValue instanceof String value) {

            try {
                return Long.valueOf(value);

            } catch (NumberFormatException exception) {

                throw new IllegalArgumentException(
                        "Claim authId không hợp lệ"
                );
            }
        }

        throw new IllegalArgumentException(
                "JWT không chứa claim authId"
        );
    }
}