package com.search_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.search_service.entity.SearchHistory;

@Repository
public interface SearchHistoryRepository extends JpaRepository<SearchHistory, Long> {
    List<SearchHistory> findByUserId(Long userId);

    List<SearchHistory> findByKeyword(String keyword);

    List<SearchHistory> findByCategory(String category);

    /**
     * Lấy lịch sử mới nhất của user
     */
    List<SearchHistory> findByUserIdOrderBySearchedAtDesc(Long userId);

    List<SearchHistory> findByKeywordIgnoreCaseOrderBySearchedAtDesc(String keyword);

    List<SearchHistory> findByKeywordOrderBySearchedAtDesc(String keyword);

    List<SearchHistory> findTop10ByUserIdOrderBySearchedAtDesc(
            Long userId);

    List<SearchHistory> findTop20ByUserIdOrderBySearchedAtDesc(
            Long userId);

    Page<SearchHistory> findByUserIdOrderBySearchedAtDesc(
            Long userId,
            Pageable pageable);

    Optional<SearchHistory> findByHistoryIdAndUserId(
            Long historyId,
            Long userId);

    void deleteByUserId(Long userId);

    @Modifying
        @Query("""
                DELETE FROM SearchHistory h
                WHERE h.userId = :userId
                """)
        int deleteAllHistoriesByUserId(
                @Param("userId") Long userId
        );

}
