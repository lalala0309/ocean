package com.search_service.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import com.search_service.entity.PopularSearch;

@Repository
public interface PopularSearchRepository extends JpaRepository<PopularSearch, Long> {
    // Tìm bản ghi theo keyword + category + ngày để tăng count
    Optional<PopularSearch> findByKeywordIgnoreCaseAndCategoryAndDateRecorded(
            String keyword, String category, LocalDate dateRecorded);

    // Top N từ khóa phổ biến theo ngày
    @Query("""
                SELECT p FROM PopularSearch p
                WHERE p.dateRecorded = :date
                ORDER BY p.searchCount DESC
                LIMIT :limit
            """)
    List<PopularSearch> findTopByDate(@Param("date") LocalDate date,
            @Param("limit") int limit);

    // Top N từ khóa phổ biến theo category
    @Query("""
                SELECT p FROM PopularSearch p
                WHERE p.category = :category
                ORDER BY p.searchCount DESC
                LIMIT :limit
            """)
    List<PopularSearch> findTopByCategory(@Param("category") String category,
            @Param("limit") int limit);

    @Modifying
    @Transactional
    @Query("""
                UPDATE PopularSearch p
                SET p.searchCount = p.searchCount + 1,
                    p.updatedAt = CURRENT_TIMESTAMP
                WHERE p.popularSearchId = :id
            """)
    void incrementCount(@Param("id") Long id);
}
