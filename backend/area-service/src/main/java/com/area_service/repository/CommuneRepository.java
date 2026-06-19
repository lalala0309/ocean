package com.area_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import com.area_service.entity.Commune;

public interface CommuneRepository extends JpaRepository<Commune, Integer> {

    @EntityGraph(attributePaths = { "province" })
    Optional<Commune> findByCode(String code);

    @EntityGraph(attributePaths = { "province" })
    List<Commune> findByProvince_Code(String provinceCode);

    @EntityGraph(attributePaths = { "province" })
    List<Commune> findByNameContainingIgnoreCase(String keyword);

    @Override
    @EntityGraph(attributePaths = { "province" })
    List<Commune> findAll();
}
