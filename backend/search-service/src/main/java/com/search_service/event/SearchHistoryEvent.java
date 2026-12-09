package com.search_service.event;

import com.search_service.dto.SearchRequestDTO;

public record SearchHistoryEvent(

        SearchRequestDTO request,

        Long userId,

        int resultCount

) {
}