import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminDatabaseSlowQueryData = {
    id: string;

    database: string;

    fingerprint: string;

    serviceName: string;

    duration: string;

    executions: number;

    rowsExamined: string;

    rowsReturned: string;

    occurredAt: string;

    severity:
    | "WARNING"
    | "CRITICAL";
};

type Props = {
    item:
    AdminDatabaseSlowQueryData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminDatabaseSlowQueryItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const critical =
        item.severity ===
        "CRITICAL";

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
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text
                                numberOfLines={2}
                                className="text-xs font-medium text-text"
                            >
                                {item.fingerprint}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.database}
                                {" · "}
                                {item.serviceName}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${critical
                                ? "bg-red-50"
                                : "bg-amber-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${critical
                                    ? "text-danger"
                                    : "text-amber-700"
                                    }`}
                            >
                                {item.duration}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="EXEC"
                            value={String(
                                item.executions,
                            )}
                        />

                        <Metric
                            label="SCAN"
                            value={
                                item.rowsExamined
                            }
                        />

                        <Metric
                            label="RETURN"
                            value={
                                item.rowsReturned
                            }
                        />
                    </View>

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
