package com.notification_service.service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Map;

import com.notification_service.dto.request.NotificationEventRequestDTO;
import com.notification_service.entity.Notification;

/**
 * Mẫu thông báo dành cho PROVIDER (chủ cửa hàng / nhân viên).
 * Mọi eventType ở đây bắt đầu bằng "PROVIDER_".
 */
final class ProviderNotificationTemplates {

    private ProviderNotificationTemplates() {
    }

    /** @return true nếu là event của provider và đã xử lý. */
    static boolean apply(
            Notification.NotificationBuilder builder,
            NotificationEventRequestDTO request,
            String eventType) {

        boolean scheduled = isScheduled(request);
        String time = scheduled ? scheduledTimeDescription(request) : "";
        String service = serviceName(request);

        switch (eventType) {

            case "PROVIDER_BOOKING_NEW" -> builder
                    .category("BOOKING")
                    .title(scheduled ? "Có lịch hẹn mới" : "Có đơn đặt mới")
                    .content(
                            scheduled
                                    ? "Bạn có lịch hẹn mới cho " + service + time
                                            + ". Vui lòng xác nhận hoặc từ chối."
                                    : "Bạn có đơn đặt mới cho " + service
                                            + ". Vui lòng xác nhận hoặc từ chối.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            case "PROVIDER_BOOKING_CANCELLED_BY_CUSTOMER" -> {
                Object reason = data(request, "reason");
                builder
                        .category("BOOKING")
                        .title(scheduled ? "Khách đã hủy lịch hẹn" : "Khách đã hủy đơn")
                        .content(
                                "Khách hàng đã hủy " + (scheduled ? "lịch hẹn" : "đơn")
                                        + " " + service + time
                                        + (reason == null ? "." : ". Lý do: " + reason + "."))
                        .priority("IMPORTANT")
                        .actionType("OPEN_PROVIDER_BOOKING");
            }

            case "PROVIDER_BOOKING_BOOM" -> builder
                    .category("BOOKING")
                    .title("Đơn kết thúc do khách không tiếp nhận")
                    .content("Đơn " + service + " đã kết thúc do khách hàng "
                            + "không tiếp nhận dịch vụ. Vui lòng xem chi tiết đơn.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            case "PROVIDER_ARRIVAL_CONFIRMED" -> builder
                    .category("BOOKING")
                    .title("Khách đã xác nhận bạn đến nơi")
                    .content("Khách hàng đã xác nhận người thực hiện đến nơi cho đơn "
                            + service + ". Bạn có thể bắt đầu dịch vụ.")
                    .actionType("OPEN_PROVIDER_BOOKING");

            case "PROVIDER_BOOKING_COMPLETED" -> builder
                    .category("BOOKING")
                    .title("Khách đã xác nhận hoàn thành")
                    .content("Khách hàng đã xác nhận hoàn thành đơn " + service + ".")
                    .actionType("OPEN_PROVIDER_BOOKING");

            case "PROVIDER_BOOKING_REMINDER_SOON" -> builder
                    .category("BOOKING")
                    .title("Sắp đến giờ hẹn")
                    .content("Lịch hẹn " + service + time
                            + " bắt đầu sau 1 giờ. Hãy chuẩn bị di chuyển.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            // Gửi cho NHÂN VIÊN được giao đơn
            case "PROVIDER_STAFF_ASSIGNED" -> builder
                    .category("BOOKING")
                    .title("Bạn được giao một đơn mới")
                    .content("Bạn vừa được giao thực hiện " + service + time + ".")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            case "PROVIDER_STAFF_BOOKING_CANCELLED" -> builder
                    .category("BOOKING")
                    .title("Đơn được giao cho bạn đã bị hủy")
                    .content("Đơn " + service + time
                            + " được giao cho bạn đã bị hủy. Bạn không cần thực hiện đơn này nữa.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            case "PROVIDER_STAFF_REMINDER_SOON" -> builder
                    .category("BOOKING")
                    .title("Sắp đến giờ làm")
                    .content("Đơn " + service + time
                            + " bắt đầu sau 1 giờ. Hãy chuẩn bị di chuyển.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            // Gửi cho NHÂN VIÊN khi khách xác nhận hoàn thành
            case "PROVIDER_STAFF_BOOKING_COMPLETED" -> builder
                    .category("BOOKING")
                    .title("Khách đã xác nhận hoàn thành")
                    .content("Khách hàng đã xác nhận hoàn thành đơn " + service
                            + " bạn thực hiện. Cảm ơn bạn!")
                    .actionType("OPEN_PROVIDER_BOOKING");

            // Gửi cho NHÂN VIÊN khi đơn kết thúc vì khách không tiếp nhận (boom)
            case "PROVIDER_STAFF_BOOKING_BOOM" -> builder
                    .category("BOOKING")
                    .title("Đơn kết thúc do khách không tiếp nhận")
                    .content("Đơn " + service + " bạn được giao đã kết thúc do khách hàng "
                            + "không tiếp nhận dịch vụ.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_BOOKING");

            // ===== NGHỈ PHÉP =====
            // Gửi cho PROVIDER khi nhân viên gửi yêu cầu nghỉ
            case "PROVIDER_LEAVE_REQUEST_NEW" -> builder
                    .category("LEAVE")
                    .title("Nhân viên xin nghỉ phép")
                    .content(textOr(request, "employeeName", "Một nhân viên")
                            + " gửi yêu cầu nghỉ" + leavePeriod(request)
                            + ". Vui lòng xem và duyệt.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_PROVIDER_LEAVE");

            // Gửi cho NHÂN VIÊN khi được duyệt
            case "PROVIDER_LEAVE_APPROVED" -> builder
                    .category("LEAVE")
                    .title("Yêu cầu nghỉ đã được duyệt")
                    .content("Yêu cầu nghỉ" + leavePeriod(request)
                            + " của bạn đã được duyệt.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_STAFF_LEAVE");

            // Gửi cho NHÂN VIÊN khi bị từ chối
            case "PROVIDER_LEAVE_REJECTED" -> {
                String note = textOr(request, "reviewNote", "");
                builder
                        .category("LEAVE")
                        .title("Yêu cầu nghỉ bị từ chối")
                        .content("Yêu cầu nghỉ" + leavePeriod(request)
                                + " của bạn đã bị từ chối"
                                + (note.isBlank() ? "." : ". Lý do: " + note + "."))
                        .priority("IMPORTANT")
                        .actionType("OPEN_STAFF_LEAVE");
            }

            // ===== KHIẾU NẠI MỚI =====
            // Gửi cho PROVIDER
            case "PROVIDER_COMPLAINT_NEW" -> {
                String complaintTitle = textOr(request, "complaintTitle", "");
                builder
                        .category("COMPLAINT")
                        .title("Có khiếu nại mới")
                        .content("Khách hàng vừa gửi khiếu nại"
                                + (complaintTitle.isBlank() ? "" : ": " + complaintTitle)
                                + ". Vui lòng xem và phản hồi.")
                        .priority("IMPORTANT")
                        .actionType("OPEN_PROVIDER_COMPLAINT");
            }

            // Gửi cho NHÂN VIÊN thực hiện đơn bị khiếu nại
            case "PROVIDER_STAFF_COMPLAINT_NEW" -> {
                String complaintTitle = textOr(request, "complaintTitle", "");
                builder
                        .category("COMPLAINT")
                        .title("Có khiếu nại liên quan đơn bạn thực hiện")
                        .content("Khách hàng vừa gửi khiếu nại"
                                + (complaintTitle.isBlank() ? "" : ": " + complaintTitle)
                                + ". Vui lòng xem và phản hồi.")
                        .priority("IMPORTANT")
                        .actionType("OPEN_STAFF_COMPLAINT");
            }

            // ===== KẾT QUẢ XỬ LÝ KHIẾU NẠI =====
            // Gửi cho PROVIDER khi admin chấp nhận khiếu nại
            case "PROVIDER_COMPLAINT_RESOLVED" -> {
                String complaintTitle = textOr(request, "complaintTitle", "");
                builder
                        .category("COMPLAINT")
                        .title("Khiếu nại đã được giải quyết")
                        .content("Quản trị viên đã chấp nhận khiếu nại"
                                + (complaintTitle.isBlank() ? "" : ": " + complaintTitle)
                                + ". Vui lòng xem chi tiết kết quả xử lý.")
                        .priority("IMPORTANT")
                        .actionType("OPEN_PROVIDER_COMPLAINT");
            }

            // Gửi cho PROVIDER khi admin từ chối khiếu nại
            case "PROVIDER_COMPLAINT_REJECTED" -> {
                String complaintTitle = textOr(request, "complaintTitle", "");
                builder
                        .category("COMPLAINT")
                        .title("Khiếu nại đã bị từ chối")
                        .content("Quản trị viên đã từ chối khiếu nại"
                                + (complaintTitle.isBlank() ? "" : ": " + complaintTitle)
                                + ". Cửa hàng không bị áp dụng biện pháp xử lý.")
                        .priority("IMPORTANT")
                        .actionType("OPEN_PROVIDER_COMPLAINT");
            }

            // Gửi cho PROVIDER khi bị áp dụng biện pháp xử lý
            case "PROVIDER_COMPLAINT_PENALTY" -> {
                String complaintTitle = textOr(request, "complaintTitle", "");
                Object reason = data(request, "reason");
                builder
                        .category("COMPLAINT")
                        .title("Khiếu nại được chấp nhận, cửa hàng bị xử lý")
                        .content("Quản trị viên đã chấp nhận khiếu nại"
                                + (complaintTitle.isBlank() ? "" : ": " + complaintTitle)
                                + ". Cửa hàng bị áp dụng biện pháp xử lý"
                                + (reason == null ? "." : ". Lý do: " + reason + "."))
                        .priority("IMPORTANT")
                        .actionType("OPEN_PROVIDER_COMPLAINT");
            }

            // ===== ĐÁNH GIÁ MỚI =====
            // Gửi cho PROVIDER
            case "PROVIDER_REVIEW_NEW" -> builder
                    .category("REVIEW")
                    .title("Có đánh giá mới")
                    .content("Khách hàng vừa đánh giá" + ratingText(request)
                            + " cho " + service + ".")
                    .actionType("OPEN_PROVIDER_REVIEW");

            // Gửi cho NHÂN VIÊN thực hiện đơn được đánh giá
            case "PROVIDER_STAFF_REVIEW_NEW" -> builder
                    .category("REVIEW")
                    .title("Bạn có đánh giá mới")
                    .content("Khách hàng vừa đánh giá" + ratingText(request)
                            + " cho đơn " + service + " bạn đã thực hiện.")
                    .actionType("OPEN_STAFF_REVIEW");

            // ===== LƯƠNG =====
            // Gửi cho NHÂN VIÊN khi chủ shop bấm "đã trả"
            case "PROVIDER_PAYROLL_PAID" -> builder
                    .category("PAYROLL")
                    .title("Bạn đã được trả lương")
                    .content("Chủ shop đã thanh toán " + payrollAmountText(request)
                            + " tiền hoa hồng cho bạn. Vui lòng kiểm tra bảng lương.")
                    .priority("IMPORTANT")
                    .actionType("OPEN_STAFF_PAYROLL");

            // ===== VÍ PROVIDER =====
            case "WALLET_PAYOUT_RECEIVED" -> builder
                    .category("WALLET")
                    .title("Bạn nhận được tiền từ đơn hàng")
                    .content("Ví OceanPay của bạn vừa nhận "
                            + textOr(request, "amount", "0")
                            + "đ từ đơn #SO" + textOr(request, "bookingId", "")
                            + " (đã trừ phí sàn).")
                    .priority("IMPORTANT")
                    .actionType("OPEN_WALLET_TRANSACTION");

            case "WALLET_PLATFORM_FEE_DEDUCTED" -> builder
                    .category("WALLET")
                    .title("Phí sàn đơn tiền mặt")
                    .content("Phí sàn "
                            + textOr(request, "amount", "0")
                            + "đ của đơn tiền mặt #SO" + textOr(request, "bookingId", "")
                            + " đã được trừ vào ví OceanPay.")
                    .actionType("OPEN_WALLET_TRANSACTION");

            default -> {
                return false;
            }
        }

        return true;
    }

    // ---------------------------------------------------------

    private static Object data(NotificationEventRequestDTO request, String key) {
        Map<String, Object> data = request == null ? null : request.getData();
        return data == null ? null : data.get(key);
    }

    private static boolean isScheduled(NotificationEventRequestDTO request) {
        Object type = data(request, "bookingType");
        return type != null && "SCHEDULED".equalsIgnoreCase(type.toString().trim());
    }

    private static String serviceName(NotificationEventRequestDTO request) {
        Object value = data(request, "serviceName");
        return value == null || value.toString().isBlank()
                ? "dịch vụ"
                : value.toString().trim();
    }

    private static String scheduledTimeDescription(NotificationEventRequestDTO request) {
        Object value = data(request, "scheduledTime");

        if (value == null || value.toString().isBlank()) {
            return "";
        }

        try {
            LocalDateTime time = LocalDateTime.parse(value.toString());
            return " vào lúc " + time.format(
                    DateTimeFormatter.ofPattern("HH:mm 'ngày' dd/MM/yyyy"));
        } catch (DateTimeParseException exception) {
            return "";
        }
    }

    private static String textOr(
            NotificationEventRequestDTO request,
            String key,
            String fallback) {
        Object value = data(request, key);
        return value == null || value.toString().isBlank()
                ? fallback
                : value.toString().trim();
    }

    /**
     * " ngày dd/MM/yyyy", " từ ngày A đến ngày B" hoặc " từ HH:mm đến HH:mm ngày
     * ...".
     */
    private static String leavePeriod(NotificationEventRequestDTO request) {
        try {
            LocalDateTime start = LocalDateTime.parse(String.valueOf(data(request, "startDateTime")));
            LocalDateTime end = LocalDateTime.parse(String.valueOf(data(request, "endDateTime")));

            DateTimeFormatter day = DateTimeFormatter.ofPattern("dd/MM/yyyy");
            DateTimeFormatter hm = DateTimeFormatter.ofPattern("HH:mm");

            if ("HOURLY".equalsIgnoreCase(String.valueOf(data(request, "leaveType")))) {
                return " từ " + start.format(hm) + " đến " + end.format(hm)
                        + " ngày " + start.format(day);
            }

            if (start.toLocalDate().equals(end.toLocalDate())) {
                return " ngày " + start.format(day);
            }

            return " từ ngày " + start.format(day)
                    + " đến ngày " + end.format(day);

        } catch (Exception exception) {
            return "";
        }
    }

    /** " 5 sao" hoặc rỗng nếu không có số sao. */
    private static String ratingText(NotificationEventRequestDTO request) {
        Object value = data(request, "rating");

        if (value == null || value.toString().isBlank()) {
            return "";
        }

        try {
            return " " + (int) Double.parseDouble(value.toString().trim()) + " sao";
        } catch (NumberFormatException exception) {
            return "";
        }
    }

    /** "1.250.000đ" hoặc "lương" nếu thiếu số tiền. */
    private static String payrollAmountText(NotificationEventRequestDTO request) {
        Object value = data(request, "paidAmount");

        if (value == null || value.toString().isBlank()) {
            return "lương";
        }

        try {
            long amount = Math.round(Double.parseDouble(value.toString().trim()));
            return String.format("%,d", amount).replace(',', '.') + "đ";
        } catch (NumberFormatException exception) {
            return "lương";
        }
    }
}
