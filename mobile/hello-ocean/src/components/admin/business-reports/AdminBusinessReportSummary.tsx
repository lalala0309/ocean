import {
    Text,
    View,
} from "react-native";

type SummaryItem = {
    label: string;

    value: string;

    description: string;
};

const ITEMS: SummaryItem[] =
    [
        {
            label:
                "Người dùng",

            value:
                "12.542",

            description:
                "+386 trong kỳ",
        },

        {
            label:
                "Booking",

            value:
                "3.284",

            description:
                "2.941 hoàn thành",
        },

        {
            label:
                "Doanh thu",

            value:
                "428,6M",

            description:
                "GMV trong kỳ",
        },

        {
            label:
                "Nhà cung cấp",

            value:
                "253",

            description:
                "218 đang hoạt động",
        },
    ];

export default function AdminBusinessReportSummary() {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            <View className="flex-row border-b border-border">
                <SummaryItemView
                    item={
                        ITEMS[0]
                    }
                    showRightDivider
                />

                <SummaryItemView
                    item={
                        ITEMS[1]
                    }
                />
            </View>

            <View className="flex-row">
                <SummaryItemView
                    item={
                        ITEMS[2]
                    }
                    showRightDivider
                />

                <SummaryItemView
                    item={
                        ITEMS[3]
                    }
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
    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-[12px] font-bold text-text-secondary">
                {
                    item.label
                }
            </Text>

            <Text className="mt-2 text-2xl font-black text-text">
                {
                    item.value
                }
            </Text>

            <Text
                numberOfLines={1}
                className="mt-1 text-[11px] text-text-secondary"
            >
                {
                    item.description
                }
            </Text>
        </View>
    );
}
