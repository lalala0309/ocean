import {
    Text,
    View,
} from "react-native";

export type RedisTtlIssueType =
    | "NO_TTL"
    | "TOO_LONG"
    | "TOO_SHORT";

export type AdminRedisTtlIssueData = {
    id: string;

    namespace: string;

    keyPattern: string;

    type:
    RedisTtlIssueType;

    ttl: string;

    affectedKeys: number;

    description: string;
};

type Props = {
    item:
    AdminRedisTtlIssueData;

    showDivider?: boolean;
};

export default function AdminRedisTtlIssueItem({
    item,
    showDivider = true,
}: Props) {
    const config =
        getTypeConfig(
            item.type,
        );

    return (
        <View
            className={`px-4 py-4 ${showDivider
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
                                    item.keyPattern
                                }
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {
                                    item.namespace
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

                    <View className="mt-3 flex-row gap-4">
                        <Text className="text-[8px] text-text-secondary">
                            TTL{" "}
                            <Text className="font-medium text-text">
                                {item.ttl}
                            </Text>
                        </Text>

                        <Text className="text-[8px] text-text-secondary">
                            KEY{" "}
                            <Text className="font-medium text-text">
                                {
                                    item.affectedKeys
                                }
                            </Text>
                        </Text>
                    </View>
                </View>
            </View>
        </View>
    );
}

function getTypeConfig(
    type:
        RedisTtlIssueType,
) {
    if (
        type ===
        "NO_TTL"
    ) {
        return {
            label:
                "NO TTL",

            container:
                "bg-red-50",

            text:
                "text-danger",
        };
    }

    if (
        type ===
        "TOO_LONG"
    ) {
        return {
            label:
                "TTL DÀI",

            container:
                "bg-amber-50",

            text:
                "text-amber-700",
        };
    }

    return {
        label:
            "TTL NGẮN",

        container:
            "bg-sky",

        text:
            "text-[#587C8D]",
    };
}
