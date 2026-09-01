import {
    Clock3,
    MapPin,
    Star,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminProviderServiceDetail,
} from "../../../../types/admin/providerServiceDetail";
import AdminBadge from "../../common/AdminBadge";

type Props = {
    service: AdminProviderServiceDetail;
};

export default function AdminServiceOverview({
    service,
}: Props) {
    const lowestPrice =
        Math.min(
            ...service.packages.map(
                (item) =>
                    item.hasDiscount &&
                        item.discountedPrice
                        ? item.discountedPrice
                        : item.basePrice,
            ),
        );

    const status =
        getStatusConfig(
            service.status,
        );

    return (
        <View className="border-b border-border bg-white px-4 py-4">
            <View className="flex-row items-start gap-3">
                <Text className="flex-1 text-xl font-black leading-5 text-text">
                    {service.name}
                </Text>

                <AdminBadge
                    label={status.label}
                    variant={status.variant}
                    compact
                />
            </View>

            <Text className="mt-2 text-sm font-semibold text-primary">
                {service.categoryName}
            </Text>

            <View className="mt-3 flex-row flex-wrap items-center gap-x-4 gap-y-2">
                <View className="flex-row items-center gap-1">
                    <Star
                        size={15}
                        color="#F59E0B"
                        fill="#F59E0B"
                    />

                    <Text className="text-sm font-black text-text">
                        {service.ratingAvg.toFixed(
                            1,
                        )}
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        ({service.ratingCount} đánh giá)
                    </Text>
                </View>

                <Text className="text-xs font-semibold text-text-secondary">
                    {service.bookingCount} lượt đặt
                </Text>
            </View>

            <Text className="mt-4 text-2xl font-black text-danger">
                Từ{" "}
                {formatCurrency(
                    lowestPrice,
                )}
            </Text>

            <View className="mt-4 flex-row items-center gap-2">
                <MapPin
                    size={16}
                    color="#64748B"
                />

                <Text className="flex-1 text-sm text-text-secondary">
                    {service.location}
                </Text>
            </View>

            <View className="mt-2 flex-row items-center gap-2">
                <Clock3
                    size={16}
                    color="#64748B"
                />

                <Text className="text-sm text-text-secondary">
                    {
                        service.packages.length
                    }{" "}
                    gói dịch vụ
                </Text>
            </View>
        </View>
    );
}

function getStatusConfig(
    status: AdminProviderServiceDetail["status"],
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

        case "REJECTED":
            return {
                label: "Đã từ chối",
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
