package com.search_service.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.search_service.entity.PopularSearch;

@Repository
public interface PopularSearchRepository extends JpaRepository<PopularSearch, Long> {
    List<PopularSearch> findByCategory(String category);

    List<PopularSearch> findByKeyword(String keyword);

    List<PopularSearch> findByDateRecorded(LocalDate dateRecorded);

    List<PopularSearch> findByCategoryOrderBySearchCountDesc(String category);
}
