import {
    Search,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

export type AdminTraceStatusFilter =
    | "ALL"
    | "SUCCESS"
    | "SLOW"
    | "ERROR"
    | "TIMEOUT";

type Props = {
    searchText: string;

    onSearchChange: (
        value: string,
    ) => void;

    status:
    AdminTraceStatusFilter;

    onStatusChange: (
        value:
            AdminTraceStatusFilter,
    ) => void;
};

const STATUS_OPTIONS: {
    label: string;

    value:
    AdminTraceStatusFilter;
}[] = [
        {
            label:
                "Tất cả",
            value:
                "ALL",
        },
        {
            label:
                "Thành công",
            value:
                "SUCCESS",
        },
        {
            label:
                "Chậm",
            value:
                "SLOW",
        },
        {
            label:
                "Lỗi",
            value:
                "ERROR",
        },
        {
            label:
                "Timeout",
            value:
                "TIMEOUT",
        },
    ];

export default function AdminTraceFilterBar({
    searchText,
    onSearchChange,
    status,
    onStatusChange,
}: Props) {
    return (
        <View className="gap-3">
            <View className="flex-row items-center gap-3 rounded-lg border border-border bg-white px-4">
                <Search
                    size={17}
                    color="#64748B"
                />

                <TextInput
                    value={
                        searchText
                    }
                    onChangeText={
                        onSearchChange
                    }
                    placeholder="Trace ID, Booking ID, Payment ID..."
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    autoCorrect={
                        false
                    }
                    className="h-12 flex-1 text-sm text-text"
                />
            </View>

            <View className="flex-row flex-wrap gap-2">
                {STATUS_OPTIONS.map(
                    (item) => {
                        const active =
                            status ===
                            item.value;

                        return (
                            <Pressable
                                key={
                                    item.value
                                }
                                onPress={() => {
                                    onStatusChange(
                                        item.value,
                                    );
                                }}
                                className={`rounded-md border px-3 py-2 ${active
                                    ? "border-[#587C8D] bg-[#587C8D]"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-[10px] font-semibold ${active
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
        </View>
    );
}
