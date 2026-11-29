
package com.auth_service.dto.deletion;

import java.util.List;

public record DeletionCheckResponse(
        boolean eligible,
        List<DeletionBlocker> blockers
) {
}
