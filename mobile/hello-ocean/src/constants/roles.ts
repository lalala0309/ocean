export const USER_ROLES = {
    ADMIN: "ADMIN",
    STAFF: "STAFF",
    USER: "USER",
    CUSTOMER: "CUSTOMER",
    PROVIDER_INDIVIDUAL:
        "SERVICE_PROVIDER_INDIVIDUAL",
    PROVIDER_ORGANIZATION:
        "SERVICE_PROVIDER_ORGANIZATION",
} as const;

export type UserRole =
    (typeof USER_ROLES)[keyof typeof USER_ROLES];

export function normalizeRole(
    value?: string | null,
): UserRole {
    const normalized = String(value ?? "")
        .trim()
        .toUpperCase()
        .replace(/^ROLE_/, "");

    switch (normalized) {
        case USER_ROLES.ADMIN:
            return USER_ROLES.ADMIN;

        case USER_ROLES.STAFF:
            return USER_ROLES.STAFF;

        case USER_ROLES.PROVIDER_INDIVIDUAL:
            return USER_ROLES.PROVIDER_INDIVIDUAL;

        case USER_ROLES.PROVIDER_ORGANIZATION:
            return USER_ROLES.PROVIDER_ORGANIZATION;

        case USER_ROLES.CUSTOMER:
            return USER_ROLES.CUSTOMER;

        case USER_ROLES.USER:
        default:
            return USER_ROLES.USER;
    }
}

export function isProviderRole(
    role?: string | null,
) {
    const normalized = normalizeRole(role);

    return (
        normalized ===
        USER_ROLES.PROVIDER_INDIVIDUAL ||
        normalized ===
        USER_ROLES.PROVIDER_ORGANIZATION
    );
}
