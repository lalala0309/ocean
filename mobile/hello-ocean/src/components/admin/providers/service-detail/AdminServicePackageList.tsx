import {
    Clock3,
    Star,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminServicePackage,
} from "../../../../types/admin/providerServiceDetail";

type Props = {
    packages: AdminServicePackage[];
};

export default function AdminServicePackageList({
    packages,
}: Props) {
    return (
        <View className="overflow-hidden rounded-xl border border-border bg-white">
            {packages.map(
                (item, index) => {
                    const finalPrice =
                        item.hasDiscount &&
                            item.discountedPrice
                            ? item.discountedPrice
                            : item.basePrice;

                    return (
                        <View
                            key={
                                item.packageId
                            }
                            className={`px-4 py-4 ${index <
                                packages.length - 1
                                ? "border-b border-border"
                                : ""
                                }`}
                        >
                            <Text className="text-sm font-black text-text">
                                {item.name}
                            </Text>

                            {!!item.description && (
                                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                                    {
                                        item.description
                                    }
                                </Text>
                            )}

                            <View className="mt-3 flex-row items-center justify-between gap-3">
                                <View className="flex-1">
                                    <View className="flex-row items-center gap-1">
                                        <Clock3
                                            size={13}
                                            color="#64748B"
                                        />

                                        <Text className="text-xs text-text-secondary">
                                            {
                                                item.durationMinutes
                                            }{" "}
                                            phút
                                        </Text>
                                    </View>

                                    <View className="mt-1 flex-row items-center gap-1">
                                        <Star
                                            size={12}
                                            color="#F59E0B"
                                            fill="#F59E0B"
                                        />

                                        <Text className="text-[11px] text-text-secondary">
                                            {item.ratingAvg.toFixed(
                                                1,
                                            )}{" "}
                                            ·{" "}
                                            {
                                                item.bookingCount
                                            }{" "}
                                            lượt đặt
                                        </Text>
                                    </View>
                                </View>

                                <View className="items-end">
                                    {item.hasDiscount &&
                                        item.discountedPrice && (
                                            <Text className="text-[11px] text-text-secondary line-through">
                                                {formatCurrency(
                                                    item.basePrice,
                                                )}
                                            </Text>
                                        )}

                                    <Text className="text-base font-black text-danger">
                                        {formatCurrency(
                                            finalPrice,
                                        )}
                                    </Text>
                                </View>
                            </View>
                        </View>
                    );
                },
            )}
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
