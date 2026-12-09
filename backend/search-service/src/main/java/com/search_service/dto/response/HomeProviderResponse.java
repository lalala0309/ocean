package com.search_service.dto.response;

import java.math.BigDecimal;

public record HomeProviderResponse(

        Long profileId,

        String shopName,

        String avatarUrl,

        String coverUrl,

        String description,

        String providerType,

        String status,

        String accountStatus,

        Boolean isOpen,

        Boolean currentOpen,

        BigDecimal ratingAvg,

        Integer ratingCount,

        Long bookingCount

) {
}