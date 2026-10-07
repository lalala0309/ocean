package com.common_security.jwt;

import java.io.Serializable;

public record JwtUser(
        Long authId,
        String email,
        String role
) implements Serializable {

    public JwtUser {
        if (
                authId == null
                        || email == null
                        || role == null
        ) {
            throw new IllegalArgumentException(
                    "authId, email, and role cannot be null"
            );
        }
    }
}