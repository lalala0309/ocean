package com.service_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.common_security.jwt.JwtUser;
import com.service_service.dto.FavoriteRecommendationDTO;
import com.service_service.dto.FavoriteResponseDTO;
import com.service_service.service.FavoriteService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/favorites")
@RequiredArgsConstructor
public class FavoriteController {

    private final FavoriteService favoriteService;

    @PostMapping("/services/{serviceId}")
    public ResponseEntity<Void> addServiceFavorite(
            Authentication authentication,
            @PathVariable Long serviceId
    ) {

        JwtUser user =
                (JwtUser) authentication.getPrincipal();

        Long authId =
                user.authId();

        favoriteService.addServiceFavorite(
                authId,
                serviceId
        );

        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/services/{serviceId}")
    public ResponseEntity<Void> removeServiceFavorite(
            Authentication authentication,
            @PathVariable Long serviceId
    ) {

        JwtUser user =
                (JwtUser) authentication.getPrincipal();

        Long authId =
                user.authId();

        favoriteService.removeServiceFavorite(
                authId,
                serviceId
        );

        return ResponseEntity.noContent().build();
    }

    @GetMapping("/services/{serviceId}/status")
    public ResponseEntity<Boolean> isServiceFavorite(
            Authentication authentication,
            @PathVariable Long serviceId
    ) {

        JwtUser user =
                (JwtUser) authentication.getPrincipal();

        Long authId =
                user.authId();

        return ResponseEntity.ok(
                favoriteService.isServiceFavorite(
                        authId,
                        serviceId
                )
        );
    }

    @GetMapping("/services")
    public ResponseEntity<List<FavoriteResponseDTO>>
            getFavoriteServices(
                    Authentication authentication
            ) {

        JwtUser user =
                (JwtUser) authentication.getPrincipal();

        Long authId =
                user.authId();

        return ResponseEntity.ok(
                favoriteService.getFavoriteServices(
                        authId
                )
        );
    }

    /*
     * INTERNAL:
     * Recommendation Service sử dụng.
     */
    @GetMapping(
            "/internal/recommendation/{authId}"
    )
    public ResponseEntity<
            List<FavoriteRecommendationDTO>>
            getFavoriteServicesForRecommendation(
                    @PathVariable Long authId
            ) {

        return ResponseEntity.ok(
                favoriteService
                        .getFavoriteServicesForRecommendation(
                                authId
                        )
        );
    }
}