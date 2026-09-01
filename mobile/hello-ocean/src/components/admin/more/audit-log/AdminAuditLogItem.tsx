import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminAuditActionBadge, {
    type AdminAuditActionType,
} from "./AdminAuditActionBadge";

export type AdminAuditCategory =
    | "ACCOUNT"
    | "SECURITY"
    | "ALERT"
    | "MAINTENANCE"
    | "NOTIFICATION"
    | "CONFIG";

export type AdminAuditLogData = {
    id: string;

    action: string;

    actionLabel: string;

    actionType:
    AdminAuditActionType;

    category:
    AdminAuditCategory;

    actorName: string;

    actorId: string;

    targetLabel: string;

    time: string;

    ip?: string;
};

type Props = {
    item:
    AdminAuditLogData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminAuditLogItem({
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
                            {
                                item.actionLabel
                            }
                        </Text>

                        <AdminAuditActionBadge
                            type={
                                item.actionType
                            }
                        />
                    </View>

                    <Text className="mt-1.5 text-[11px] text-text-secondary">
                        {
                            item.actorName
                        }
                        {" · "}
                        {
                            item.targetLabel
                        }
                    </Text>

                    <View className="mt-2 flex-row flex-wrap gap-x-2 gap-y-1">
                        <Text className="text-[10px] text-text-secondary">
                            {
                                item.time
                            }
                        </Text>

                        {item.ip ? (
                            <>
                                <Text className="text-[10px] text-text-secondary">
                                    •
                                </Text>

                                <Text className="text-[10px] text-text-secondary">
                                    IP{" "}
                                    {
                                        item.ip
                                    }
                                </Text>
                            </>
                        ) : null}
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
