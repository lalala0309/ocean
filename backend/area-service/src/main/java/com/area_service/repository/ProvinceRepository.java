package com.area_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.area_service.entity.Province;

public interface ProvinceRepository extends JpaRepository<Province, Integer> {

    Optional<Province> findByCode(String code);

    List<Province> findByNameContainingIgnoreCase(String keyword);

    @EntityGraph(attributePaths = { "communes" })
    @Query("select p from Province p")
    List<Province> findAllWithCommunes();
}
