import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type GatewaySecurityEventType =
    | "JWT_INVALID"
    | "JWT_EXPIRED"
    | "JWT_INVALID_ISSUER"
    | "JWT_INVALID_AUDIENCE"
    | "MISSING_TOKEN"

    | "REFRESH_TOKEN_REUSED"
    | "REFRESH_TOKEN_REVOKED"
    | "TOKEN_REPLAY"

    | "ACCESS_DENIED"
    | "RATE_LIMIT"

    | "SQL_INJECTION"
    | "XSS"
    | "PATH_TRAVERSAL"
    | "MALFORMED_REQUEST"

    | "LOGIN_FAILURE"
    | "SUSPICIOUS_REQUEST";

export type GatewaySecuritySeverity =
    | "INFO"
    | "WARNING"
    | "CRITICAL";

export type AdminGatewaySecurityEventData = {
    id: string;

    type:
    GatewaySecurityEventType;

    title: string;

    description: string;

    severity:
    GatewaySecuritySeverity;

    ip: string;

    route: string;

    method: string;

    statusCode: number;

    occurredAt: string;
};

type Props = {
    item:
    AdminGatewaySecurityEventData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminGatewaySecurityEventItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const config =
        getSeverityConfig(
            item.severity,
        );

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
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {item.title}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.type}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {item.severity}
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                        {item.description}
                    </Text>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="IP"
                            value={item.ip}
                        />

                        <Metric
                            label="METHOD"
                            value={item.method}
                        />

                        <Metric
                            label="STATUS"
                            value={String(
                                item.statusCode,
                            )}
                        />
                    </View>

                    <Text
                        numberOfLines={1}
                        className="mt-2 text-[9px] text-[#587C8D]"
                    >
                        {item.route}
                    </Text>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {item.occurredAt}
                    </Text>
                </View>

                <ChevronRight
                    size={16}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function Metric({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text className="font-medium text-text">
                {value}
            </Text>
        </Text>
    );
}

function getSeverityConfig(
    severity:
        GatewaySecuritySeverity,
) {
    if (
        severity ===
        "CRITICAL"
    ) {
        return {
            container:
                "bg-red-50",
            text:
                "text-danger",
        };
    }

    if (
        severity ===
        "WARNING"
    ) {
        return {
            container:
                "bg-amber-50",
            text:
                "text-amber-700",
        };
    }

    return {
        container:
            "bg-sky",
        text:
            "text-[#587C8D]",
    };
}
function formatEventType(
    type: GatewaySecurityEventType,
) {
    return type
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(
            /\b\w/g,
            (char) =>
                char.toUpperCase(),
        );
}
