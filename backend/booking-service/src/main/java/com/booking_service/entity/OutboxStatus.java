package com.booking_service.entity;

public enum OutboxStatus {

    PENDING,

    PROCESSING,

    SENT,

    DEAD,

    CANCELLED
}