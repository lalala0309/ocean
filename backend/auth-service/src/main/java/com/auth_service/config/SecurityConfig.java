package com.auth_service.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.auth_service.security.jwt.JwtAuthenticationFilter;

import lombok.RequiredArgsConstructor;

@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

        private final JwtAuthenticationFilter jwtAuthenticationFilter;

        /*
         * Bean mã hoá password
         * BCrypt mã hoá mật khẩu khi đăng ký và so sánh khi login
         */
        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }

        /*
         * AuthenticationManager dùng để xử lý đăng nhập
         * kiểm tra username/password có đúng không
         */
        @Bean
        public AuthenticationManager authenticationManager(
                        AuthenticationConfiguration config) throws Exception {

                return config.getAuthenticationManager();
        }

        /*
         * Cấu hình bảo mật chính của hệ thống
         */
        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
                http
                                .cors(cors -> {
                                })
                                /*
                                 * Tắt CSRF vì dùng JWT (stateless API)
                                 */
                                .csrf(csrf -> csrf.disable())

                                /*
                                 * Không dùng session, REST API dùng JWT
                                 * Mỗi request đều phải có token riêng
                                 */
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                                /*
                                 * Phân quyền endpoint
                                 */
                                .authorizeHttpRequests(auth -> auth
                                                /*
                                                 * Cho phép truy cập tự do (không cần token)
                                                 * - login
                                                 * - register
                                                 */
                                                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                                                .requestMatchers(HttpMethod.POST, "/api/auth/internal/**").permitAll()
                                                .requestMatchers("/api/auth/**").permitAll()
                                                .requestMatchers("/api/users/**").permitAll()
                                                .requestMatchers(
                                                                "/api/auth/login",
                                                                "/api/auth/register",
                                                                "/api/auth/google",
<<<<<<< HEAD
                                                                "/api/auth/provider-owner",
=======
                                                                "/api/users",
>>>>>>> 80696d8687b6edf424ad9baec9480d182812a0cc
                                                                "/api/users/profile"
                                                                )
                                                .permitAll()
                                                .anyRequest().authenticated())

                                /*
                                 * Thêm JWT Filter vào trước filter mặc định của Spring
                                 * check token trước khi vào controller
                                 */
                                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

                return http.build();
        }
}