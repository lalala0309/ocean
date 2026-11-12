import {
    CalendarDays,
    CreditCard,
    FileText,
    MapPinned,
    Store,
} from "lucide-react";

import {
    resolveApiUrl,
} from "../../../api/apiClient";


const formatMoney = (value) => {
    if (
        value === null
        || value === undefined
    ) {
        return "Chưa có giá";
    }

    return (
        Number(value).toLocaleString("vi-VN")
        + "đ"
    );
};


export default function BookingDetailCard({
    booking,
    onTrack,
}) {
    if (
        !booking
        || typeof booking !== "object"
    ) {
        return null;
    }

    const bookingId =
        booking.bookingId
        || booking.id
        || "Không rõ";

    const serviceName =
        booking.serviceName
        || booking.packageName
        || booking.servicePackageName
        || "Dịch vụ đã đặt";

    const providerName =
        booking.providerName
        || booking.shopName
        || "Chưa có nhà cung cấp";

    const status =
        booking.status
        || "UNKNOWN";

    const paymentStatus =
        booking.paymentStatus
        || "UNKNOWN";

    const paymentMethod =
        booking.paymentMethod
        || "COD";

    const totalPrice =
        booking.totalPrice;

    const note =
        booking.note
        || booking.customerNote
        || "";

    const scheduledTime =
        booking.scheduledTime
        || booking.bookingTime
        || booking.createdAt;

    const rawServiceImage =
        booking.serviceImage
        || booking.packageImage
        || booking.imageUrl
        || booking.servicePackage?.imageUrl;

    const serviceImageUrl =
        rawServiceImage
            ? resolveApiUrl(rawServiceImage)
            : null;


    const formatDateTime = (value) => {
        if (!value) {
            return "Chưa có thời gian";
        }

        try {
            return new Date(value).toLocaleString(
                "vi-VN",
                {
                    hour: "2-digit",
                    minute: "2-digit",
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                }
            );
        } catch {
            return value;
        }
    };


    const renderStatus = (value) => {
        switch (value) {
            case "PENDING":
                return "Đang chờ xác nhận";

            case "CONFIRMED":
                return "Đã xác nhận";

            case "ASSIGNED":
                return "Đã phân công";

            case "ON_THE_WAY":
            case "ARRIVING":
                return "Nhân viên đang đến";

            case "ARRIVED":
                return "Nhân viên đã đến";

            case "IN_PROGRESS":
                return "Đang thực hiện";

            case "COMPLETION_CONFIRMING":
                return "Chờ xác nhận hoàn thành";

            case "COMPLETED":
                return "Đã hoàn thành";

            case "CANCELLED":
                return "Đã hủy";

            case "REJECTED":
                return "Đã từ chối";

            default:
                return value || "Không rõ";
        }
    };


    const renderPaymentStatus = (value) => {
        switch (value?.toUpperCase()) {
            case "PAID":
                return "Đã thanh toán";

            case "UNPAID":
                return "Chưa thanh toán";

            case "REFUNDED":
                return "Đã hoàn tiền";

            default:
                return value || "Không rõ";
        }
    };


    const canTrack = [
        "ON_THE_WAY",
        "ARRIVING",
    ].includes(status);


    return (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex gap-3">
                <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                    {serviceImageUrl ? (
                        <img
                            src={serviceImageUrl}
                            alt={serviceName}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                                e.currentTarget.style.display =
                                    "none";
                            }}
                        />
                    ) : (
                        <CalendarDays
                            size={26}
                            className="text-pink-500"
                        />
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <h4 className="line-clamp-2 text-sm font-bold text-[#21386A]">
                        {serviceName}
                    </h4>

                    <p className="mt-1 text-xs text-slate-600">
                        Mã đơn: #{bookingId}
                    </p>

                    <p className="mt-1 text-xs font-semibold text-[#2F416D]">
                        {renderStatus(status)}
                    </p>
                </div>
            </div>

            <div className="mt-3 space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                    <Store
                        size={14}
                        className="text-slate-400"
                    />

                    <span className="truncate">
                        Nhà cung cấp: {providerName}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <CalendarDays
                        size={14}
                        className="text-slate-400"
                    />

                    <span>
                        Lịch hẹn: {formatDateTime(scheduledTime)}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <CreditCard
                        size={14}
                        className="text-slate-400"
                    />

                    <span>
                        Thanh toán: {renderPaymentStatus(paymentStatus)} · {paymentMethod}
                    </span>
                </div>

                <p className="font-bold text-emerald-600">
                    Tổng tiền: {formatMoney(totalPrice)}
                </p>

                {note && (
                    <div className="flex items-start gap-2 rounded-lg bg-slate-50 p-2">
                        <FileText
                            size={14}
                            className="mt-0.5 shrink-0 text-slate-400"
                        />

                        <p className="line-clamp-2 text-[11px] italic text-slate-500">
                            {note}
                        </p>
                    </div>
                )}
            </div>

            {canTrack && (
                <button
                    type="button"
                    onClick={() =>
                        onTrack?.(booking)
                    }
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white"
                >
                    <MapPinned size={14} />
                    Theo dõi nhân viên
                </button>
            )}
        </div>
    );
}
