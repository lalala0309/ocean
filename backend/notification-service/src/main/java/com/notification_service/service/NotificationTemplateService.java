package com.notification_service.service;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.notification_service.dto.request.NotificationEventRequestDTO;
import com.notification_service.entity.Notification;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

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

        case "BOOKING_CREATED" -> {

        boolean scheduled = isScheduledBooking(request);

        builder
                .category("BOOKING")
                .title(
                        scheduled
                                ? "Yêu cầu đặt lịch đã được gửi"
                                : "Yêu cầu đặt dịch vụ đã được gửi"
                )
                .content(
                        scheduled
                                ? "Yêu cầu đặt lịch của bạn"
                                        + scheduledTimeDescription(request)
                                        + " đã được ghi nhận và đang chờ "
                                        + "nhà cung cấp xác nhận."
                                : "Yêu cầu đặt dịch vụ của bạn đã được "
                                        + "ghi nhận và đang chờ nhà cung cấp "
                                        + "xác nhận."
                )
                .actionType("OPEN_BOOKING");
        }

        case "BOOKING_CONFIRMED" -> {

        boolean scheduled = isScheduledBooking(request);

        builder
                .category("BOOKING")
                .title(
                        scheduled
                                ? "Lịch hẹn đã được xác nhận"
                                : "Đơn đặt dịch vụ đã được xác nhận"
                )
                .content(
                        scheduled
                                ? "Nhà cung cấp đã xác nhận lịch hẹn của bạn"
                                        + scheduledTimeDescription(request)
                                        + "."
                                : "Nhà cung cấp đã xác nhận đơn đặt "
                                        + "dịch vụ của bạn."
                )
                .actionType("OPEN_BOOKING");
        }

        case "BOOKING_REJECTED" -> {

        boolean scheduled = isScheduledBooking(request);

        builder
                .category("BOOKING")
                .title(
                        scheduled
                                ? "Lịch hẹn đã bị nhà cung cấp từ chối"
                                : "Đơn đặt dịch vụ đã bị nhà cung cấp từ chối"
                )
                .content(
                        scheduled
                                ? "Nhà cung cấp đã từ chối lịch hẹn của bạn"
                                        + scheduledTimeDescription(request)
                                        + ". Bạn có thể chọn thời gian khác."
                                : "Nhà cung cấp đã từ chối đơn đặt "
                                        + "dịch vụ của bạn."
                )
                .actionType("OPEN_BOOKING");
        }

        case "BOOKING_CANCELLED" -> {

        boolean scheduled = isScheduledBooking(request);

        Map<String, Object> data = request.getData();

        String reason = data != null
                ? String.valueOf(
                        data.getOrDefault("cancellationReason", "")
                )
                : "";

        boolean providerTimeout =
                "PROVIDER_RESPONSE_TIMEOUT".equalsIgnoreCase(reason);

        boolean paymentExpired =
                "PAYMENT_EXPIRED".equalsIgnoreCase(reason)
                || "PAYMENT_TIMEOUT".equalsIgnoreCase(reason);

        String title;
        String content;

        if (providerTimeout) {
                title = "Đơn đã tự động hủy";

                content =
                        "Nhà cung cấp không xác nhận yêu cầu "
                        + "trong thời hạn quy định. "
                        + "Đơn dịch vụ của bạn đã được tự động hủy. "
                        + "Nếu đã thanh toán trước, vui lòng "
                        + "theo dõi trạng thái hoàn tiền.";

        } else if (paymentExpired) {
                title = "Đơn đã hết hạn thanh toán";

                content =
                        "Đơn dịch vụ đã được hủy do quá "
                        + "thời hạn thanh toán SePay.";


        } else {

        // Lấy người thực hiện thao tác hủy từ payload.
        String cancelledBy = data == null
                ? ""
                : String.valueOf(
                        data.getOrDefault("cancelledBy", "")
                ).trim().toUpperCase(Locale.ROOT);

        // CUSTOMER:123 -> CUSTOMER
        // PROVIDER:456 -> PROVIDER
        String actor = cancelledBy.split(":", 2)[0];

        // Phân biệt đặt lịch và đặt ngay.
        String subject = scheduled
                ? "lịch hẹn"
                : "đơn đặt dịch vụ";

        // Chỉ thay đổi tiêu đề để biết ai hủy.
        title = switch (actor) {

                case "CUSTOMER" ->
                        "Bạn đã hủy " + subject;

                case "PROVIDER" ->
                        "Nhà cung cấp đã hủy "
                                + subject + " của bạn";

                case "ADMIN" ->
                        "Quản trị viên đã hủy "
                                + subject + " của bạn";

                case "SYSTEM" ->
                        "Hệ thống đã hủy "
                                + subject + " của bạn";

                default -> scheduled
                        ? "Lịch hẹn đã bị hủy"
                        : "Đơn đặt dịch vụ đã bị hủy";
        };

        // Giữ NGUYÊN nội dung thông báo cũ.
        content = scheduled
                ? "Lịch hẹn của bạn"
                        + scheduledTimeDescription(request)
                        + " đã được hủy. "
                        + "Xem chi tiết đơn để biết thêm thông tin."
                : "Đơn đặt dịch vụ của bạn đã bị hủy.";
        }


        builder
                .category("BOOKING")
                .title(title)
                .content(content)
                .priority(
                        providerTimeout ? "IMPORTANT" : "NORMAL"
                )
                .actionType("OPEN_BOOKING");
        }


        // =====================================================
        // BOOKING - KHÁCH KHÔNG TIẾP NHẬN DỊCH VỤ
        // =====================================================

        case "BOOKING_BOOM" -> {

        Map<String, Object> data =
                request.getData();

        boolean isScheduled =
                data != null
                &&
                "SCHEDULED".equalsIgnoreCase(
                        String.valueOf(
                                data.get("bookingType")
                        )
                );

        builder
                .category("BOOKING")
                .title(
                        isScheduled
                                ? "Lịch hẹn đã kết thúc"
                                : "Đơn dịch vụ đã kết thúc"
                )
                .content(
                        "Đơn dịch vụ đã kết thúc do "
                        + "khách hàng không tiếp nhận dịch vụ. "
                        + "Vui lòng xem chi tiết đơn."
                )
                .priority("IMPORTANT")
                .actionRequired(false)
                .actionType("OPEN_BOOKING");
        }


        // =====================================================
        // NHẮC LỊCH TRƯỚC 12 GIỜ
        // =====================================================

        case "BOOKING_REMINDER_12H" ->

                builder
                        .category("BOOKING")
                        .title("Lịch hẹn sắp tới")
                        .content(
                                "Bạn có lịch hẹn sau 12 giờ."
                        )
                        .actionType("OPEN_BOOKING");


        // =====================================================
        // NHẮC LỊCH TRƯỚC 4 GIỜ
        // =====================================================

        case "BOOKING_REMINDER_4H" ->

                builder
                        .category("BOOKING")
                        .title("Lịch hẹn còn 4 giờ")
                        .content(
                                "Hủy trước mốc 3 giờ để tránh "
                                + "bị trừ điểm uy tín."
                        )
                        .actionType("OPEN_BOOKING");


        // =====================================================
        // NHẮC LỊCH TRƯỚC 1 GIỜ
        // =====================================================

        case "BOOKING_REMINDER_SOON" ->

                builder
                        .category("BOOKING")
                        .title("Sắp đến giờ hẹn")
                        .content(
                                "Lịch hẹn bắt đầu sau 1 giờ. "
                                + "Hãy chuẩn bị tiếp nhận dịch vụ."
                        )
                        .actionType("OPEN_BOOKING");


        case "BOOKING_REMINDER_TOMORROW" ->

                builder
                        .category("BOOKING")
                        .title("Bạn có lịch hẹn sau 24 giờ")
                        .content(
                                "Hãy kiểm tra lại lịch hẹn của bạn."
                        )
                        .actionType("OPEN_BOOKING");


        case "BOOKING_ON_THE_WAY" ->

                builder
                        .category("BOOKING")
                        .title("Người thực hiện đang trên đường đến")
                        .content(
                                "Người thực hiện đã bắt đầu di chuyển "
                                        + "đến địa chỉ của bạn."
                        )
                        .actionType("OPEN_BOOKING");

        case "BOOKING_STAFF_NEARBY" ->

                builder
                        .category("BOOKING")
                        .title("Người thực hiện sắp đến nơi")
                        .content(
                                "Người thực hiện đang ở gần địa chỉ "
                                        + "của bạn. Hãy chuẩn bị tiếp nhận dịch vụ."
                        )
                        .actionType("OPEN_BOOKING");

        case "BOOKING_ARRIVAL_CONFIRMING" ->

                builder
                        .category("BOOKING")
                        .title("Xác nhận người thực hiện đã đến")
                        .content(
                                "Người thực hiện thông báo đã đến "
                                        + "địa điểm của bạn. Vui lòng xác nhận "
                                        + "khi hai bên đã gặp nhau."
                        )
                        .priority("IMPORTANT")
                        .actionRequired(true)
                        .actionType("CONFIRM_ARRIVAL")
                        .actionStatus("PENDING");

        case "BOOKING_ARRIVED" ->

                builder
                        .category("BOOKING")
                        .title("Đã xác nhận người thực hiện đến nơi")
                        .content(
                                "Ocean đã ghi nhận việc xác nhận "
                                        + "người thực hiện đến nơi."
                        )
                        .actionType("OPEN_BOOKING");

        case "BOOKING_IN_PROGRESS" ->

                builder
                        .category("BOOKING")
                        .title("Dịch vụ đã bắt đầu thực hiện")
                        .content(
                                "Người thực hiện đã bắt đầu tiến hành "
                                        + "dịch vụ của bạn."
                        )
                        .actionType("OPEN_BOOKING");

        case "BOOKING_COMPLETION_CONFIRMING" ->

                builder
                        .category("BOOKING")
                        .title("Vui lòng xác nhận hoàn thành dịch vụ")
                        .content(
                                "Người thực hiện đã gửi yêu cầu "
                                        + "nghiệm thu. Vui lòng kiểm tra kết quả "
                                        + "trước khi xác nhận."
                        )
                        .priority("IMPORTANT")
                        .actionRequired(true)
                        .actionType("CONFIRM_COMPLETION")
                        .actionStatus("PENDING");

        case "BOOKING_COMPLETED" ->

                builder
                        .category("BOOKING")
                        .title("Dịch vụ đã hoàn thành")
                        .content(
                                "Đơn dịch vụ của bạn đã hoàn thành. "
                                        + "Cảm ơn bạn đã sử dụng Ocean."
                        )
                        .actionType("OPEN_BOOKING");

// =====================================================
// PAYMENT & REFUND - BOOKING
// =====================================================

case "PAYMENT_PENDING" ->

        builder
                .category("PAYMENT_REFUND")
                .title("Chờ thanh toán")
                .content(
                        "Vui lòng hoàn tất thanh toán SePay "
                                + "trong 15 phút."
                )
                .actionType("OPEN_BOOKING");


case "PAYMENT_SUCCESS" ->

        builder
                .category("PAYMENT_REFUND")
                .title("Thanh toán thành công")
                .content(
                        "Ocean đã ghi nhận thanh toán "
                                + "cho đơn dịch vụ của bạn."
                )
                .actionType("OPEN_BOOKING");


case "PAYMENT_EXPIRED" ->

        builder
                .category("PAYMENT_REFUND")
                .title("Hết hạn thanh toán")
                .content(
                        "Đơn đã hết hạn thanh toán SePay "
                                + "và sẽ được tự động hủy."
                )
                .priority("IMPORTANT")
                .actionType("OPEN_BOOKING");


                // =====================================================
                // REFUND
                // =====================================================

                case "REFUND_PENDING" ->

                        builder
                                .category("PAYMENT_REFUND")
                                .title("Đang xử lý hoàn tiền")
                                .content(
                                        "Yêu cầu hoàn tiền của bạn "
                                                + "đang được xử lý."
                                )
                                .actionType("OPEN_BOOKING");


                case "REFUND_COMPLETED" ->

                        builder
                                .category("PAYMENT_REFUND")
                                .title("Hoàn tiền thành công")
                                .content(
                                        "Yêu cầu hoàn tiền của bạn "
                                                + "đã được hoàn tất."
                                )
                                .actionType("OPEN_BOOKING");


                case "REFUND_FAILED" ->

                        builder
                                .category("PAYMENT_REFUND")
                                .title("Hoàn tiền không thành công")
                                .content(
                                        "Yêu cầu hoàn tiền chưa thể hoàn tất. "
                                                + "Vui lòng kiểm tra chi tiết."
                                )
                                .priority("IMPORTANT")
                                .actionType("OPEN_BOOKING");
                        
                        case "REFUND_REVIEW_REQUIRED" ->

                                builder
                                        .category("PAYMENT_REFUND")
                                        .title("Hoàn tiền cần kiểm tra")
                                        .content(
                                                "Yêu cầu hoàn tiền cho đơn dịch vụ "
                                                        + "đang cần được kiểm tra thêm."
                                        )
                                        .priority("IMPORTANT")
                                        .actionType("OPEN_BOOKING");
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

        // =========================================================
        // BOOKING NOTIFICATION HELPERS
        // =========================================================

        private boolean isScheduledBooking(
                NotificationEventRequestDTO request
        ) {
        if (request == null || request.getData() == null) {
                return false;
        }

        Object bookingType =
                request.getData().get("bookingType");

        return bookingType != null
                && "SCHEDULED".equalsIgnoreCase(
                        bookingType.toString().trim()
                );
        }

        private String getBookingScheduledTime(
                NotificationEventRequestDTO request
        ) {
        if (request == null || request.getData() == null) {
                return null;
        }

        Object value =
                request.getData().get("scheduledTime");

        if (value == null || value.toString().isBlank()) {
                return null;
        }

        try {
                LocalDateTime scheduledTime =
                        LocalDateTime.parse(value.toString());

                return scheduledTime.format(
                        DateTimeFormatter.ofPattern(
                                "HH:mm 'ngày' dd/MM/yyyy"
                        )
                );

        } catch (DateTimeParseException exception) {
                return null;
        }
        }

        private String getBookingServiceName(
                NotificationEventRequestDTO request
        ) {
        if (request == null || request.getData() == null) {
                return "dịch vụ";
        }

        Object value =
                request.getData().get("serviceName");

        if (value == null || value.toString().isBlank()) {
                return "dịch vụ";
        }

        return value.toString().trim();
        }

        private String scheduledTimeDescription(
                NotificationEventRequestDTO request
        ) {
        String scheduledTime =
                getBookingScheduledTime(request);

        return scheduledTime == null
                ? ""
                : " vào lúc " + scheduledTime;
        }
}