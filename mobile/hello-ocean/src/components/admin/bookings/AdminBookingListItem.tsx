import {
    CalendarDays,
    Camera,
    ChevronRight,
    MapPin,
    Star,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminBooking,
} from "../../../types/admin/booking";
import AdminBookingStatusBadge from "./AdminBookingStatusBadge";

type Props = {
    booking: AdminBooking;
    showDivider?: boolean;
    onPress?: () => void;
};

export default function AdminBookingListItem({
    booking,
    showDivider = false,
    onPress,
}: Props) {
    const completed =
        booking.status === "COMPLETED";

    return (
        <Pressable
            onPress={onPress}
            className={`flex-row gap-2 px-3 py-3 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-[76px] w-[76px] overflow-hidden rounded-xl bg-sky">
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
                        <Text className="font-black text-primary">
                            DV
                        </Text>
                    </View>
                )}
            </View>

            <View className="flex-1">
                <View className="flex-row items-start gap-2">
                    <View className="flex-1">
                        <Text
                            numberOfLines={1}
                            className="text-[10px] font-bold text-primary"
                        >
                            {booking.bookingCode}
                        </Text>

                        <Text
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            className="mt-1 text-sm font-black text-text"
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
                    className="mt-1 text-[11px] text-text-secondary"
                >
                    {booking.packageName}
                </Text>

                <View className="mt-2 flex-row items-center justify-between gap-2">
                    <Text className="text-sm font-black text-danger">
                        {formatCurrency(
                            booking.totalAmount,
                        )}
                    </Text>

                    <View className="flex-row items-center gap-1">
                        <MapPin
                            size={12}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="max-w-[130px] text-[10px] text-text-secondary"
                        >
                            {booking.ward},{" "}
                            {booking.province}
                        </Text>
                    </View>
                </View>

                <View className="mt-2 flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                        <View className="flex-row items-center gap-1">
                            <CalendarDays
                                size={12}
                                color="#64748B"
                            />

                            <Text className="text-[10px] text-text-secondary">
                                {formatDateTime(
                                    booking.createdAt,
                                )}
                            </Text>
                        </View>

                        {completed &&
                            booking.hasAcceptance && (
                                <View className="flex-row items-center gap-1">
                                    <Camera
                                        size={12}
                                        color="#059669"
                                    />

                                    <Text className="text-[10px] font-bold text-success">
                                        Có nghiệm thu
                                    </Text>
                                </View>
                            )}
                    </View>

                    <ChevronRight
                        size={17}
                        color="#64748B"
                    />
                </View>

                {completed &&
                    booking.reviewRating != null && (
                        <View className="mt-2 flex-row items-center gap-1">
                            <Star
                                size={12}
                                color="#F59E0B"
                                fill="#F59E0B"
                            />

                            <Text className="text-[10px] font-bold text-text">
                                {booking.reviewRating.toFixed(
                                    1,
                                )}
                            </Text>

                            <Text className="text-[10px] text-text-secondary">
                                Đã đánh giá
                            </Text>
                        </View>
                    )}
            </View>
        </Pressable>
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
        hour: "2-digit",
        minute: "2-digit",
    });
}
