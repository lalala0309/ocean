import {
    Check,
    Clock3,
    X,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminBookingTimelineItem,
} from "../../../../types/admin/bookingDetail";

type Props = {
    items: AdminBookingTimelineItem[];
};

export default function AdminBookingTimeline({
    items,
}: Props) {
    return (
        <View className="rounded-2xl border border-border bg-white px-4 py-2">
            {items.map(
                (item, index) => {
                    const config =
                        getTimelineConfig(
                            item.status,
                        );

                    const last =
                        index ===
                        items.length - 1;

                    return (
                        <View
                            key={
                                item.timelineId
                            }
                            className="flex-row"
                        >
                            <View className="items-center">
                                <View
                                    className={`h-9 w-9 items-center justify-center rounded-full ${config.background}`}
                                >
                                    {item.status ===
                                        "FAILED" ? (
                                        <X
                                            size={17}
                                            color={
                                                config.color
                                            }
                                        />
                                    ) : item.status ===
                                        "PENDING" ? (
                                        <Clock3
                                            size={16}
                                            color={
                                                config.color
                                            }
                                        />
                                    ) : (
                                        <Check
                                            size={17}
                                            color={
                                                config.color
                                            }
                                        />
                                    )}
                                </View>

                                {!last && (
                                    <View className="min-h-12 w-px flex-1 bg-border" />
                                )}
                            </View>

                            <View className="flex-1 pb-5 pl-3 pt-1">
                                <Text
                                    className={`text-sm font-bold ${config.textClass}`}
                                >
                                    {
                                        item.title
                                    }
                                </Text>

                                {!!item.description && (
                                    <Text className="mt-1 text-xs leading-5 text-text-secondary">
                                        {
                                            item.description
                                        }
                                    </Text>
                                )}

                                {!!item.timestamp && (
                                    <Text className="mt-1.5 text-[10px] text-text-secondary">
                                        {formatDateTime(
                                            item.timestamp,
                                        )}
                                    </Text>
                                )}
                            </View>
                        </View>
                    );
                },
            )}
        </View>
    );
}

function getTimelineConfig(
    status: AdminBookingTimelineItem["status"],
) {
    switch (status) {
        case "COMPLETED":
            return {
                background:
                    "bg-success/10",
                color: "#059669",
                textClass:
                    "text-success",
            };

        case "CURRENT":
            return {
                background:
                    "bg-primary",
                color: "#FFFFFF",
                textClass:
                    "text-primary",
            };

        case "FAILED":
            return {
                background:
                    "bg-danger/10",
                color: "#DC2626",
                textClass:
                    "text-danger",
            };

        case "PENDING":
            return {
                background:
                    "bg-background",
                color: "#64748B",
                textClass:
                    "text-text-secondary",
            };
    }
}

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString("vi-VN");
}
