package com.call_service.security;

import com.call_service.exception.CallForbiddenException;
import com.call_service.security.jwt.JwtService;

import jakarta.servlet.http.HttpServletRequest;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpHeaders;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class CurrentUserService {

    private final HttpServletRequest request;
    private final JwtService jwtService;

    public Long getCurrentUserId() {
        Authentication authentication =
                SecurityContextHolder
                        .getContext()
                        .getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(
                        authentication.getPrincipal()
                )) {

            throw new CallForbiddenException(
                    "Người dùng chưa đăng nhập"
            );
        }

        Object principal =
                authentication.getPrincipal();

        /*
         * Tương thích nếu sau này principal là authId.
         */
        if (principal instanceof Number number) {
            return number.longValue();
        }

        /*
         * Hiện common-security đặt principal là email,
         * nên đọc authId trực tiếp từ Bearer token.
         */
        String authorizationHeader =
                request.getHeader(
                        HttpHeaders.AUTHORIZATION
                );

        if (authorizationHeader == null
                || !authorizationHeader.startsWith(
                        "Bearer "
                )) {

            throw new CallForbiddenException(
                    "Thiếu Authorization Bearer token"
            );
        }

        String token =
                authorizationHeader.substring(7);

        try {
            return jwtService.extractAuthId(
                    token
            );
        } catch (Exception exception) {
            throw new CallForbiddenException(
                    "Không thể đọc authId từ JWT"
            );
        }
    }
}