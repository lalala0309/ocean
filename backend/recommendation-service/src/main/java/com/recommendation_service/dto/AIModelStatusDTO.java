
package com.recommendation_service.dto;

import lombok.Data;

@Data
public class AIModelStatusDTO {

    private boolean trained;

    private int totalServices;

    private String trainedAt;

    private int modelVersion;
}
