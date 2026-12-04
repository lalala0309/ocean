package com.call_service.security.jwt;

import java.nio.charset.StandardCharsets;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.common_security.jwt.SharedJwtService;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

@Component
public class JwtService extends SharedJwtService {

    private final JwtParser jwtParser;

    public JwtService(
            @Value("${jwt.secret}")
            String secret,

            @Value("${jwt.expiration-ms:86400000}")
            long expirationMillis
    ) {

        super(
                secret,
                expirationMillis
        );

        SecretKey secretKey =
                Keys.hmacShaKeyFor(
                        secret.getBytes(
                                StandardCharsets.UTF_8
                        )
                );

        this.jwtParser =
                Jwts.parser()
                        .verifyWith(secretKey)
                        .build();
    }

    public Long extractAuthId(
            String token
    ) {

        Claims claims =
                jwtParser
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
                        "Claim authId trong JWT không hợp lệ"
                );
            }
        }

        throw new IllegalArgumentException(
                "JWT không chứa claim authId"
        );
    }
}