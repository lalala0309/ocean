import {
    CheckCircle2,
    Clock3,
    Download,
    FileSpreadsheet,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ExportHistoryStatus =
    | "COMPLETED"
    | "PROCESSING";

export type ExportHistoryItemData = {
    id: string;

    name: string;

    format: string;

    createdAt: string;

    size?: string;

    status: ExportHistoryStatus;
};

type Props = {
    item: ExportHistoryItemData;

    onPress?: () => void;
};

export default function AdminExportHistoryItem({
    item,
    onPress,
}: Props) {
    /*
     * Chặn crash nếu dữ liệu chưa có.
     */
    if (!item) {
        return null;
    }

    const isCompleted =
        item.status ===
        "COMPLETED";

    return (
        <View className="border-b border-border px-4 py-4">
            <View className="flex-row items-start gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                    <FileSpreadsheet
                        size={18}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-sm font-bold text-text"
                    >
                        {item.name}
                    </Text>

                    <View className="mt-1 flex-row items-center gap-2">
                        <Text className="text-[11px] font-bold text-[#587C8D]">
                            {item.format}
                        </Text>

                        {item.size && (
                            <Text className="text-[11px] text-text-secondary">
                                · {item.size}
                            </Text>
                        )}
                    </View>

                    <Text className="mt-1 text-[10px] text-text-secondary">
                        {
                            item.createdAt
                        }
                    </Text>
                </View>

                {isCompleted ? (
                    <Pressable
                        onPress={
                            onPress
                        }
                        className="h-9 w-9 items-center justify-center rounded-xl bg-sky"
                    >
                        <Download
                            size={17}
                            color="#587C8D"
                        />
                    </Pressable>
                ) : (
                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-amber-50">
                        <Clock3
                            size={17}
                            color="#D97706"
                        />
                    </View>
                )}
            </View>

            <View className="mt-3 flex-row items-center gap-1.5">
                {isCompleted ? (
                    <>
                        <CheckCircle2
                            size={12}
                            color="#059669"
                        />

                        <Text className="text-[10px] font-bold text-success">
                            Hoàn tất
                        </Text>
                    </>
                ) : (
                    <>
                        <Clock3
                            size={12}
                            color="#D97706"
                        />

                        <Text className="text-[10px] font-bold text-amber-700">
                            Đang tạo file
                        </Text>
                    </>
                )}
            </View>
        </View>
    );
}
