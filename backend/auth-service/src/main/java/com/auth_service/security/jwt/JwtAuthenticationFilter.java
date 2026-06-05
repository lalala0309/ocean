package com.auth_service.security.jwt;

import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.filter.OncePerRequestFilter;

import com.auth_service.security.userdetails.CustomUserDetailsService;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;

    /*
     * Hàm này sẽ chạy REQUEST (OncePerRequestFilter)
     * request nào cũng đi qua đây trước khi vào Controller
     */
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        /*
         * Lấy header Authorization từ request
         * Format: Bearer <token>
         */
        String authHeader = request.getHeader("Authorization");

        /*
         * Nếu không có token hoặc không đúng format
         * bỏ qua filter, cho request đi tiếp
         */
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        /*
         * Cắt lấy token từ chuỗi "Bearer <token>"
         */
        String token = authHeader.substring(7);

        /*
         * Giải mã token để lấy email (username)
         * JwtService sẽ parse JWT và extract username
         */
        String email = jwtService.extractUsername(token);

        /*
         * Chỉ xử lý nếu:
         * - có email từ token
         * - chưa có authentication trong SecurityContext
         */
        if (email != null &&
                SecurityContextHolder.getContext().getAuthentication() == null) {

            UserDetails userDetails = customUserDetailsService.loadUserByUsername(email);

            /*
             * Tạo authentication object cho Spring Security
             * gồm:
             * - userDetails
             * - credentials (null vì đã login bằng JWT)
             * - authorities (ROLE_USER, ROLE_ADMIN,...)
             */
            UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(userDetails, null,
                    userDetails.getAuthorities());

            /*
             * Gán authentication vào SecurityContext
             * coi như user đã đăng nhập thành công
             */
            SecurityContextHolder.getContext().setAuthentication(authToken);
        }

        /*
         * Cho request đi tiếp đến controller
         */
        filterChain.doFilter(request, response);
    }
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();

        return path.startsWith("/api/auth/internal/")
                || path.startsWith("/api/users/internal/")
                || path.equals("/api/auth/login")
                || path.equals("/api/auth/register")
                || path.equals("/api/auth/google");
    }
}