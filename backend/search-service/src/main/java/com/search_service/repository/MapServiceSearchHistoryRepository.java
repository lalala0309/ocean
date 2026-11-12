package com.search_service.repository;

import com.search_service.entity.MapServiceSearchHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MapServiceSearchHistoryRepository
        extends JpaRepository<MapServiceSearchHistory, Long> {

    List<MapServiceSearchHistory> findTop5ByAuthIdOrderByLastSearchedAtDescHistoryIdDesc(
            Long authId
    );

    /**
     * Atomic UPSERT. Unique key (auth_id, search_key) protects simultaneous requests.
     * The search_key is computed by the service, not trusted from the client.
     */
    @Modifying
    @Query(value = """
            INSERT INTO search_map_service_history (
                auth_id, keyword, category_id, category_name, search_key,
                result_count, search_count, created_at, last_searched_at
            ) VALUES (
                :authId, :keyword, :categoryId, :categoryName, :searchKey,
                :resultCount, 1, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6)
            )
            ON DUPLICATE KEY UPDATE
                keyword = VALUES(keyword),
                category_name = VALUES(category_name),
                result_count = VALUES(result_count),
                search_count = search_count + 1,
                last_searched_at = UTC_TIMESTAMP(6)
            """, nativeQuery = true)
    int upsertSearch(
            @Param("authId") Long authId,
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId,
            @Param("categoryName") String categoryName,
            @Param("searchKey") String searchKey,
            @Param("resultCount") int resultCount
    );

    @Modifying
    @Query(value = """
            DELETE FROM search_map_service_history
            WHERE history_id = :historyId AND auth_id = :authId
            """, nativeQuery = true)
    int deleteOwnedHistory(
            @Param("authId") Long authId,
            @Param("historyId") Long historyId
    );

    @Modifying
    @Query(value = """
            DELETE FROM search_map_service_history WHERE auth_id = :authId
            """, nativeQuery = true)
    int deleteAllOwnedHistory(@Param("authId") Long authId);
}
