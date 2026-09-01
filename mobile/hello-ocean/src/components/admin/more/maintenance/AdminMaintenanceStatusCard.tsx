import {
    Text,
    View,
} from "react-native";

export type MaintenanceState =
    | "NORMAL"
    | "SCHEDULED"
    | "IN_PROGRESS";

type Props = {
    state: MaintenanceState;

    title: string;

    description: string;

    affectedCount?: number;
};

export default function AdminMaintenanceStatusCard({
    state,
    title,
    description,
    affectedCount,
}: Props) {
    const config =
        getStateConfig(state);

    return (
        <View
            className={`rounded-2xl border p-4 ${config.container}`}
        >
            <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                    <Text className="text-sm font-semibold text-text">
                        {title}
                    </Text>

                    <Text className="mt-1.5 text-[11px] leading-5 text-text-secondary">
                        {description}
                    </Text>
                </View>

                <View
                    className={`rounded-lg px-2.5 py-1.5 ${config.badge}`}
                >
                    <Text
                        className={`text-[9px] font-medium ${config.text}`}
                    >
                        {config.label}
                    </Text>
                </View>
            </View>

            {affectedCount !== undefined ? (
                <View className="mt-4 border-t border-border/70 pt-3">
                    <Text className="text-[10px] text-text-secondary">
                        {affectedCount} service chịu ảnh hưởng
                    </Text>
                </View>
            ) : null}
        </View>
    );
}

function getStateConfig(
    state: MaintenanceState,
) {
    if (state === "IN_PROGRESS") {
        return {
            label: "Đang bảo trì",
            container:
                "border-amber-200 bg-amber-50",
            badge:
                "bg-amber-100",
            text:
                "text-amber-700",
        };
    }

    if (state === "SCHEDULED") {
        return {
            label: "Đã lên lịch",
            container:
                "border-[#CBD9E6] bg-white",
            badge:
                "bg-sky",
            text:
                "text-primary",
        };
    }

    return {
        label: "Hoạt động",
        container:
            "border-border bg-white",
        badge:
            "bg-emerald-50",
        text:
            "text-success",
    };
}
