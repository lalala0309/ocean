
package com.payment_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.common_security.jwt.JwtAuthenticationFilter;
import com.payment_service.security.jwt.JwtService;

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
                .csrf(csrf -> csrf.disable())

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        // =================================================
                        // ACTUATOR
                        // =================================================
                        .requestMatchers(
                                "/actuator/health",
                                "/actuator/info",
                                "/error"
                        ).permitAll()

                        // =================================================
                        // INTERNAL ACCOUNT DELETION
                        // =================================================
                        // Auth Service gọi bằng X-Internal-Token.
                        //
                        // Không yêu cầu JWT tại Spring Security.
                        // Controller tự xác thực internal token.
                        //
                        // Chỉ áp dụng cho endpoint kiểm tra CUSTOMER.
                        .requestMatchers(
                                HttpMethod.GET,
                                "/internal/account-deletion/customers/*"
                        ).permitAll()

                        // =================================================
                        // INTERNAL PAYMENT APIS
                        // =================================================
                        // Giữ nguyên cấu hình hiện tại.
                        //
                        // Các endpoint này đang được mở để test.
                        // Cần rà soát bảo vệ riêng trước production.
                        .requestMatchers(
                                "/internal/payments/**",
                                "/internal/payment-refunds/**",
                                "/internal/provider-payouts/**"
                        ).permitAll()

                        // =================================================
                        // SEPAY WEBHOOK
                        // =================================================
                        .requestMatchers(
                                "/api/payments/webhook/sepay",
                                "/api/payments/webhook/sepay/outgoing-test",
                                "/api/wallet/banks/webhook/**",
                                "/api/wallet/top-up/webhook/**",
                                "/api/wallet/withdraw/webhook/**"
                        ).permitAll()

                        // =================================================
                        // CORS PREFLIGHT
                        // =================================================
                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        // =================================================
                        // OTHER APIS
                        // =================================================
                        .anyRequest().authenticated()
                )

                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}
