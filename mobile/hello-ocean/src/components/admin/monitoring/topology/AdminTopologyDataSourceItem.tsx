import {
    Activity,
    CircleAlert,
    CircleCheck,
    CircleX,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

export type TopologyDataSourceStatus =
    | "CONNECTED"
    | "PARTIAL"
    | "DISCONNECTED";

export type TopologyDataSourceItemData = {
    id: string;

    name: string;

    description: string;

    status:
    TopologyDataSourceStatus;

    lastUpdated: string;

    detail?: string;
};

type Props = {
    item:
    TopologyDataSourceItemData;

    showDivider?: boolean;
};

export default function AdminTopologyDataSourceItem({
    item,
    showDivider = true,
}: Props) {
    const config =
        getStatusConfig(
            item.status,
        );

    const Icon =
        config.icon;

    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View
                    className={`h-9 w-9 items-center justify-center rounded-md ${config.iconContainer}`}
                >
                    <Icon
                        size={16}
                        color={
                            config.iconColor
                        }
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-semibold text-text">
                                {item.name}
                            </Text>

                            <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                                {
                                    item.description
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-bold ${config.text}`}
                            >
                                {
                                    config.label
                                }
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap items-center gap-x-4 gap-y-1">
                        <View className="flex-row items-center gap-1.5">
                            <Activity
                                size={11}
                                color="#64748B"
                            />

                            <Text className="text-[9px] text-text-secondary">
                                Cập nhật{" "}
                                {
                                    item.lastUpdated
                                }
                            </Text>
                        </View>

                        {item.detail && (
                            <Text className="text-[9px] text-text-secondary">
                                {
                                    item.detail
                                }
                            </Text>
                        )}
                    </View>
                </View>
            </View>
        </View>
    );
}

function getStatusConfig(
    status:
        TopologyDataSourceStatus,
) {
    switch (status) {
        case "CONNECTED":
            return {
                label:
                    "CONNECTED",

                icon:
                    CircleCheck,

                container:
                    "bg-emerald-50",

                text:
                    "text-success",

                iconContainer:
                    "bg-emerald-50",

                iconColor:
                    "#059669",
            };

        case "PARTIAL":
            return {
                label:
                    "PARTIAL",

                icon:
                    CircleAlert,

                container:
                    "bg-amber-50",

                text:
                    "text-amber-700",

                iconContainer:
                    "bg-amber-50",

                iconColor:
                    "#D97706",
            };

        case "DISCONNECTED":
            return {
                label:
                    "DISCONNECTED",

                icon:
                    CircleX,

                container:
                    "bg-red-50",

                text:
                    "text-danger",

                iconContainer:
                    "bg-red-50",

                iconColor:
                    "#DC2626",
            };
    }
}
