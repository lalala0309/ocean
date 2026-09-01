import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminSecurityRiskBadge, {
    type SecuritySeverity,
} from "./AdminSecurityRiskBadge";

export type AdminSecurityEventType =
    | "LOGIN_FAILURE"
    | "BRUTE_FORCE"
    | "MULTIPLE_LOGIN"
    | "IP_SWITCH"
    | "TOKEN_REPLAY"
    | "REVOKED_TOKEN"
    | "ATTACK_PATTERN"
    | "SUSPICIOUS_AGENT";

export type AdminSecurityEventData = {
    id: string;

    type:
    AdminSecurityEventType;

    title: string;

    description: string;

    severity:
    SecuritySeverity;

    user?: string;

    ip?: string;

    occurredAt: string;
};

type Props = {
    item:
    AdminSecurityEventData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminSecurityEventItem({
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
                                item.title
                            }
                        </Text>

                        <AdminSecurityRiskBadge
                            severity={
                                item.severity
                            }
                        />
                    </View>

                    <Text className="mt-1.5 text-[11px] leading-5 text-text-secondary">
                        {
                            item.description
                        }
                    </Text>

                    <View className="mt-2 flex-row flex-wrap gap-x-3 gap-y-1">
                        {item.user ? (
                            <Text className="text-[10px] text-text-secondary">
                                User:{" "}
                                {
                                    item.user
                                }
                            </Text>
                        ) : null}

                        {item.ip ? (
                            <Text className="text-[10px] text-text-secondary">
                                IP:{" "}
                                {
                                    item.ip
                                }
                            </Text>
                        ) : null}

                        <Text className="text-[10px] text-text-secondary">
                            {
                                item.occurredAt
                            }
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
