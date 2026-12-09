
package com.search_service.dto.response;

import java.util.List;

import com.search_service.dto.SearchResultDTO;

public record HomeServicePageResponse(

        List<SearchResultDTO> content,

        int size,

        boolean hasNext,

        String nextCursor

) {
}
