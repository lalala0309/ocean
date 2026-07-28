package com.chatbot_service.enums;

public enum ChatSessionStatus {

    /**
     * Phiên đang được sử dụng.
     */
    ACTIVE,

    /**
     * Phiên đã được người dùng hoặc hệ thống đóng chủ động.
     */
    CLOSED,

    /**
     * Phiên hết hạn do không hoạt động quá thời gian cấu hình.
     */
    EXPIRED
}