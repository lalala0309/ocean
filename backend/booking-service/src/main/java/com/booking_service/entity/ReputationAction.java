
package com.booking_service.entity;

public enum ReputationAction {

    // Khách không tiếp nhận dịch vụ: -15 điểm
    BOOM_PENALTY,

    // Giữ để tương thích dữ liệu cũ
    ARRIVAL_CANCEL_PENALTY,

    // Hủy khi người thực hiện đang di chuyển: -5 điểm
    ON_THE_WAY_CANCEL_PENALTY,

    // Hủy SCHEDULED đã xác nhận,
    // còn từ 4 giờ trở xuống trước lịch hẹn: -5 điểm
    SCHEDULED_LATE_CANCEL_PENALTY,

    // Hoàn thành dịch vụ: +5 điểm
    COMPLETED_REWARD
}
