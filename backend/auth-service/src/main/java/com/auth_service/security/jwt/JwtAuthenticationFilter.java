package com.auth_service.security.jwt;

import java.io.IOException;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.auth_service.security.userdetails.CustomUserDetailsService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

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

        // Try to extract username from token. If token is invalid/expired
        // or parsing fails, do not interrupt the request flow here —
        // just continue without setting authentication so public endpoints
        // (like /api/auth/login) remain accessible.
        String email = null;
        try {
            email = jwtService.extractEmail(token);
        } catch (Exception ex) {
            // invalid token: skip setting authentication and continue
            filterChain.doFilter(request, response);
            return;
        }

        if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserDetails userDetails = customUserDetailsService.loadUserByUsername(email);

            UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(userDetails, null,
                    userDetails.getAuthorities());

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
        System.out.println("PATH = " + path);

        return path.startsWith("/api/auth/internal/")
                || path.startsWith("/api/users/internal/")
                || path.equals("/api/auth/login")
                || path.equals("/api/auth/register")
                || path.equals("/api/auth/google");
    }
}
