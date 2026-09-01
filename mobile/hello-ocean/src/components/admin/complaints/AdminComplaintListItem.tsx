import {
    AlertTriangle,
    ChevronRight,
    Clock3,
    MessageSquareWarning,
    Store,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ComplaintStatus =
    | "NEW"
    | "UNDER_REVIEW"
    | "RESOLVED"
    | "REJECTED";

export type ComplaintPriority =
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "URGENT";

export type AdminComplaintListItemData = {
    id: number;

    code: string;

    title: string;

    customerName: string;

    providerName: string;

    status: ComplaintStatus;

    priority: ComplaintPriority;

    createdAt: string;
};

type Props = {
    complaint:
    AdminComplaintListItemData;

    onPress?: () => void;
};

export default function AdminComplaintListItem({
    complaint,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="mb-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <MessageSquareWarning
                        size={20}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[15px] font-black text-text">
                                {complaint.code}
                            </Text>

                            <Text
                                numberOfLines={2}
                                className="mt-1 text-sm font-bold text-text"
                            >
                                {complaint.title}
                            </Text>
                        </View>

                        <StatusBadge
                            status={
                                complaint.status
                            }
                        />
                    </View>

                    <View className="mt-3 flex-row items-center gap-2">
                        <UserRound
                            size={14}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-xs text-text-secondary"
                        >
                            {
                                complaint.customerName
                            }
                        </Text>
                    </View>

                    <View className="mt-2 flex-row items-center gap-2">
                        <Store
                            size={14}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-xs text-text-secondary"
                        >
                            {
                                complaint.providerName
                            }
                        </Text>
                    </View>
                </View>
            </View>

            <View className="mt-4 flex-row items-center border-t border-border pt-3">
                <PriorityBadge
                    priority={
                        complaint.priority
                    }
                />

                <View className="ml-3 flex-row items-center gap-1.5">
                    <Clock3
                        size={13}
                        color="#64748B"
                    />

                    <Text className="text-[11px] text-text-secondary">
                        {
                            complaint.createdAt
                        }
                    </Text>
                </View>

                <View className="flex-1" />

                <ChevronRight
                    size={18}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function StatusBadge({
    status,
}: {
    status: ComplaintStatus;
}) {
    const config = {
        NEW: {
            label: "CHỜ XỬ LÝ",
            style:
                "bg-amber-50",
            text:
                "text-amber-700",
        },

        UNDER_REVIEW: {
            label: "ĐANG XỬ LÝ",
            style:
                "bg-sky",
            text:
                "text-primary",
        },

        RESOLVED: {
            label: "ĐÃ GIẢI QUYẾT",
            style:
                "bg-emerald-50",
            text:
                "text-success",
        },

        REJECTED: {
            label: "ĐÃ TỪ CHỐI",
            style:
                "bg-slate-100",
            text:
                "text-slate-600",
        },
    }[status];

    return (
        <View
            className={`rounded-lg px-2.5 py-1 ${config.style}`}
        >
            <Text
                className={`text-[9px] font-black ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

function PriorityBadge({
    priority,
}: {
    priority: ComplaintPriority;
}) {
    const label = {
        LOW: "Thấp",
        MEDIUM: "Trung bình",
        HIGH: "Cao",
        URGENT: "Khẩn cấp",
    }[priority];

    return (
        <View className="flex-row items-center gap-1 rounded-lg bg-background px-2 py-1">
            <AlertTriangle
                size={11}
                color={
                    priority === "URGENT" ||
                        priority === "HIGH"
                        ? "#DC2626"
                        : "#D97706"
                }
            />

            <Text className="text-[10px] font-bold text-text-secondary">
                {label}
            </Text>
        </View>
    );
}
