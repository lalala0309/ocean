package com.booking_service.dto;

public interface AdminBookingCountRowDTO {

    Integer getBucketIndex();

    Long getTotalCount();

    Long getCompletedCount();

    Long getCancelledCount();
}