import {
    BellRing,
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type BusinessImpactLevel =
    | "NONE"
    | "LOW"
    | "MEDIUM"
    | "HIGH"
    | "CRITICAL";

export type AdminDependencyImpactData = {
    id: string;

    functionName: string;

    module: string;

    impact:
    BusinessImpactLevel;

    description: string;

    available: boolean;

    maintenanceNotice:
    boolean;
};

type Props = {
    item:
    AdminDependencyImpactData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminDependencyImpactItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const config =
        getImpactConfig(
            item.impact,
        );

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {
                                    item.functionName
                                }
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    item.module
                                }
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${config.container}`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${config.text}`}
                            >
                                {
                                    config.label
                                }
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[10px] leading-4 text-text-secondary">
                        {
                            item.description
                        }
                    </Text>

                    <View className="mt-3 flex-row items-center gap-3">
                        <Text
                            className={`text-[9px] font-medium ${item.available
                                ? "text-success"
                                : "text-danger"
                                }`}
                        >
                            {item.available
                                ? "Vẫn hoạt động"
                                : "Bị gián đoạn"}
                        </Text>

                        {item.maintenanceNotice && (
                            <View className="flex-row items-center gap-1">
                                <BellRing
                                    size={10}
                                    color="#D97706"
                                />

                                <Text className="text-[9px] text-amber-700">
                                    Nên thông báo bảo trì
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                <ChevronRight
                    size={16}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function getImpactConfig(
    impact:
        BusinessImpactLevel,
) {
    switch (impact) {
        case "CRITICAL":
            return {
                label:
                    "CRITICAL",

                container:
                    "bg-red-50",

                text:
                    "text-danger",
            };

        case "HIGH":
            return {
                label:
                    "HIGH",

                container:
                    "bg-orange-50",

                text:
                    "text-orange-700",
            };

        case "MEDIUM":
            return {
                label:
                    "MEDIUM",

                container:
                    "bg-amber-50",

                text:
                    "text-amber-700",
            };

        case "LOW":
            return {
                label:
                    "LOW",

                container:
                    "bg-sky",

                text:
                    "text-[#587C8D]",
            };

        default:
            return {
                label:
                    "NONE",

                container:
                    "bg-slate-100",

                text:
                    "text-slate-600",
            };
    }
}
