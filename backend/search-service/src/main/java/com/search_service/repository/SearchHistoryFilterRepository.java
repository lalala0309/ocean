package com.search_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.search_service.entity.SearchHistoryFilter;

@Repository
public interface SearchHistoryFilterRepository extends JpaRepository<SearchHistoryFilter, Long> {

    List<SearchHistoryFilter> findBySearchId(Long searchId);

    List<SearchHistoryFilter> findByFilterKey(String filterKey);

    List<SearchHistoryFilter> findBySearchIdAndFilterKey(Long searchId, String filterKey);

    void deleteBySearchId(Long searchId);

    List<SearchHistoryFilter> findBySearchIdInOrderByFilterIdAsc(List<Long> searchIds);

    @Modifying
    @Query(value = """
            DELETE f
            FROM search_history_filters f
            INNER JOIN search_histories h ON h.history_id = f.search_id
            WHERE h.user_id = :userId
            """, nativeQuery = true)
    int deleteAllFiltersByUserId(@Param("userId") Long userId);

    @Modifying
    @Query(value = """
            DELETE f
            FROM search_history_filters f
            INNER JOIN search_histories h ON h.history_id = f.search_id
            WHERE h.user_id = :userId AND h.history_key = :historyKey
            """, nativeQuery = true)
    int deleteFiltersByHistoryGroup(@Param("userId") Long userId,
                                    @Param("historyKey") String historyKey);
}
