import {
    Clock3,
    Star,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    ProviderService,
} from "../../../../types/admin/providerDetail";
import AdminBadge from "../../common/AdminBadge";

type ProviderServiceCardProps = {
    service: ProviderService;
    horizontal?: boolean;
    onPress?: () => void;
};

export default function ProviderServiceCard({
    service,
    horizontal = false,
    onPress,
}: ProviderServiceCardProps) {
    const discountPercent =
        getDiscountPercent(service);

    const status =
        getServiceStatus(service.status);

    return (
        <Pressable
            onPress={onPress}
            className={`overflow-hidden rounded-lg border border-border bg-white active:opacity-80 ${horizontal
                ? "mr-3 w-44"
                : "w-[49%]"
                }`}
        >
            <View className="relative">
                <Image
                    source={{
                        uri: service.imageUrl,
                    }}
                    className="h-36 w-full bg-background"
                    resizeMode="cover"
                />

                <View className="absolute left-2 top-2">
                    <AdminBadge
                        label={status.label}
                        variant={status.variant}
                        compact
                    />
                </View>

                {discountPercent > 0 && (
                    <View className="absolute right-2 top-2 rounded-md bg-danger px-2 py-1">
                        <Text className="text-[10px] font-black text-white">
                            -{discountPercent}%
                        </Text>
                    </View>
                )}
            </View>

            <View className="p-2.5">
                {/* Tên */}
                <Text
                    numberOfLines={2}
                    ellipsizeMode="tail"
                    className="text-[13px] font-bold leading-4 text-text"
                >
                    {service.serviceName}
                </Text>

                {/* Giá */}
                <Text className="mt-1 text-[15px] font-black text-danger">
                    {formatCurrency(service.price)}
                </Text>

                {!!service.originalPrice && (
                    <Text
                        numberOfLines={1}
                        className="text-[10px] text-text-secondary line-through"
                    >
                        {formatCurrency(
                            service.originalPrice,
                        )}
                    </Text>
                )}

                {/* Rating + Booking */}
                <View className="mt-2 flex-row items-center justify-between">
                    <View className="flex-row items-center gap-1">
                        <Star
                            size={12}
                            color="#F59E0B"
                            fill="#F59E0B"
                        />

                        <Text className="text-[10px] font-bold text-text">
                            {service.rating.toFixed(
                                1,
                            )}
                        </Text>
                    </View>

                    <Text
                        numberOfLines={1}
                        className="text-[10px] text-text-secondary"
                    >
                        {service.bookingCount} đặt
                    </Text>
                </View>

                {/* Thời gian */}
                <View className="mt-1 flex-row items-center gap-1">
                    <Clock3
                        size={11}
                        color="#64748B"
                    />

                    <Text
                        numberOfLines={1}
                        ellipsizeMode="tail"
                        className="flex-1 text-[10px] text-text-secondary"
                    >
                        {
                            service.estimatedDuration
                        }
                    </Text>
                </View>
            </View>
        </Pressable>
    );
}

function getDiscountPercent(
    service: ProviderService,
) {
    if (
        !service.originalPrice ||
        service.originalPrice <=
        service.price
    ) {
        return 0;
    }

    return Math.round(
        ((service.originalPrice -
            service.price) /
            service.originalPrice) *
        100,
    );
}

function getServiceStatus(
    status: ProviderService["status"],
): {
    label: string;
    variant:
    | "success"
    | "warning"
    | "danger";
} {
    switch (status) {
        case "ACTIVE":
            return {
                label: "Đang hoạt động",
                variant: "success",
            };

        case "PENDING":
            return {
                label: "Chờ duyệt",
                variant: "warning",
            };

        case "HIDDEN":
            return {
                label: "Đã ẩn",
                variant: "danger",
            };
    }
}

function formatCurrency(
    value: number,
) {
    return `${value.toLocaleString(
        "vi-VN",
    )}đ`;
}
