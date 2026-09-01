import {
    AlertTriangle,
    Bot,
    ChevronRight,
    CircleCheck,
    CircleHelp,
    CircleX,
    Flag,
    Image as ImageIcon,
    MessageSquareText,
    ShieldAlert,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminModerationItem,
} from "../../../types/admin/moderation";

type Props = {
    item: AdminModerationItem;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminModerationListItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const status =
        getModerationStatusConfig(
            item.status,
        );

    const severity =
        getSeverityConfig(
            item.severity,
        );

    const StatusIcon =
        status.icon;

    return (
        <Pressable
            onPress={onPress}
            className={`px-3 py-3 active:bg-background ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-2">
                <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-background">
                    {item.contentType ===
                        "IMAGE" &&
                        item.imageUrl ? (
                        <Image
                            source={{
                                uri:
                                    item.imageUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : item.contentType ===
                        "IMAGE" ? (
                        <ImageIcon
                            size={20}
                            color="#64748B"
                        />
                    ) : (
                        <MessageSquareText
                            size={20}
                            color="#2F416D"
                        />
                    )}
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-2">
                        <View className="flex-1">
                            <Text className="text-sm font-semibold text-text">
                                {getSourceLabel(
                                    item.source,
                                )}
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-text-secondary">
                                #{item.moderationId}
                                {" · "}
                                {getContentTypeLabel(
                                    item.contentType,
                                )}
                            </Text>
                        </View>

                        <View
                            className={`flex-row items-center gap-1 rounded-full px-2 py-1 ${status.backgroundClass}`}
                        >
                            <StatusIcon
                                size={10}
                                color={
                                    status.iconColor
                                }
                            />

                            <Text
                                className={`text-[9px] font-medium ${status.textClass}`}
                            >
                                {status.label}
                            </Text>
                        </View>
                    </View>

                    {!!item.contentText && (
                        <Text
                            numberOfLines={2}
                            ellipsizeMode="tail"
                            className="mt-2 text-xs leading-5 text-text-secondary"
                        >
                            {
                                item.contentText
                            }
                        </Text>
                    )}

                    <View className="mt-2 flex-row items-center gap-2">
                        <View
                            className={`rounded-full px-2 py-1 ${severity.backgroundClass}`}
                        >
                            <Text
                                className={`text-[9px] font-medium ${severity.textClass}`}
                            >
                                {severity.label}
                            </Text>
                        </View>

                        <View className="flex-row items-center gap-1">
                            {item.detectionType ===
                                "AI" ? (
                                <Bot
                                    size={12}
                                    color="#64748B"
                                />
                            ) : item.detectionType ===
                                "REPORT" ? (
                                <Flag
                                    size={12}
                                    color="#64748B"
                                />
                            ) : (
                                <ShieldAlert
                                    size={12}
                                    color="#64748B"
                                />
                            )}

                            <Text className="text-[10px] text-text-secondary">
                                {getDetectionLabel(
                                    item.detectionType,
                                )}
                            </Text>
                        </View>

                        <ChevronRight
                            size={17}
                            color="#94A3B8"
                            style={{
                                marginLeft:
                                    "auto",
                            }}
                        />
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

export function getModerationStatusConfig(
    status: AdminModerationItem["status"],
) {
    switch (status) {
        case "PENDING":
            return {
                label: "Chờ xử lý",
                icon: AlertTriangle,
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
                iconColor:
                    "#D97706",
            };

        case "NEED_REVIEW":
            return {
                label: "Cần xem lại",
                icon: CircleHelp,
                backgroundClass:
                    "bg-primary/10",
                textClass:
                    "text-primary",
                iconColor:
                    "#2F416D",
            };

        case "APPROVED":
            return {
                label: "Cho phép",
                icon: CircleCheck,
                backgroundClass:
                    "bg-success/10",
                textClass:
                    "text-success",
                iconColor:
                    "#059669",
            };

        case "BLOCKED":
            return {
                label: "Đã chặn",
                icon: CircleX,
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
                iconColor:
                    "#DC2626",
            };
    }
}

export function getSeverityConfig(
    severity: AdminModerationItem["severity"],
) {
    switch (severity) {
        case "LOW":
            return {
                label: "Thấp",
                backgroundClass:
                    "bg-background",
                textClass:
                    "text-text-secondary",
            };

        case "MEDIUM":
            return {
                label: "Trung bình",
                backgroundClass:
                    "bg-warning/10",
                textClass:
                    "text-warning",
            };

        case "HIGH":
            return {
                label: "Cao",
                backgroundClass:
                    "bg-danger/10",
                textClass:
                    "text-danger",
            };
    }
}

export function getSourceLabel(
    source: AdminModerationItem["source"],
) {
    switch (source) {
        case "CHAT":
            return "Tin nhắn Chat";

        case "REVIEW":
            return "Đánh giá";

        case "SERVICE":
            return "Nội dung dịch vụ";

        case "PROFILE":
            return "Thông tin hồ sơ";
    }
}

export function getContentTypeLabel(
    type: AdminModerationItem["contentType"],
) {
    return type === "TEXT"
        ? "Văn bản"
        : "Hình ảnh";
}

export function getDetectionLabel(
    type: AdminModerationItem["detectionType"],
) {
    switch (type) {
        case "AI":
            return "AI phát hiện";

        case "RULE":
            return "Luật hệ thống";

        case "REPORT":
            return "Người dùng báo cáo";
    }
}
