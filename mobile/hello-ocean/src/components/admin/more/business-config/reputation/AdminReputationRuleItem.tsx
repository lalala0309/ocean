import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminReputationRuleStatusBadge from "./AdminReputationRuleStatusBadge";

export type ReputationRuleTarget =
    | "USER"
    | "PROVIDER"
    | "BOTH";

export type ReputationRuleData = {
    id: string;

    code: string;

    name: string;

    description: string;

    target:
    ReputationRuleTarget;

    penaltyPoints: number;

    active: boolean;
};

type Props = {
    item:
    ReputationRuleData;

    showDivider?: boolean;

    onPress: () => void;
};

export default function AdminReputationRuleItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text className="flex-1 text-sm font-medium text-text">
                            {item.name}
                        </Text>

                        <AdminReputationRuleStatusBadge
                            active={
                                item.active
                            }
                        />
                    </View>

                    <Text className="mt-1.5 text-[10px] leading-4 text-text-secondary">
                        {
                            item.description
                        }
                    </Text>

                    <View className="mt-2 flex-row flex-wrap items-center gap-x-2">
                        <Text className="text-[10px] font-medium text-danger">
                            -
                            {
                                item.penaltyPoints
                            }{" "}
                            điểm
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            •
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            {getTargetLabel(
                                item.target,
                            )}
                        </Text>
                    </View>
                </View>

                <ChevronRight
                    size={17}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function getTargetLabel(
    target:
        ReputationRuleTarget,
) {
    if (target === "USER") {
        return "Người dùng";
    }

    if (
        target ===
        "PROVIDER"
    ) {
        return "Nhà cung cấp";
    }

    return "Cả hai";
}
