import {
    Text,
    View,
} from "react-native";

type Props = {
    total: number;
    up: number;
    degraded: number;
    down: number;
};

export default function AdminServiceStatusSummary({
    total,
    up,
    degraded,
    down,
}: Props) {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            <View className="flex-row border-b border-border">
                <Metric
                    label="Tổng service"
                    value={String(
                        total,
                    )}
                    showRightDivider
                />

                <Metric
                    label="UP"
                    value={String(
                        up,
                    )}
                    valueClassName="text-success"
                />
            </View>

            <View className="flex-row">
                <Metric
                    label="DEGRADED"
                    value={String(
                        degraded,
                    )}
                    valueClassName="text-[#587C8D]"
                    showRightDivider
                />

                <Metric
                    label="DOWN"
                    value={String(
                        down,
                    )}
                    valueClassName="text-danger"
                />
            </View>
        </View>
    );
}

function Metric({
    label,
    value,
    valueClassName = "text-text",
    showRightDivider = false,
}: {
    label: string;
    value: string;
    valueClassName?: string;
    showRightDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-bold text-text-secondary">
                {label}
            </Text>

            <Text
                className={`mt-2 text-2xl font-black ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}
