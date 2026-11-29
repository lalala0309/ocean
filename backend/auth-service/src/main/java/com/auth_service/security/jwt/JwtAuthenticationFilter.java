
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

    private final JwtService jwtService;
    private final CustomUserDetailsService customUserDetailsService;

    /*
     * =====================================================
     * JWT AUTHENTICATION FILTER
     * =====================================================
     *
     * Giữ nguyên:
     * - Đọc Bearer token
     * - Xác thực JWT bằng JwtService
     * - Load tài khoản từ database
     * - Sử dụng CustomUserDetails
     * - Thiết lập SecurityContext
     *
     * Bổ sung:
     * - Chặn tài khoản DELETED
     * - Chặn tài khoản DELETION_PENDING
     * - Chặn tài khoản có deletedAt
     */
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        // 1. Đọc Authorization header
        String authHeader = request.getHeader("Authorization");

        // 2. Không có Bearer token thì tiếp tục như cũ
        if (authHeader == null
                || !authHeader.startsWith("Bearer ")) {

            filterChain.doFilter(request, response);
            return;
        }

        // 3. Lấy JWT
        String token = authHeader.substring(7);

        // 4. Xác thực JWT và lấy email
        String email;

        try {
            email = jwtService.extractEmail(token);

        } catch (Exception ex) {

            // Token sai hoặc hết hạn:
            // Không thiết lập Authentication.
            // Giữ nguyên cách xử lý public endpoint.
            SecurityContextHolder.clearContext();

            filterChain.doFilter(request, response);
            return;
        }

        // 5. Chỉ xác thực khi SecurityContext chưa có user
        if (email != null
                && SecurityContextHolder.getContext()
                        .getAuthentication() == null) {

            UserDetails userDetails;

            try {
                userDetails = customUserDetailsService
                        .loadUserByUsername(email);

            } catch (UsernameNotFoundException ex) {

                // Token thuộc về tài khoản không còn tồn tại
                SecurityContextHolder.clearContext();

                response.sendError(
                        HttpServletResponse.SC_UNAUTHORIZED,
                        "Tai khoan khong ton tai."
                );
                return;
            }

            /*
             * 6. Kiểm tra trạng thái tài khoản
             *
             * CustomUserDetails.isEnabled() chỉ trả true
             * khi status = ACTIVE.
             */
            if (!userDetails.isEnabled()
                    || !userDetails.isAccountNonLocked()
                    || !userDetails.isAccountNonExpired()
                    || !userDetails.isCredentialsNonExpired()) {

                SecurityContextHolder.clearContext();

                response.sendError(
                        HttpServletResponse.SC_UNAUTHORIZED,
                        "Tai khoan khong con hoat dong."
                );
                return;
            }

            /*
             * 7. Kiểm tra deletedAt
             *
             * Đề phòng dữ liệu có status ACTIVE
             * nhưng deletedAt đã được ghi.
             */
            if (userDetails instanceof CustomUserDetails customUser) {

                if (customUser.getUser().getDeletedAt() != null) {

                    SecurityContextHolder.clearContext();

                    response.sendError(
                            HttpServletResponse.SC_UNAUTHORIZED,
                            "Tai khoan da bi xoa."
                    );
                    return;
                }
            }

            /*
             * 8. Chỉ tạo Authentication khi
             * tài khoản hợp lệ và đang hoạt động.
             */
            UsernamePasswordAuthenticationToken authToken =
                    new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities()
                    );

            SecurityContextHolder.getContext()
                    .setAuthentication(authToken);
        }

        // 9. Cho request tiếp tục
        filterChain.doFilter(request, response);
    }

    /*
     * Giữ nguyên các endpoint được bỏ qua.
     */
    @Override
    protected boolean shouldNotFilter(
            HttpServletRequest request
    ) {

        String path = request.getServletPath();

        System.out.println("PATH = " + path);

        return path.startsWith("/api/auth/internal/")
                || path.startsWith("/api/users/internal/")
                || path.equals("/api/auth/login")
                || path.equals("/api/auth/register")
                || path.equals("/api/auth/google");
    }
}
