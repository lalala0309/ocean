package com.search_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.search_service.entity.SearchHistoryFilter;

@Repository
public interface SearchHistoryFilterRepository extends JpaRepository<SearchHistoryFilter, Long> {
    List<SearchHistoryFilter> findBySearchId(Long searchId);

    List<SearchHistoryFilter> findByFilterKey(String filterKey);

    List<SearchHistoryFilter> findBySearchIdAndFilterKey(Long searchId, String filterKey);

    void deleteBySearchId(Long searchId);

}
