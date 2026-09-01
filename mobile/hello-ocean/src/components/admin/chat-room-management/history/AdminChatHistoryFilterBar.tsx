import {
    Pressable,
    ScrollView,
    Text,
} from "react-native";

export type ChatHistoryFilter =
    | "ALL"
    | "ROOM"
    | "MESSAGE"
    | "REPORT"
    | "RESTRICTION"
    | "ACCOUNT";

type Props = {
    value: ChatHistoryFilter;

    onChange: (
        value: ChatHistoryFilter,
    ) => void;
};

const FILTERS: {
    label: string;
    value: ChatHistoryFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Phòng chat",
            value: "ROOM",
        },
        {
            label: "Nội dung",
            value: "MESSAGE",
        },
        {
            label: "Báo cáo",
            value: "REPORT",
        },
        {
            label: "Hạn chế",
            value: "RESTRICTION",
        },
        {
            label: "Tài khoản",
            value: "ACCOUNT",
        },
    ];

export default function AdminChatHistoryFilterBar({
    value,
    onChange,
}: Props) {
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
                false
            }
            contentContainerStyle={{
                gap: 8,
            }}
        >
            {FILTERS.map(
                (filter) => {
                    const active =
                        filter.value ===
                        value;

                    return (
                        <Pressable
                            key={
                                filter.value
                            }
                            onPress={() => {
                                onChange(
                                    filter.value,
                                );
                            }}
                            className={`rounded-xl border px-4 py-2 ${active
                                ? "border-primary bg-primary"
                                : "border-border bg-white"
                                }`}
                        >
                            <Text
                                className={`text-xs font-bold ${active
                                    ? "text-white"
                                    : "text-text-secondary"
                                    }`}
                            >
                                {
                                    filter.label
                                }
                            </Text>
                        </Pressable>
                    );
                },
            )}
        </ScrollView>
    );
}
