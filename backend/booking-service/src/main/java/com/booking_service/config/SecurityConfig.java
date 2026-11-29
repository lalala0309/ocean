
package com.booking_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.booking_service.security.jwt.JwtService;
import com.common_security.jwt.JwtAuthenticationFilter;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;

    @Bean
    public JwtAuthenticationFilter jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(jwtService);
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
                // =====================================================
                // 1. CSRF
                // =====================================================
                .csrf(csrf -> csrf.disable())

                // CORS được xử lý tại API Gateway
                .cors(cors -> cors.disable())

                // =====================================================
                // 2. SESSION
                // =====================================================
                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                // =====================================================
                // 3. PHÂN QUYỀN API
                // =====================================================
                .authorizeHttpRequests(auth -> auth

                        // Cho phép preflight request
                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        // =================================================
                        // INTERNAL ACCOUNT DELETION
                        // =================================================
                        // Auth Service gọi bằng X-Internal-Token.
                        //
                        // Không yêu cầu JWT tại Spring Security.
                        // Controller xác thực internal token.
                        //
                        // Chỉ áp dụng cho CUSTOMER.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/internal/account-deletion/customers/*"
                        ).permitAll()

                        // =================================================
                        // API NỘI BỘ
                        // Giữ nguyên cấu hình hiện tại
                        // =================================================
                        .requestMatchers(
                                "/api/bookings/internal/**"
                        ).permitAll()

                        .requestMatchers(
                                "/internal/bookings/**"
                        ).permitAll()

                        // =================================================
                        // CALL SERVICE
                        // =================================================
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/*/call-access"
                        ).authenticated()

                        // =================================================
                        // THỐNG KÊ CÔNG VIỆC STAFF
                        // =================================================
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/staff/me/statistics",
                                "/api/bookings/staff/me/statistics/**"
                        ).authenticated()

                        // =================================================
                        // API ĐỌC BOOKING
                        // =================================================
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/bookings/**"
                        ).permitAll()

                        // =================================================
                        // NHÂN VIÊN XÁC NHẬN ĐẾN NƠI
                        // =================================================
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/confirm-arrival"
                        ).authenticated()

                        // =================================================
                        // KHÁCH HỦY ĐƠN INSTANT
                        // =================================================
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/cancel"
                        ).authenticated()

                        // =================================================
                        // ENDPOINT HỦY SAU KHI ĐẾN
                        // KHÔNG CÒN HỖ TRỢ
                        // =================================================
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/arrival/customer-cancel"
                        ).authenticated()

                        // =================================================
                        // INTERNAL REFUND VERIFICATION
                        // =================================================
                        .requestMatchers(
                                "/api/bookings/internal/refund-verification/**"
                        ).permitAll()
                        // =====================================================
                        // KHÁCH HÀNG XÁC NHẬN HOÀN THÀNH DỊCH VỤ
                        // =====================================================
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/customer-confirm-complete",
                                "/api/bookings/*/confirm-completion"
                        ).authenticated()

                        // =====================================================
                        // KHÁCH HÀNG XÁC NHẬN ĐÃ GẶP NGƯỜI THỰC HIỆN
                        // =====================================================
                        .requestMatchers(
                                HttpMethod.PUT,
                                "/api/bookings/*/customer-confirm-met"
                        ).authenticated()
                        // =================================================
                        // TẠO BOOKING
                        // =================================================
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/bookings"
                        ).authenticated()

                        // =================================================
                        // GIỮ NGUYÊN QUY TẮC MẶC ĐỊNH HIỆN TẠI
                        // =================================================
                        .anyRequest().permitAll()
                )

                // =====================================================
                // 4. JWT FILTER
                // =====================================================
                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}
