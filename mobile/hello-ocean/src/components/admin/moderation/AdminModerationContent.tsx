import {
    CalendarClock,
    Hash,
    Image as ImageIcon,
    UserRound,
} from "lucide-react-native";
import {
    Image,
    Text,
    View,
} from "react-native";

import type {
    AdminModerationItem,
} from "../../../types/admin/moderation";

import {
    getContentTypeLabel,
    getSourceLabel,
} from "./AdminModerationListItem";

type Props = {
    item: AdminModerationItem;
};

export default function AdminModerationContent({
    item,
}: Props) {
    return (
        <View className="gap-2">
            {/* Nội dung */}
            <View className="rounded-xl border border-border bg-white p-3">
                <Text className="text-sm font-semibold text-text">
                    Nội dung được kiểm tra
                </Text>

                <Text className="mt-0.5 text-[10px] text-text-secondary">
                    {getContentTypeLabel(
                        item.contentType,
                    )}
                    {" · "}
                    {getSourceLabel(
                        item.source,
                    )}
                </Text>

                {!!item.contentText && (
                    <View className="mt-3 rounded-xl bg-background px-3 py-3">
                        <Text className="text-sm leading-6 text-text">
                            {
                                item.contentText
                            }
                        </Text>
                    </View>
                )}

                {item.contentType ===
                    "IMAGE" &&
                    !!item.imageUrl && (
                        <Image
                            source={{
                                uri:
                                    item.imageUrl,
                            }}
                            className="mt-3 h-52 w-full rounded-xl bg-background"
                            resizeMode="cover"
                        />
                    )}
            </View>

            {/* Phát hiện */}
            <View className="rounded-xl border border-border bg-white p-3">
                <Text className="text-sm font-semibold text-text">
                    Kết quả phát hiện
                </Text>

                <Text className="mt-2 text-xs leading-5 text-text-secondary">
                    {item.reason}
                </Text>

                {!!item.detectedKeywords
                    ?.length && (
                        <View className="mt-3">
                            <Text className="text-[10px] text-text-secondary">
                                Từ khóa phát hiện
                            </Text>

                            <View className="mt-2 flex-row flex-wrap gap-2">
                                {item.detectedKeywords.map(
                                    (
                                        keyword,
                                    ) => (
                                        <View
                                            key={
                                                keyword
                                            }
                                            className="rounded-full bg-danger/10 px-2.5 py-1"
                                        >
                                            <Text className="text-[10px] font-medium text-danger">
                                                {
                                                    keyword
                                                }
                                            </Text>
                                        </View>
                                    ),
                                )}
                            </View>
                        </View>
                    )}
            </View>

            {/* Metadata */}
            <View className="overflow-hidden rounded-xl border border-border bg-white">
                <InfoRow
                    label="Moderation ID"
                    value={`#${item.moderationId}`}
                    icon={Hash}
                />

                <InfoRow
                    label="Người liên quan"
                    value={
                        item.userName ??
                        item.providerName ??
                        "Không xác định"
                    }
                    icon={UserRound}
                />

                <InfoRow
                    label="Thời gian phát hiện"
                    value={formatDateTime(
                        item.createdAt,
                    )}
                    icon={
                        CalendarClock
                    }
                    showDivider={
                        false
                    }
                />
            </View>

            {!!item.adminNote && (
                <View className="rounded-xl border border-border bg-white p-3">
                    <Text className="text-[10px] text-text-secondary">
                        Ghi chú Admin
                    </Text>

                    <Text className="mt-1 text-sm leading-5 text-text">
                        {item.adminNote}
                    </Text>
                </View>
            )}
        </View>
    );
}

function InfoRow({
    label,
    value,
    icon: Icon,
    showDivider = true,
}: {
    label: string;
    value: string;

    icon:
    typeof ImageIcon;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-start gap-2 px-3 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={15}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-[10px] text-text-secondary">
                    {label}
                </Text>

                <Text className="mt-0.5 text-sm font-medium text-text">
                    {value}
                </Text>
            </View>
        </View>
    );
}

function formatDateTime(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}
