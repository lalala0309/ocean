package com.common_security.jwt;

import java.io.IOException;
import java.util.List;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final SharedJwtService jwtService;

    public JwtAuthenticationFilter(SharedJwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7);

        try {
            // Validate JWT signature and extract claims
            String email = jwtService.extractEmail(token);
            Long authId = jwtService.extractAuthId(token);
            String role = jwtService.extractRole(token);

            // Only set authentication if not already set
            if (SecurityContextHolder.getContext().getAuthentication() == null) {

                // Create principal from JWT claims
                JwtUser principal = new JwtUser(
                        authId,
                        email,
                        role
                );

                // Create authorities from role
                // Spring expects "ROLE_" prefix
                var authorities = List.of(
                        new SimpleGrantedAuthority(
                                "ROLE_" + role
                        )
                );

                // Create authentication token
                var authentication =
                        new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                authorities
                        );

                // Store in security context
                SecurityContextHolder
                        .getContext()
                        .setAuthentication(
                                authentication
                        );
            }

        } catch (Exception ex) {
        }

        // Continue filter chain
        filterChain.doFilter(
                request,
                response
        );
    }
}