import {
    Ban,
    ChevronRight,
    FileX2,
    Link2Off,
    Store,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ChatRestrictionType =
    | "TEMPORARY_CHAT_BAN"
    | "PERMANENT_CHAT_BAN"
    | "FILE_BLOCK"
    | "LINK_BLOCK";

export type ChatRestrictionTargetType =
    | "USER"
    | "PROVIDER";

export type AdminChatRestrictionListItemData = {
    id: string;

    targetId: number;

    targetType:
    ChatRestrictionTargetType;

    targetName: string;

    restrictionType:
    ChatRestrictionType;

    reportId?: string;
};

type Props = {
    item:
    AdminChatRestrictionListItemData;

    onPress?: () => void;

    onPressTarget?: () => void;
};

export default function AdminChatRestrictionListItem({
    item,
    onPress,
    onPressTarget,
}: Props) {
    const RestrictionIcon =
        getRestrictionIcon(
            item.restrictionType,
        );

    return (
        <Pressable
            onPress={onPress}
            className="mb-1 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-center gap-3">
                {/* Icon */}
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-red-50">
                    <RestrictionIcon
                        size={20}
                        color="#DC2626"
                        strokeWidth={2}
                    />
                </View>

                {/* Main */}
                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[11px] font-bold text-text-secondary">
                                {item.id}
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-1 text-sm font-black text-text"
                            >
                                {
                                    item.targetName
                                }
                            </Text>
                        </View>

                        <View className="rounded-lg bg-red-50 px-2.5 py-1">
                            <Text className="text-[10px] font-black text-danger">
                                ĐANG ÁP DỤNG
                            </Text>
                        </View>
                    </View>

                    {/* Target */}
                    <Pressable
                        onPress={(
                            event,
                        ) => {
                            event.stopPropagation();

                            onPressTarget?.();
                        }}
                        className="mt-2 flex-row items-center gap-1.5"
                    >
                        {item.targetType ===
                            "PROVIDER" ? (
                            <Store
                                size={13}
                                color="#64748B"
                            />
                        ) : (
                            <UserRound
                                size={13}
                                color="#64748B"
                            />
                        )}

                        <Text className="text-[11px] font-semibold text-text-secondary">
                            {item.targetType ===
                                "PROVIDER"
                                ? "Nhà cung cấp"
                                : "Người dùng"}
                        </Text>
                    </Pressable>

                    {/* Restriction */}
                    <Text className="mt-2 text-xs font-bold text-danger">
                        {getRestrictionLabel(
                            item.restrictionType,
                        )}
                    </Text>
                </View>

                <ChevronRight
                    size={18}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function getRestrictionLabel(
    type: ChatRestrictionType,
) {
    switch (type) {
        case "TEMPORARY_CHAT_BAN":
            return "Cấm chat tạm thời";

        case "PERMANENT_CHAT_BAN":
            return "Cấm chat vĩnh viễn";

        case "FILE_BLOCK":
            return "Khóa gửi tệp / hình ảnh";

        case "LINK_BLOCK":
            return "Khóa gửi đường dẫn";

        default:
            return "Hạn chế trò chuyện";
    }
}

function getRestrictionIcon(
    type: ChatRestrictionType,
) {
    switch (type) {
        case "FILE_BLOCK":
            return FileX2;

        case "LINK_BLOCK":
            return Link2Off;

        default:
            return Ban;
    }
}
