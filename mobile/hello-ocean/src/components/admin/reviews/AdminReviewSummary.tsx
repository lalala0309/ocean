import type {
    LucideIcon,
} from "lucide-react-native";

import {
    AlertTriangle,
    EyeOff,
    MessageSquareWarning,
    Star,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

type SummaryItem = {
    label: string;
    value: string;
    icon: LucideIcon;
};

const ITEMS: SummaryItem[] = [
    {
        label: "Tổng đánh giá",
        value: "2.846",
        icon: Star,
    },
    {
        label: "Bị báo cáo",
        value: "12",
        icon: MessageSquareWarning,
    },
    {
        label: "Cần xem xét",
        value: "7",
        icon: AlertTriangle,
    },
    {
        label: "Đã ẩn",
        value: "18",
        icon: EyeOff,
    },
];

export default function AdminReviewSummary() {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            <View className="flex-row border-b border-border">
                <SummaryItemView
                    item={ITEMS[0]}
                    showRightDivider
                />

                <SummaryItemView
                    item={ITEMS[1]}
                />
            </View>

            <View className="flex-row">
                <SummaryItemView
                    item={ITEMS[2]}
                    showRightDivider
                />

                <SummaryItemView
                    item={ITEMS[3]}
                />
            </View>
        </View>
    );
}

function SummaryItemView({
    item,
    showRightDivider = false,
}: {
    item: SummaryItem;
    showRightDivider?: boolean;
}) {
    const Icon = item.icon;

    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <Text className="text-2xl font-black text-text">
                {item.value}
            </Text>

            <Text className="mt-1 text-[13px] font-bold text-text">
                {item.label}
            </Text>
        </View>
    );
}
