import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminDatabaseTableData = {
    id: string;

    database: string;

    tableName: string;

    rows: string;

    dataSize: string;

    indexSize: string;

    totalSize: string;

    indexUsage: string;

    status:
    | "NORMAL"
    | "WARNING";
};

type Props = {
    item:
    AdminDatabaseTableData;

    showDivider?: boolean;

    onPress?: () => void;
};

export default function AdminDatabaseTableItem({
    item,
    showDivider = true,
    onPress,
}: Props) {
    const warning =
        item.status ===
        "WARNING";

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
                            <Text className="text-xs font-medium text-text">
                                {item.tableName}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.database}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${warning
                                ? "bg-amber-50"
                                : "bg-emerald-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${warning
                                    ? "text-amber-700"
                                    : "text-success"
                                    }`}
                            >
                                {item.status}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                        <Metric
                            label="ROWS"
                            value={item.rows}
                        />

                        <Metric
                            label="DATA"
                            value={item.dataSize}
                        />

                        <Metric
                            label="INDEX"
                            value={item.indexSize}
                        />

                        <Metric
                            label="TOTAL"
                            value={item.totalSize}
                        />

                        <Metric
                            label="INDEX USE"
                            value={item.indexUsage}
                            warning={
                                warning
                            }
                        />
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

function Metric({
    label,
    value,
    warning = false,
}: {
    label: string;
    value: string;
    warning?: boolean;
}) {
    return (
        <Text className="text-[8px] text-text-secondary">
            {label}{" "}
            <Text
                className={`font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </Text>
    );
}
