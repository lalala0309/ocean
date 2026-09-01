import {
    AlertTriangle,
    ChevronRight,
    Clock3,
    Flag,
    MessageCircleMore,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ChatReportStatus =
    | "PENDING"
    | "REVIEWING"
    | "RESOLVED"
    | "REJECTED";

export type ChatReportTargetType =
    | "MESSAGE"
    | "ROOM"
    | "USER";

export type AdminChatReportListItemData = {
    id: string;

    status: ChatReportStatus;

    targetType: ChatReportTargetType;

    reporterName: string;

    accusedName: string;

    roomId: string;

    reason: string;

    createdAt: string;
};

type Props = {
    report: AdminChatReportListItemData;

    onPress?: () => void;
};

export default function AdminChatReportListItem({
    report,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="mb-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <Flag
                        size={20}
                        color="#2F416D"
                        strokeWidth={2}
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[15px] font-black text-text">
                                {report.id}
                            </Text>

                            <Text className="mt-1 text-xs font-semibold text-primary">
                                {getTargetLabel(
                                    report.targetType,
                                )}
                            </Text>
                        </View>

                        <ReportStatusBadge
                            status={
                                report.status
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
                            Báo cáo bởi{" "}
                            <Text className="font-bold text-text">
                                {
                                    report.reporterName
                                }
                            </Text>
                        </Text>
                    </View>

                    <View className="mt-2 flex-row items-center gap-2">
                        <MessageCircleMore
                            size={14}
                            color="#64748B"
                        />

                        <Text className="text-xs text-text-secondary">
                            Phòng{" "}
                            {
                                report.roomId
                            }
                        </Text>
                    </View>
                </View>
            </View>

            <View className="mt-4 rounded-xl bg-background px-3 py-3">
                <View className="flex-row items-start gap-2">
                    <AlertTriangle
                        size={15}
                        color="#D97706"
                    />

                    <Text
                        numberOfLines={2}
                        className="flex-1 text-xs font-semibold leading-5 text-text"
                    >
                        {report.reason}
                    </Text>
                </View>
            </View>

            <View className="mt-4 flex-row items-center border-t border-border pt-3">
                <Clock3
                    size={14}
                    color="#64748B"
                />

                <Text className="ml-1.5 flex-1 text-[11px] text-text-secondary">
                    {report.createdAt}
                </Text>

                <ChevronRight
                    size={18}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function ReportStatusBadge({
    status,
}: {
    status: ChatReportStatus;
}) {
    if (status === "PENDING") {
        return (
            <View className="rounded-lg bg-amber-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-amber-700">
                    CHỜ XỬ LÝ
                </Text>
            </View>
        );
    }

    if (status === "REVIEWING") {
        return (
            <View className="rounded-lg bg-sky px-2.5 py-1">
                <Text className="text-[10px] font-black text-primary">
                    ĐANG XEM
                </Text>
            </View>
        );
    }

    if (status === "RESOLVED") {
        return (
            <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-success">
                    ĐÃ XỬ LÝ
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-slate-100 px-2.5 py-1">
            <Text className="text-[10px] font-black text-slate-600">
                TỪ CHỐI
            </Text>
        </View>
    );
}

function getTargetLabel(
    type: ChatReportTargetType,
) {
    switch (type) {
        case "MESSAGE":
            return "Báo cáo tin nhắn";

        case "ROOM":
            return "Báo cáo phòng chat";

        case "USER":
            return "Báo cáo người dùng";

        default:
            return "Báo cáo";
    }
}
