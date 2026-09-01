import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    SystemNotificationAudience,
} from "./AdminSystemNotificationItem";

type Props = {
    value:
    SystemNotificationAudience;

    onChange: (
        value: SystemNotificationAudience,
    ) => void;
};

const OPTIONS: {
    value:
    SystemNotificationAudience;

    label: string;

    description: string;
}[] = [
        {
            value: "ALL",
            label: "Tất cả",
            description:
                "Toàn bộ người dùng Ocean",
        },
        {
            value: "USER",
            label: "Người dùng",
            description:
                "Khách hàng sử dụng dịch vụ",
        },
        {
            value: "PROVIDER",
            label: "Nhà cung cấp",
            description:
                "Cá nhân và tổ chức cung cấp dịch vụ",
        },
        {
            value: "STAFF",
            label: "Nhân viên",
            description:
                "Tài khoản Staff trong hệ thống",
        },
    ];

export default function AdminSystemNotificationAudienceSelector({
    value,
    onChange,
}: Props) {
    return (
        <View className="gap-2">
            {OPTIONS.map(
                (item) => {
                    const active =
                        item.value ===
                        value;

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
                            className={`rounded-xl border px-4 py-3 ${active
                                ? "border-primary bg-sky/40"
                                : "border-border bg-white"
                                }`}
                        >
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-sm font-medium text-text">
                                        {
                                            item.label
                                        }
                                    </Text>

                                    <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                                        {
                                            item.description
                                        }
                                    </Text>
                                </View>

                                <View
                                    className={`mt-1 h-4 w-4 items-center justify-center rounded-full border ${active
                                        ? "border-primary"
                                        : "border-slate-300"
                                        }`}
                                >
                                    {active ? (
                                        <View className="h-2 w-2 rounded-full bg-primary" />
                                    ) : null}
                                </View>
                            </View>
                        </Pressable>
                    );
                },
            )}
        </View>
    );
}
