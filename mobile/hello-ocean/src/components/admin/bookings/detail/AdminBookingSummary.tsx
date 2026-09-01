import {
    CalendarDays,
    CircleDollarSign,
    ImageIcon,
    MapPin,
} from "lucide-react-native";
import {
    Image,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingDetail,
} from "../../../../types/admin/bookingDetail";
import AdminBookingStatusBadge from "../AdminBookingStatusBadge";

type AdminBookingSummaryProps = {
    booking: AdminBookingDetail;
};

export default function AdminBookingSummary({
    booking,
}: AdminBookingSummaryProps) {
    return (
        <View className="border-b border-border bg-white px-4 py-4">
            <View className="flex-row items-start gap-3">
                {/* Ảnh dịch vụ */}
                <View className="h-20 w-20 overflow-hidden rounded-xl bg-sky">
                    {booking.serviceImageUrl ? (
                        <Image
                            source={{
                                uri: booking.serviceImageUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <View className="flex-1 items-center justify-center">
                            <ImageIcon
                                size={26}
                                color="#2F416D"
                            />
                        </View>
                    )}
                </View>

                {/* Nội dung */}
                <View className="flex-1">
                    <View className="flex-row items-start gap-2">
                        <View className="flex-1">
                            <Text className="text-[11px] font-black text-primary">
                                {booking.bookingCode}
                            </Text>

                            <Text
                                numberOfLines={2}
                                ellipsizeMode="tail"
                                className="mt-1 text-lg font-black leading-6 text-text"
                            >
                                {booking.serviceName}
                            </Text>
                        </View>

                        <AdminBookingStatusBadge
                            status={booking.status}
                        />
                    </View>

                    <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        className="mt-1 text-xs font-semibold text-text-secondary"
                    >
                        {booking.packageName}
                    </Text>
                </View>
            </View>

            {/* Thông tin nhanh */}
            <View className="mt-4 flex-row flex-wrap items-center gap-x-4 gap-y-2">
                <View className="flex-row items-center gap-1.5">
                    <CircleDollarSign
                        size={15}
                        color="#DC2626"
                    />

                    <Text className="text-sm font-black text-danger">
                        {formatCurrency(
                            booking.totalAmount,
                        )}
                    </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                    <CalendarDays
                        size={14}
                        color="#64748B"
                    />

                    <Text className="text-xs text-text-secondary">
                        {formatDateTime(
                            booking.createdAt,
                        )}
                    </Text>
                </View>

                <View className="flex-row items-center gap-1.5">
                    <MapPin
                        size={14}
                        color="#64748B"
                    />

                    <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        className="max-w-[180px] text-xs text-text-secondary"
                    >
                        {booking.ward},{" "}
                        {booking.province}
                    </Text>
                </View>
            </View>
        </View>
    );
}

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
