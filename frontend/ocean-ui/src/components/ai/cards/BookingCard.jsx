import {
    Calendar,
    FileText,
    MapPinned,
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


export default function BookingCard({
    booking,
    onViewDetail,
    onTrack,
}) {
    if (!booking) {
        return null;
    }

    const bookingId =
        booking.bookingId
        || booking.id;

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

    const totalPrice =
        booking.totalPrice;

    const rawServiceImage =
        booking.serviceImage
        || booking.packageImage
        || booking.imageUrl
        || booking.servicePackage?.imageUrl;

    const serviceImageUrl =
        rawServiceImage
            ? resolveApiUrl(rawServiceImage)
            : null;

    const canTrack = [
        "ON_THE_WAY",
        "ARRIVING",
    ].includes(status);

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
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
                        <Calendar
                            size={26}
                            className="text-pink-500"
                        />
                    )}
                </div>

                <div className="min-w-0 flex-1">
                    <h4 className="truncate text-sm font-bold text-[#21386A]">
                        {serviceName}
                    </h4>

                    <p className="mt-1 text-xs text-slate-600">
                        Mã đơn: #{bookingId}
                    </p>

                    <p className="truncate text-xs text-slate-600">
                        Nhà cung cấp: {providerName}
                    </p>

                    <p className="mt-1 text-xs font-semibold text-[#2F416D]">
                        {renderStatus(status)}
                    </p>

                    <p className="mt-1 text-xs font-bold text-emerald-600">
                        {formatMoney(totalPrice)}
                    </p>

                    <div className="mt-3 flex gap-2">
                        <button
                            type="button"
                            onClick={() =>
                                onViewDetail?.(booking)
                            }
                            className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#2F416D]/30 px-3 py-2 text-xs font-semibold text-[#2F416D]"
                        >
                            <FileText size={14} />
                            Chi tiết
                        </button>

                        {canTrack && (
                            <button
                                type="button"
                                onClick={() =>
                                    onTrack?.(booking)
                                }
                                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white"
                            >
                                <MapPinned size={14} />
                                Theo dõi
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
