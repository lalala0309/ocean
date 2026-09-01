import {
    AlertTriangle,
    ChevronRight,
    FileImage,
    FileText,
    Link2,
    MessageSquareText,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ChatContentType =
    | "MESSAGE"
    | "IMAGE"
    | "FILE"
    | "LINK";

export type ChatContentStatus =
    | "FLAGGED"
    | "REPORTED"
    | "HIDDEN"
    | "REVIEWING";

export type AdminChatMessageReviewItemData = {
    id: string;

    roomId: string;

    senderName: string;

    contentType: ChatContentType;

    status: ChatContentStatus;

    reason: string;

    preview: string;

    time: string;
};

type Props = {
    item: AdminChatMessageReviewItemData;

    onPress?: () => void;
};

export default function AdminChatMessageReviewItem({
    item,
    onPress,
}: Props) {
    const ContentIcon =
        getContentIcon(
            item.contentType,
        );

    return (
        <Pressable
            onPress={onPress}
            className="mb-1 rounded-xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <ContentIcon
                        size={20}
                        color="#2F416D"
                        strokeWidth={2}
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[15px] font-black text-text">
                                {item.id}
                            </Text>

                            <Text className="mt-1 text-xs font-semibold text-primary">
                                {item.roomId}
                            </Text>
                        </View>

                        <StatusBadge
                            status={
                                item.status
                            }
                        />
                    </View>

                    <Text className="mt-3 text-xs text-text-secondary">
                        Người gửi
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-0.5 text-sm font-bold text-text"
                    >
                        {item.senderName}
                    </Text>
                </View>
            </View>

            <View className="mt-2 rounded-xl bg-background px-3 py-3">
                <Text className="text-[11px] font-bold text-text-secondary">
                    Nội dung
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1 text-sm leading-5 text-text"
                >
                    {item.preview}
                </Text>
            </View>

            <View className="mt-2 flex-row items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5">
                <AlertTriangle
                    size={15}
                    color="#D97706"
                />

                <Text
                    numberOfLines={2}
                    className="flex-1 text-xs font-semibold text-amber-700"
                >
                    {item.reason}
                </Text>
            </View>

            <View className="mt-4 flex-row items-center border-t border-border pt-3">
                <Text className="flex-1 text-[11px] text-text-secondary">
                    {item.time}
                </Text>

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
    status: ChatContentStatus;
}) {
    if (status === "FLAGGED") {
        return (
            <View className="rounded-lg bg-amber-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-amber-700">
                    Gắn cờ
                </Text>
            </View>
        );
    }

    if (status === "REPORTED") {
        return (
            <View className="rounded-lg bg-red-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-danger">
                    Báo cáo
                </Text>
            </View>
        );
    }

    if (status === "HIDDEN") {
        return (
            <View className="rounded-lg bg-slate-100 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-slate-600">
                    Đã ẩn
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-sky px-2.5 py-1">
            <Text className="text-[10px] font-bold text-primary">
                Đang xem
            </Text>
        </View>
    );
}

function getContentIcon(
    type: ChatContentType,
) {
    switch (type) {
        case "IMAGE":
            return FileImage;

        case "FILE":
            return FileText;

        case "LINK":
            return Link2;

        default:
            return MessageSquareText;
    }
}
