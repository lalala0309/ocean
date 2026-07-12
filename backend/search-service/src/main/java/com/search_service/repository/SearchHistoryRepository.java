package com.search_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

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
}
