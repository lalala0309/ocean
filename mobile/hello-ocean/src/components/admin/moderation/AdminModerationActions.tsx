import {
    CheckCircle2,
    CircleHelp,
    ShieldX,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    AdminModerationItem,
} from "../../../types/admin/moderation";

type Props = {
    item: AdminModerationItem;

    onApprove?: () => void;

    onNeedReview?: () => void;

    onBlock?: () => void;
};

export default function AdminModerationActions({
    item,
    onApprove,
    onNeedReview,
    onBlock,
}: Props) {
    const finished =
        item.status === "APPROVED" ||
        item.status === "BLOCKED";

    if (finished) {
        return (
            <View className="rounded-xl border border-border bg-white px-3 py-3">
                <Text className="text-sm font-semibold text-text">
                    Đã hoàn tất kiểm duyệt
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    Kết quả hiện tại:{" "}
                    {item.status ===
                        "APPROVED"
                        ? "Nội dung được phép hiển thị."
                        : "Nội dung đã bị chặn khỏi hệ thống."}
                </Text>

                {!!item.reviewedBy && (
                    <Text className="mt-2 text-[10px] text-text-secondary">
                        Xử lý bởi{" "}
                        {item.reviewedBy}
                    </Text>
                )}
            </View>
        );
    }

    return (
        <View className="gap-2">
            <View className="flex-row gap-2">
                <Pressable
                    onPress={
                        onNeedReview
                    }
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border border-primary bg-primary/5 py-3 active:bg-primary/10"
                >
                    <CircleHelp
                        size={16}
                        color="#2F416D"
                    />

                    <Text className="text-xs font-semibold text-primary">
                        Cần xem lại
                    </Text>
                </Pressable>

                <Pressable
                    onPress={onApprove}
                    className="flex-1 flex-row items-center justify-center gap-1.5 rounded-xl bg-success py-3 active:opacity-85"
                >
                    <CheckCircle2
                        size={16}
                        color="#FFFFFF"
                    />

                    <Text className="text-xs font-semibold text-white">
                        Cho phép
                    </Text>
                </Pressable>
            </View>

            <Pressable
                onPress={onBlock}
                className="flex-row items-center justify-center gap-2 rounded-xl border border-danger bg-danger/5 py-3 active:bg-danger/10"
            >
                <ShieldX
                    size={17}
                    color="#DC2626"
                />

                <Text className="text-sm font-semibold text-danger">
                    Chặn nội dung
                </Text>
            </Pressable>
        </View>
    );
}
