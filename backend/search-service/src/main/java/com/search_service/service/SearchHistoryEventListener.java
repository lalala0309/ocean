package com.search_service.service;

import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.search_service.event.SearchHistoryEvent;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class SearchHistoryEventListener {

    private final SearchService searchService;

    @Async("searchHistoryExecutor")
    @EventListener
    public void handleSearchHistory(
            SearchHistoryEvent event
    ) {

        try {

            searchService.saveSearchHistory(
                    event.request(),
                    event.userId(),
                    event.resultCount()
            );

        } catch (Exception exception) {

            log.warn(
                    "Cannot save search history. userId={}",
                    event.userId(),
                    exception
            );
        }
    }
}