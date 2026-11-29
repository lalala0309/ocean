
package com.auth_service.dto.deletion;

public record DeletionBlocker(
        String code,
        String message,
        Long count
) {
}
