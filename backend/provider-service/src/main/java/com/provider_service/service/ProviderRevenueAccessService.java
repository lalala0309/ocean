
package com.provider_service.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.entity.ProviderProfile;
import com.provider_service.repository.ProviderProfileRepository;
import com.provider_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderRevenueAccessService {

    private final ProviderProfileRepository providerProfileRepository;
    private final JwtService jwtService;

    public ProviderProfile verifyOwnership(
            Long providerId,
            String authorization
    ) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập"
            );
        }

        String token = authorization.substring(7);

        Long authId;

        try {
            authId = jwtService.extractAuthId(token);
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Token không hợp lệ hoặc đã hết hạn"
            );
        }

        if (authId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được tài khoản"
            );
        }

        if (providerId == null || providerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider ID không hợp lệ"
            );
        }

        ProviderProfile provider =
                providerProfileRepository
                        .findById(providerId)
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Không tìm thấy nhà cung cấp"
                                )
                        );

        if (!authId.equals(provider.getUserId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền xem doanh thu này"
            );
        }

        return provider;
    }
}
