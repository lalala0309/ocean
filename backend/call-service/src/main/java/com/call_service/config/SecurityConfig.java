package com.call_service.config;

import com.call_service.security.jwt.JwtService;
import com.common_security.jwt.JwtAuthenticationFilter;

import lombok.RequiredArgsConstructor;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtService jwtService;

    @Bean
    public JwtAuthenticationFilter
    jwtAuthenticationFilter() {
        return new JwtAuthenticationFilter(
                jwtService
        );
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
                .csrf(csrf ->
                        csrf.disable()
                )

                /*
                 * CORS HTTP được xử lý tại Gateway.
                 */
                .cors(cors ->
                        cors.disable()
                )

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(
                                HttpMethod.OPTIONS,
                                "/**"
                        ).permitAll()

                        /*
                         * Giai đoạn 1 chỉ mở WebSocket handshake.
                         */
                        .requestMatchers(
                                "/ws-call",
                                "/ws-call/**",
                                "/ws-call-native",
                                "/ws-call-native/**"
                        ).permitAll()

                        .requestMatchers(
                                "/api/calls/internal/**"
                        ).permitAll()

                        .requestMatchers(
                                "/api/calls/**"
                        ).authenticated()

                        .anyRequest().denyAll()
                )

                .addFilterBefore(
                        jwtAuthenticationFilter(),
                        UsernamePasswordAuthenticationFilter.class
                );

        return http.build();
    }
}