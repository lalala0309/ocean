import {
    Calendar,
    MapPinned,
} from "lucide-react";

import {
    resolveApiUrl,
} from "../../../api/apiClient";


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


export default function BookingStatusCard({
    booking,
    onTrack,
}) {
    const realBooking =
        booking?.booking
        || booking?.data
        || booking;

    if (
        !realBooking
        || typeof realBooking !== "object"
    ) {
        return null;
    }

    const bookingId =
        realBooking.bookingId
        || realBooking.id
        || "Không rõ";

    const serviceName =
        realBooking.serviceName
        || realBooking.packageName
        || realBooking.servicePackageName
        || "Dịch vụ đã đặt";

    const status =
        realBooking.status
        || "UNKNOWN";

    const rawServiceImage =
        realBooking.serviceImage
        || realBooking.packageImage
        || realBooking.imageUrl
        || realBooking.servicePackage?.imageUrl;

    const serviceImageUrl =
        rawServiceImage
            ? resolveApiUrl(rawServiceImage)
            : null;

    const canTrack = [
        "ON_THE_WAY",
        "ARRIVING",
    ].includes(status);

    return (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex gap-3">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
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
                            size={24}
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

                    <p className="mt-2 text-sm font-semibold text-[#2F416D]">
                        {renderStatus(status)}
                    </p>

                    {canTrack && (
                        <button
                            type="button"
                            onClick={() =>
                                onTrack?.(realBooking)
                            }
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#2F416D] px-3 py-2 text-xs font-semibold text-white"
                        >
                            <MapPinned size={14} />
                            Theo dõi nhân viên
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
