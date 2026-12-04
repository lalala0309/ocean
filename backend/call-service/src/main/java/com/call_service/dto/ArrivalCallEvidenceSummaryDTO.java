package com.call_service.dto;

public interface ArrivalCallEvidenceSummaryDTO {

    Long getTotalCallCount();

    Long getMissedCount();

    Long getRejectedCount();

    Long getAnsweredCount();

    Long getCallerCancelledCount();
}