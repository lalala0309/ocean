import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type SystemNotificationFilter =
    | "ALL"
    | "DRAFT"
    | "SCHEDULED"
    | "SENT"
    | "CANCELLED";

type Props = {
    value:
    SystemNotificationFilter;

    onChange: (
        value: SystemNotificationFilter,
    ) => void;
};

const FILTERS: {
    value:
    SystemNotificationFilter;

    label: string;
}[] = [
        {
            value: "ALL",
            label: "Tất cả",
        },
        {
            value: "DRAFT",
            label: "Bản nháp",
        },
        {
            value: "SCHEDULED",
            label: "Đã lên lịch",
        },
        {
            value: "SENT",
            label: "Đã gửi",
        },
        {
            value: "CANCELLED",
            label: "Đã hủy",
        },
    ];

export default function AdminSystemNotificationFilter({
    value,
    onChange,
}: Props) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
                false
            }
        >
            <View className="flex-row gap-2">
                {FILTERS.map(
                    (item) => {
                        const active =
                            value ===
                            item.value;

                        return (
                            <Pressable
                                key={
                                    item.value
                                }
                                onPress={() => {
                                    onChange(
                                        item.value,
                                    );
                                }}
                                className={`rounded-xl border px-3.5 py-2 ${active
                                    ? "border-primary bg-primary"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-xs font-medium ${active
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {
                                        item.label
                                    }
                                </Text>
                            </Pressable>
                        );
                    },
                )}
            </View>
        </ScrollView>
    );
}
