package com.chatbot_service.dto;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ContextMergeRequestDTO {

    private String sessionId;

    private Map<String, Object> updates =
            new LinkedHashMap<>();

    private List<String> fieldsToClear =
            new ArrayList<>();
}