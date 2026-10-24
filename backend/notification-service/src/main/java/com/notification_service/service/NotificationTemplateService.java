package com.notification_service.service;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.notification_service.dto.request.NotificationEventRequestDTO;
import com.notification_service.entity.Notification;


@Service
public class NotificationTemplateService {


    public Notification createNotification(
            NotificationEventRequestDTO request
    ) {

        String eventType =
                request.getEventType()
                        .trim()
                        .toUpperCase(Locale.ROOT);


        Notification.NotificationBuilder builder =
                Notification
                        .builder()

                        .eventId(
                                request.getEventId()
                        )

                        .sourceService(
                                request.getSourceService()
                                        .trim()
                                        .toUpperCase(Locale.ROOT)
                        )

                        .recipientUserId(
                                request.getRecipientUserId()
                        )

                        .type(
                                eventType
                        )

                        .referenceType(
                                normalizeNullable(
                                        request.getReferenceType()
                                )
                        )

                        .referenceId(
                                request.getReferenceId()
                        )

                        .eventOccurredAt(
                                request.getOccurredAt()
                        )

                        .metadata(
                                copyMetadata(
                                        request.getData()
                                )
                        )

                        .isRead(false)

                        .priority("NORMAL")

                        .actionRequired(false);


        switch (eventType) {


            // =====================================================
            // BOOKING
            // =====================================================

            case "BOOKING_CONFIRMED" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Đơn đặt dịch vụ đã được xác nhận"
                            )
                            .content(
                                    "Đơn đặt dịch vụ của bạn đã được xác nhận."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_REJECTED" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Đơn đặt dịch vụ bị từ chối"
                            )
                            .content(
                                    "Nhà cung cấp đã từ chối đơn đặt dịch vụ của bạn."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_REMINDER_TOMORROW" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Nhắc lịch dịch vụ"
                            )
                            .content(
                                    "Bạn có lịch sử dụng dịch vụ vào ngày mai."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_REMINDER_SOON" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Lịch dịch vụ sắp bắt đầu"
                            )
                            .content(
                                    "Lịch sử dụng dịch vụ của bạn sắp bắt đầu."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_ON_THE_WAY" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Nhân viên đang di chuyển"
                            )
                            .content(
                                    "Nhân viên đang trên đường đến vị trí của bạn."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_STAFF_NEARBY" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Nhân viên sắp đến"
                            )
                            .content(
                                    "Nhân viên đang ở gần và sắp đến vị trí của bạn."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_ARRIVAL_CONFIRMING" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Xác nhận nhân viên đã đến"
                            )
                            .content(
                                    "Nhân viên đã đến vị trí của bạn. "
                                            + "Vui lòng xác nhận để tiếp tục dịch vụ."
                            )
                            .priority(
                                    "IMPORTANT"
                            )
                            .actionRequired(
                                    true
                            )
                            .actionType(
                                    "CONFIRM_ARRIVAL"
                            )
                            .actionStatus(
                                    "PENDING"
                            );


            case "BOOKING_ARRIVED" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Nhân viên đã đến"
                            )
                            .content(
                                    "Nhân viên đã được xác nhận đến vị trí thực hiện dịch vụ."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_COMPLETION_CONFIRMING" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Xác nhận hoàn thành dịch vụ"
                            )
                            .content(
                                    "Nhân viên đã hoàn thành công việc. "
                                            + "Vui lòng kiểm tra và xác nhận."
                            )
                            .priority(
                                    "IMPORTANT"
                            )
                            .actionRequired(
                                    true
                            )
                            .actionType(
                                    "CONFIRM_COMPLETION"
                            )
                            .actionStatus(
                                    "PENDING"
                            );


            case "BOOKING_COMPLETED" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Dịch vụ đã hoàn thành"
                            )
                            .content(
                                    "Đơn dịch vụ của bạn đã hoàn thành."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            case "BOOKING_CANCELLED" ->

                    builder
                            .category("BOOKING")
                            .title(
                                    "Đơn đặt dịch vụ đã bị hủy"
                            )
                            .content(
                                    "Đơn đặt dịch vụ của bạn đã bị hủy."
                            )
                            .actionType(
                                    "OPEN_BOOKING"
                            );


            // =====================================================
            // WALLET
            // =====================================================

            case "WALLET_ACTIVATED" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Kích hoạt OceanPay thành công"
                            )
                            .content(
                                    "Ví OceanPay của bạn đã được kích hoạt."
                            )
                            .actionType(
                                    "OPEN_WALLET"
                            );


            case "WALLET_TOPUP_SUCCESS" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Nạp tiền thành công"
                            )
                            .content(
                                    buildAmountContent(
                                            request,
                                            "Bạn đã nạp thành công",
                                            "vào ví OceanPay."
                                    )
                            )
                            .actionType(
                                    "OPEN_WALLET_TRANSACTION"
                            );


            case "WALLET_WITHDRAW_SUCCESS" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Rút tiền thành công"
                            )
                            .content(
                                    buildAmountContent(
                                            request,
                                            "Bạn đã rút thành công",
                                            "từ ví OceanPay."
                                    )
                            )
                            .actionType(
                                    "OPEN_WALLET_TRANSACTION"
                            );


            case "WALLET_WITHDRAW_FAILED" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Rút tiền không thành công"
                            )
                            .content(
                                    "Yêu cầu rút tiền của bạn không thành công. "
                                            + "Vui lòng kiểm tra lại giao dịch."
                            )
                            .priority(
                                    "IMPORTANT"
                            )
                            .actionType(
                                    "OPEN_WALLET_TRANSACTION"
                            );


            case "WALLET_REFUND_SUCCESS" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Hoàn tiền thành công"
                            )
                            .content(
                                    buildAmountContent(
                                            request,
                                            "Bạn đã được hoàn",
                                            "thành công."
                                    )
                            )
                            .actionType(
                                    "OPEN_WALLET_TRANSACTION"
                            );


            case "WALLET_LOCKED" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Ví OceanPay đã bị khóa"
                            )
                            .content(
                                    "Ví OceanPay của bạn hiện đang bị khóa."
                            )
                            .priority(
                                    "IMPORTANT"
                            )
                            .actionType(
                                    "OPEN_WALLET"
                            );


            case "WALLET_UNLOCKED" ->

                    builder
                            .category("WALLET")
                            .title(
                                    "Ví OceanPay đã được mở khóa"
                            )
                            .content(
                                    "Ví OceanPay của bạn đã được mở khóa."
                            )
                            .actionType(
                                    "OPEN_WALLET"
                            );


            // =====================================================
            // COMPLAINT
            // =====================================================
            case "COMPLAINT_RECEIVED" ->

                builder
                        .category("COMPLAINT")
                        .title(
                                "Đã tiếp nhận khiếu nại"
                        )
                        .content(
                                "Khiếu nại của bạn đã được tiếp nhận "
                                        + "và đang chờ xử lý."
                        )
                        .priority(
                                "IMPORTANT"
                        )
                        .actionRequired(false)
                        .actionType(
                                "OPEN_COMPLAINT"
                        );
            case "COMPLAINT_RESPONDED" ->

                    builder
                            .category("COMPLAINT")
                            .title(
                                    "Khiếu nại có phản hồi mới"
                            )
                            .content(
                                    "Khiếu nại của bạn vừa nhận được phản hồi mới."
                            )
                            .actionType(
                                    "OPEN_COMPLAINT"
                            );


            case "COMPLAINT_RESOLVED" ->

                    builder
                            .category("COMPLAINT")
                            .title(
                                    "Khiếu nại đã được xử lý"
                            )
                            .content(
                                    "Khiếu nại của bạn đã được xử lý."
                            )
                            .actionType(
                                    "OPEN_COMPLAINT"
                            );


            case "COMPLAINT_CLOSED" ->

                    builder
                            .category("COMPLAINT")
                            .title(
                                    "Khiếu nại đã đóng"
                            )
                            .content(
                                    "Khiếu nại của bạn đã được đóng."
                            )
                            .actionType(
                                    "OPEN_COMPLAINT"
                            );


            // =====================================================
            // UNKNOWN EVENT
            // =====================================================

            default -> throw new IllegalArgumentException(
                    "Notification event type không được hỗ trợ: "
                            + eventType
            );
        }


        return builder.build();
    }


    // =========================================================
    // NORMALIZE STRING
    // =========================================================

    private String normalizeNullable(
            String value
    ) {

        if (value == null
                || value.isBlank()) {

            return null;
        }

        return value
                .trim()
                .toUpperCase(Locale.ROOT);
    }


    // =========================================================
    // COPY METADATA
    // =========================================================

    private Map<String, Object> copyMetadata(
            Map<String, Object> data
    ) {

        if (data == null
                || data.isEmpty()) {

            return new HashMap<>();
        }


        return new HashMap<>(
                data
        );
    }


    // =========================================================
    // BUILD AMOUNT CONTENT
    // =========================================================

    private String buildAmountContent(
            NotificationEventRequestDTO request,
            String prefix,
            String suffix
    ) {

        Object amount = null;


        if (request.getData() != null) {

            amount =
                    request.getData()
                            .get("amount");
        }


        if (amount == null) {

            return prefix
                    + " "
                    + suffix;
        }


        return prefix
                + " "
                + amount
                + "đ "
                + suffix;
    }
}