
package com.auth_service.dto.deletion;

import jakarta.validation.constraints.NotBlank;

public record DeleteAccountRequest(
        @NotBlank String password,
        @NotBlank String confirmation
) {
}
