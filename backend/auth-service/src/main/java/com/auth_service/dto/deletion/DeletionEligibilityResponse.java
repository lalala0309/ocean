
package com.auth_service.dto.deletion;

import java.time.LocalDateTime;
import java.util.List;

public record DeletionEligibilityResponse(
        boolean eligible,
        boolean checksComplete,
        List<DeletionBlocker> blockers,
        LocalDateTime checkedAt
) {
}
