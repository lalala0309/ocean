package com.service_service.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SearchKeywordRequestDTO {

    private String keyword;
    private List<Long> categoryIds;

}
