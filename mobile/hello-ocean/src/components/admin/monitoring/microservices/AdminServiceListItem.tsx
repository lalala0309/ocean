import {
    ChevronRight,
    Clock3,
    Server,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminServiceStatus =
    | "UP"
    | "DOWN"
    | "DEGRADED"
    | "STARTING"
    | "UNKNOWN";

export type AdminServiceListItemData = {
    serviceName: string;

    displayName: string;

    status:
    AdminServiceStatus;

    instanceCount: number;

    ip: string;

    port: number;

    version?: string;

    lastCheckedAt: string;
};

type Props = {
    service:
    AdminServiceListItemData;

    onPress?: () => void;
};

export default function AdminServiceListItem({
    service,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="mb-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <Server
                        size={20}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text
                                numberOfLines={1}
                                className="text-[15px] font-black text-text"
                            >
                                {
                                    service.displayName
                                }
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-1 text-[11px] font-semibold text-text-secondary"
                            >
                                {
                                    service.serviceName
                                }
                            </Text>
                        </View>

                        <ServiceStatusBadge
                            status={
                                service.status
                            }
                        />
                    </View>

                    <View className="mt-3 flex-row flex-wrap items-center gap-x-4 gap-y-1">
                        <Text className="text-xs text-text-secondary">
                            {
                                service.ip
                            }
                            :
                            {
                                service.port
                            }
                        </Text>

                        <Text className="text-xs text-text-secondary">
                            {
                                service.instanceCount
                            }{" "}
                            instance
                        </Text>

                        {service.version && (
                            <Text className="text-xs text-text-secondary">
                                v
                                {
                                    service.version
                                }
                            </Text>
                        )}
                    </View>
                </View>
            </View>

            <View className="mt-4 flex-row items-center border-t border-border pt-3">
                <Clock3
                    size={13}
                    color="#64748B"
                />

                <Text className="ml-1.5 flex-1 text-[11px] text-text-secondary">
                    Kiểm tra{" "}
                    {
                        service.lastCheckedAt
                    }
                </Text>

                <ChevronRight
                    size={18}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function ServiceStatusBadge({
    status,
}: {
    status: AdminServiceStatus;
}) {
    const config = {
        UP: {
            label: "UP",
            container:
                "bg-emerald-50",
            text:
                "text-success",
        },

        DOWN: {
            label: "DOWN",
            container:
                "bg-red-50",
            text:
                "text-danger",
        },

        DEGRADED: {
            label: "DEGRADED",
            container:
                "bg-[#587C8D]/10",
            text:
                "text-[#587C8D]",
        },

        STARTING: {
            label: "STARTING",
            container:
                "bg-amber-50",
            text:
                "text-amber-700",
        },

        UNKNOWN: {
            label: "UNKNOWN",
            container:
                "bg-slate-100",
            text:
                "text-slate-600",
        },
    }[status];

    return (
        <View
            className={`rounded-lg px-2.5 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-black ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}
