import type {
    LucideIcon,
} from "lucide-react-native";

import {
    CalendarCheck2,
    CreditCard,
    MessageSquareWarning,
    Star,
    Store,
    Users,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ExportDataType =
    | "USERS"
    | "PROVIDERS"
    | "BOOKINGS"
    | "PAYMENTS"
    | "REVIEWS"
    | "COMPLAINTS";

type ExportTypeItem = {
    value: ExportDataType;

    label: string;

    description: string;

    icon: LucideIcon;
};

type Props = {
    value: ExportDataType;

    onChange: (
        value: ExportDataType,
    ) => void;
};

const ITEMS: ExportTypeItem[] = [
    {
        value: "USERS",

        label: "Người dùng",

        description:
            "Tài khoản, trạng thái và thông tin quản trị",

        icon: Users,
    },

    {
        value: "PROVIDERS",

        label: "Nhà cung cấp",

        description:
            "Đối tác, loại hình và trạng thái hoạt động",

        icon: Store,
    },

    {
        value: "BOOKINGS",

        label: "Booking",

        description:
            "Đơn dịch vụ, trạng thái và giá trị Booking",

        icon: CalendarCheck2,
    },

    {
        value: "PAYMENTS",

        label: "Thanh toán",

        description:
            "Giao dịch, phương thức và trạng thái thanh toán",

        icon: CreditCard,
    },

    {
        value: "REVIEWS",

        label: "Đánh giá",

        description:
            "Điểm sao, nội dung và trạng thái kiểm duyệt",

        icon: Star,
    },

    {
        value: "COMPLAINTS",

        label: "Khiếu nại & tranh chấp",

        description:
            "Hồ sơ, trạng thái và kết quả xử lý",

        icon:
            MessageSquareWarning,
    },
];

export default function AdminExportDataTypeSelector({
    value,
    onChange,
}: Props) {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            {ITEMS.map(
                (
                    item,
                    index,
                ) => {
                    const Icon =
                        item.icon;

                    const active =
                        value ===
                        item.value;

                    const showDivider =
                        index !==
                        ITEMS.length -
                        1;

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
                            className={`relative flex-row items-center gap-3 px-4 py-3.5 active:bg-cream ${showDivider
                                ? "border-b border-border"
                                : ""
                                } ${active
                                    ? "bg-[#587C8D]/5"
                                    : "bg-white"
                                }`}
                        >
                            {/* Active line */}
                            {active && (
                                <View className="absolute bottom-0 left-0 top-0 w-[3px] bg-[#587C8D]" />
                            )}

                            {/* Icon */}
                            <View className="h-9 w-9 items-center justify-center">
                                <Icon
                                    size={19}
                                    color={
                                        active
                                            ? "#587C8D"
                                            : "#64748B"
                                    }
                                    strokeWidth={
                                        active
                                            ? 2.4
                                            : 2
                                    }
                                />
                            </View>

                            {/* Content */}
                            <View className="flex-1">
                                <Text
                                    className={`text-sm ${active
                                        ? "font-black text-[#587C8D]"
                                        : "font-bold text-text"
                                        }`}
                                >
                                    {
                                        item.label
                                    }
                                </Text>

                                <Text
                                    numberOfLines={
                                        1
                                    }
                                    className="mt-1 text-[11px] leading-4 text-text-secondary"
                                >
                                    {
                                        item.description
                                    }
                                </Text>
                            </View>

                            {/* Radio */}
                            <View
                                className={`h-5 w-5 items-center justify-center rounded-full border-2 ${active
                                    ? "border-[#587C8D]"
                                    : "border-slate-300"
                                    }`}
                            >
                                {active && (
                                    <View className="h-2.5 w-2.5 rounded-full bg-[#587C8D]" />
                                )}
                            </View>
                        </Pressable>
                    );
                },
            )}
        </View>
    );
}
