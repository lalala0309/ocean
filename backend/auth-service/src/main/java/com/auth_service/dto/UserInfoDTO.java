package com.auth_service.dto;

import lombok.Builder;
import lombok.Getter;

/**
 * User information to return in login response
 *
 * Contains all user data that frontend needs to store locally
 * and that should be included in JWT claims
 */
@Getter
@Builder
public class UserInfoDTO {

    /**
     * Unique user identifier
     */
    private Long authId;

    /**
     * User email (also username)
     */
    private String email;

    /**
     * User full name
     */
    private String fullName;

    /**
     * User role: ADMIN, CUSTOMER, SERVICE_PROVIDER_INDIVIDUAL,
     * SERVICE_PROVIDER_ORGANIZATION, STAFF
     */
    private String role;

    /**
     * Role display name for UI
     * Example: "Quản lý hệ thống", "Khách hàng", "Nhà cung cấp", etc.
     */
    private String roleDisplay;

    /**
     * User avatar URL
     */
    private String avatarUrl;
}
