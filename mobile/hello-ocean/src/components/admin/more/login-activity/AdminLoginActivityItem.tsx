import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminLoginStatusBadge, {
    type AdminLoginStatus,
} from "./AdminLoginStatusBadge";

import AdminLoginRiskBadge, {
    type AdminLoginRisk,
} from "./AdminLoginRiskBadge";

export type AdminLoginActivityData = {
    id: string;

    status:
    AdminLoginStatus;

    risk:
    AdminLoginRisk;

    time: string;

    ip: string;

    device: string;

    location?: string;

    failureReason?: string;
};

type Props = {
    item:
    AdminLoginActivityData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminLoginActivityItem({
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
                            {item.device}
                        </Text>

                        <AdminLoginStatusBadge
                            status={
                                item.status
                            }
                        />
                    </View>

                    <Text className="mt-1.5 text-[11px] text-text-secondary">
                        IP: {item.ip}
                    </Text>

                    {item.location ? (
                        <Text className="mt-1 text-[10px] text-text-secondary">
                            {
                                item.location
                            }
                        </Text>
                    ) : null}

                    <View className="mt-2 flex-row items-center gap-2">
                        <Text className="text-[10px] text-text-secondary">
                            {item.time}
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            •
                        </Text>

                        <AdminLoginRiskBadge
                            risk={
                                item.risk
                            }
                        />
                    </View>

                    {item.failureReason ? (
                        <Text className="mt-2 text-[10px] text-danger">
                            {
                                item.failureReason
                            }
                        </Text>
                    ) : null}
                </View>

                <ChevronRight
                    size={17}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}
