package com.auth_service.dto;

import java.time.Instant;

import lombok.Builder;
import lombok.Getter;

/**
 * Standard OAuth 2.0 / JWT Token Response
 *
 * Follows RFC 6749 token response format.
 * Includes metadata for token management.
 */
@Getter
@Builder
public class AuthResponseDTO {

    /**
     * Type of token: "Bearer"
     */
    private String tokenType;

    /**
     * The JWT token itself (access token)
     */
    private String accessToken;

    /**
     * When the token was issued (Unix timestamp)
     */
    private Instant issuedAt;

    /**
     * When the token expires (Unix timestamp)
     */
    private Instant expiresAt;

    /**
     * Authenticated user information
     */
    private UserInfoDTO user;
}
