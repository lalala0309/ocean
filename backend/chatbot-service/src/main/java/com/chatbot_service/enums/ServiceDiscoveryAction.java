package com.chatbot_service.enums;

public enum ServiceDiscoveryAction {

    /**
     * Chưa đủ rõ để chọn một service duy nhất.
     */
    ASK_CLARIFICATION,

    /**
     * Hiển thị package của service đã xác định.
     */
    SHOW_PACKAGES,

    /**
     * Hiển thị provider cùng package đúng service.
     */
    SHOW_PROVIDER_PACKAGES
}