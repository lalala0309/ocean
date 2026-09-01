import {
    Text,
    View,
} from "react-native";

type Props = {
    enabled: boolean;

    textEnabled: boolean;

    imageEnabled: boolean;
};

export default function AdminAiModerationStatusCard({
    enabled,
    textEnabled,
    imageEnabled,
}: Props) {
    return (
        <View className="rounded-2xl border border-border bg-white p-4">
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-sm font-semibold text-text">
                        AI Moderation
                    </Text>

                    <Text className="mt-1.5 text-[10px] leading-5 text-text-secondary">
                        Kiểm duyệt tự động nội dung văn bản và hình ảnh trong Ocean.
                    </Text>
                </View>

                <View
                    className={`rounded-md px-2.5 py-1.5 ${enabled
                        ? "bg-emerald-50"
                        : "bg-slate-100"
                        }`}
                >
                    <Text
                        className={`text-[9px] font-medium ${enabled
                            ? "text-success"
                            : "text-text-secondary"
                            }`}
                    >
                        {enabled
                            ? "Đang hoạt động"
                            : "Đang tắt"}
                    </Text>
                </View>
            </View>

            <View className="mt-4 flex-row border-t border-border pt-3">
                <View className="flex-1">
                    <Text className="text-[10px] text-text-secondary">
                        Văn bản
                    </Text>

                    <Text className="mt-1 text-xs font-medium text-text">
                        {textEnabled
                            ? "Bật"
                            : "Tắt"}
                    </Text>
                </View>

                <View className="flex-1">
                    <Text className="text-[10px] text-text-secondary">
                        Hình ảnh
                    </Text>

                    <Text className="mt-1 text-xs font-medium text-text">
                        {imageEnabled
                            ? "Bật"
                            : "Tắt"}
                    </Text>
                </View>
            </View>
        </View>
    );
}
