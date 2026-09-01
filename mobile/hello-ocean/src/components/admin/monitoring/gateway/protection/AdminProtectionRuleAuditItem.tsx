import {
    Clock3,
    UserRound,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

export type ProtectionAuditAction =
    | "CREATED"
    | "UPDATED"
    | "ENABLED"
    | "DISABLED"
    | "EXTENDED"
    | "UNBLOCKED";

type Props = {
    action:
    ProtectionAuditAction;

    description: string;

    actor: string;

    createdAt: string;

    showDivider?: boolean;
};

export default function AdminProtectionRuleAuditItem({
    action,
    description,
    actor,
    createdAt,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="mt-1 h-2.5 w-2.5 rounded-full bg-[#587C8D]" />

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text className="text-xs font-semibold text-[#587C8D]">
                            {
                                getActionLabel(
                                    action,
                                )
                            }
                        </Text>

                        <View className="flex-row items-center gap-1">
                            <Clock3
                                size={11}
                                color="#64748B"
                            />

                            <Text className="text-[10px] text-text-secondary">
                                {createdAt}
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-xs leading-5 text-text">
                        {description}
                    </Text>

                    <View className="mt-2 flex-row items-center gap-1.5">
                        <UserRound
                            size={11}
                            color="#64748B"
                        />

                        <Text className="text-[10px] text-text-secondary">
                            {actor}
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

function getActionLabel(
    action:
        ProtectionAuditAction,
) {
    switch (action) {
        case "CREATED":
            return "Tạo rule";

        case "UPDATED":
            return "Cập nhật";

        case "ENABLED":
            return "Kích hoạt";

        case "DISABLED":
            return "Vô hiệu hóa";

        case "EXTENDED":
            return "Gia hạn";

        case "UNBLOCKED":
            return "Bỏ chặn";

        default:
            return "Thay đổi";
    }
}
