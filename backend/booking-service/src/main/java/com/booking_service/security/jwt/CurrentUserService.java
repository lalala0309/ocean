package com.booking_service.security.jwt;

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

            throw new SecurityException(
                    "Người dùng chưa đăng nhập"
            );
        }

        Object principal =
                authentication.getPrincipal();

        /*
         * Hỗ trợ trường hợp sau này principal được đổi thành authId.
         */
        if (principal instanceof Number number) {
            return number.longValue();
        }

        /*
         * Hiện common-security thường đặt principal là email,
         * nên authId được đọc từ Bearer token.
         */
        String authorizationHeader =
                request.getHeader(
                        HttpHeaders.AUTHORIZATION
                );

        if (authorizationHeader == null
                || !authorizationHeader.startsWith("Bearer ")) {

            throw new SecurityException(
                    "Thiếu Authorization Bearer token"
            );
        }

        String token =
                authorizationHeader.substring(7);

        try {
            return jwtService.extractAuthId(token);
        } catch (Exception exception) {
            throw new SecurityException(
                    "Không thể đọc authId từ JWT",
                    exception
            );
        }
    }
}