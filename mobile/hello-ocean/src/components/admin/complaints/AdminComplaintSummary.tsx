import type {
    LucideIcon,
} from "lucide-react-native";

import {
    CheckCircle2,
    Clock3,
    SearchCheck,
    XCircle,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

type Item = {
    label: string;
    value: string;
    icon: LucideIcon;
};

const ITEMS: Item[] = [
    {
        label: "Chờ xử lý",
        value: "8",
        icon: Clock3,
    },
    {
        label: "Đang xử lý",
        value: "5",
        icon: SearchCheck,
    },
    {
        label: "Đã giải quyết",
        value: "31",
        icon: CheckCircle2,
    },
    {
        label: "Đã từ chối",
        value: "6",
        icon: XCircle,
    },
];

export default function AdminComplaintSummary() {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            <View className="flex-row border-b border-border">
                <SummaryItem
                    item={ITEMS[0]}
                    showRightDivider
                />

                <SummaryItem
                    item={ITEMS[1]}
                />
            </View>

            <View className="flex-row">
                <SummaryItem
                    item={ITEMS[2]}
                    showRightDivider
                />

                <SummaryItem
                    item={ITEMS[3]}
                />
            </View>
        </View>
    );
}

function SummaryItem({
    item,
    showRightDivider = false,
}: {
    item: Item;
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
