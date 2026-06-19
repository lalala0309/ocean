package com.favorite_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.favorite_service.entity.Favorite;
import com.favorite_service.enums.FavoriteType;

public interface FavoriteRepository extends JpaRepository<Favorite, Long> {

    Optional<Favorite> findByAuthIdAndTargetIdAndTargetType(
            Long authId,
            Long targetId,
            FavoriteType targetType
    );

    boolean existsByAuthIdAndTargetIdAndTargetType(
            Long authId,
            Long targetId,
            FavoriteType targetType
    );

    List<Favorite> findByAuthIdAndTargetTypeOrderByCreatedAtDesc(
            Long authId,
            FavoriteType targetType
    );
}