import {
    Text,
    View,
} from "react-native";

export type DatabasePoolData = {
    active: number;

    idle: number;

    waiting: number;

    max: number;

    usagePercent: number;
};

type Props = {
    data:
    DatabasePoolData;
};

export default function AdminDatabasePoolPanel({
    data,
}: Props) {
    const warning =
        data.usagePercent >=
        80;

    return (
        <View className="rounded-lg border border-border bg-white p-4">
            <View className="flex-row items-end justify-between gap-3">
                <View>
                    <Text className="text-[9px] text-text-secondary">
                        Pool usage
                    </Text>

                    <Text
                        className={`mt-1 text-lg font-semibold ${warning
                            ? "text-amber-700"
                            : "text-text"
                            }`}
                    >
                        {data.active}/{data.max}
                    </Text>
                </View>

                <Text
                    className={`text-xs font-medium ${warning
                        ? "text-amber-700"
                        : "text-[#587C8D]"
                        }`}
                >
                    {data.usagePercent}%
                </Text>
            </View>

            <View className="mt-3 h-2 overflow-hidden rounded-full bg-sky">
                <View
                    className={`h-full rounded-full ${warning
                        ? "bg-amber-500"
                        : "bg-[#587C8D]"
                        }`}
                    style={{
                        width: `${Math.min(
                            data.usagePercent,
                            100,
                        )}%`,
                    }}
                />
            </View>

            <View className="mt-4 flex-row gap-4">
                <PoolMetric
                    label="Active"
                    value={data.active}
                />

                <PoolMetric
                    label="Idle"
                    value={data.idle}
                />

                <PoolMetric
                    label="Waiting"
                    value={data.waiting}
                    warning={
                        data.waiting >
                        0
                    }
                />

                <PoolMetric
                    label="Max"
                    value={data.max}
                />
            </View>
        </View>
    );
}

function PoolMetric({
    label,
    value,
    warning = false,
}: {
    label: string;
    value: number;
    warning?: boolean;
}) {
    return (
        <View className="flex-1">
            <Text className="text-[8px] text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-1 text-xs font-medium ${warning
                    ? "text-amber-700"
                    : "text-text"
                    }`}
            >
                {value}
            </Text>
        </View>
    );
}
