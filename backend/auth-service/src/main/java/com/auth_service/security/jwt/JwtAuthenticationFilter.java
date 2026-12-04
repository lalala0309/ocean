package com.auth_service.security.jwt;

import java.io.IOException;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.auth_service.security.userdetails.CustomUserDetails;
import com.auth_service.security.userdetails.CustomUserDetailsService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    // Hằng số sử dụng khi đọc Authorization header.
    private static final String AUTHORIZATION_HEADER = "Authorization";

    private static final String BEARER_PREFIX = "Bearer ";

    private static final int BEARER_PREFIX_LENGTH = BEARER_PREFIX.length();

    // Các Service phục vụ xác thực JWT và tài khoản.
    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;

    /**
     * Xác thực JWT và thiết lập SecurityContext.
     *
     * Luôn kiểm tra trạng thái tài khoản hiện tại trong database.
     * Không cache quyền hoặc trạng thái xác thực giữa các request.
     */
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain) throws ServletException, IOException {

        // Đọc Authorization header.
        String authHeader = request.getHeader(AUTHORIZATION_HEADER);

        if (authHeader == null
                || !authHeader.startsWith(BEARER_PREFIX)) {

            filterChain.doFilter(request, response);
            return;
        }

        // Trích xuất JWT từ Bearer token.
        String token = authHeader.substring(BEARER_PREFIX_LENGTH);

        String email;

        // Xác thực JWT và lấy email tài khoản.
        try {
            email = jwtService.extractEmail(token);

        } catch (Exception exception) {

            SecurityContextHolder.clearContext();

            filterChain.doFilter(request, response);
            return;
        }

        // Chỉ tải tài khoản khi chưa có Authentication.
        if (email != null
                && SecurityContextHolder.getContext()
                        .getAuthentication() == null) {

            UserDetails userDetails;

            try {
                userDetails = customUserDetailsService
                        .loadUserByUsername(email);

            } catch (UsernameNotFoundException exception) {

                rejectAuthentication(
                        response,
                        "Tai khoan khong ton tai.");

                return;
            }

            // Kiểm tra trạng thái và điều kiện xác thực tài khoản.
            if (!isAccountValid(userDetails)) {

                rejectAuthentication(
                        response,
                        "Tai khoan khong con hoat dong.");

                return;
            }

            // Chặn tài khoản đã được ghi nhận xóa mềm.
            if (userDetails instanceof CustomUserDetails customUser
                    && customUser.getUser().getDeletedAt() != null) {

                rejectAuthentication(
                        response,
                        "Tai khoan da bi xoa.");

                return;
            }

            // Thiết lập Authentication với quyền hiện tại của user.
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    userDetails,
                    null,
                    userDetails.getAuthorities());

            SecurityContextHolder.getContext()
                    .setAuthentication(authentication);
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Kiểm tra các điều kiện xác thực tài khoản.
     *
     * Giữ nguyên toàn bộ điều kiện của filter hiện tại.
     */
    private boolean isAccountValid(UserDetails userDetails) {

        return userDetails.isEnabled()
                && userDetails.isAccountNonLocked()
                && userDetails.isAccountNonExpired()
                && userDetails.isCredentialsNonExpired();
    }

    /**
     * Xóa SecurityContext và trả lỗi xác thực.
     *
     * Giữ nguyên HTTP status và nội dung lỗi hiện tại.
     */
    private void rejectAuthentication(
            HttpServletResponse response,
            String message) throws IOException {

        SecurityContextHolder.clearContext();

        response.sendError(
                HttpServletResponse.SC_UNAUTHORIZED,
                message);
    }

    /**
     * Bỏ qua JWT Filter đối với các endpoint đã được quy định.
     *
     * Không thay đổi danh sách endpoint hiện tại.
     * Loại bỏ System.out.println để giảm chi phí logging.
     */
    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request) {

        String path = request.getServletPath();

        return path.startsWith("/api/auth/internal/")
                || path.startsWith("/api/users/internal/")
                || path.equals("/api/auth/login")
                || path.equals("/api/auth/register")
                || path.equals("/api/auth/google");
    }
}
