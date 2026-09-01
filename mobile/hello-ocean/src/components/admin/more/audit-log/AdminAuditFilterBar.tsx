import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    AdminAuditCategory,
} from "./AdminAuditLogItem";

export type AdminAuditFilter =
    | "ALL"
    | AdminAuditCategory;

type Props = {
    value:
    AdminAuditFilter;

    onChange: (
        value: AdminAuditFilter,
    ) => void;
};

const FILTERS: {
    value:
    AdminAuditFilter;

    label: string;
}[] = [
        {
            value: "ALL",
            label: "Tất cả",
        },
        {
            value: "SECURITY",
            label: "Bảo mật",
        },
        {
            value: "MAINTENANCE",
            label: "Bảo trì",
        },
        {
            value: "NOTIFICATION",
            label: "Thông báo",
        },
        {
            value: "CONFIG",
            label: "Cấu hình",
        },
        {
            value: "ALERT",
            label: "Cảnh báo",
        },
    ];

export default function AdminAuditFilterBar({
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
