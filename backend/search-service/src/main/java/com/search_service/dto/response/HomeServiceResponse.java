package com.search_service.dto.response;

import java.util.List;

import com.search_service.dto.SearchResultDTO;

public record HomeServiceResponse(

        List<SearchResultDTO> services,

        List<HomeProviderResponse> providers

) {
}