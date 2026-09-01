import {
    Pressable,
    Text,
    View,
} from "react-native";

export type MaintenanceServiceState =
    | "UP"
    | "DEGRADED"
    | "DOWN";

export type MaintenanceServiceData = {
    id: string;

    name: string;

    state:
    MaintenanceServiceState;
};

type Props = {
    item:
    MaintenanceServiceData;

    selected: boolean;

    disabled?: boolean;

    onPress: () => void;
};

export default function AdminMaintenanceServiceItem({
    item,
    selected,
    disabled = false,
    onPress,
}: Props) {
    return (
        <Pressable
            disabled={disabled}
            onPress={onPress}
            className={`flex-row items-center gap-3 border-b border-border px-4 py-3.5 ${disabled
                ? "opacity-50"
                : "active:bg-cream"
                }`}
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {item.name}
                </Text>

                <Text
                    className={`mt-1 text-[10px] ${getStateText(
                        item.state,
                    )}`}
                >
                    {getStateLabel(
                        item.state,
                    )}
                </Text>
            </View>

            <View
                className={`h-5 w-5 items-center justify-center rounded-md border ${selected
                    ? "border-primary bg-primary"
                    : "border-slate-300 bg-white"
                    }`}
            >
                {selected ? (
                    <Text className="text-[11px] font-semibold text-white">
                        ✓
                    </Text>
                ) : null}
            </View>
        </Pressable>
    );
}

function getStateLabel(
    state:
        MaintenanceServiceState,
) {
    if (state === "DOWN") {
        return "Không hoạt động";
    }

    if (state === "DEGRADED") {
        return "Hiệu năng giảm";
    }

    return "Đang hoạt động";
}

function getStateText(
    state:
        MaintenanceServiceState,
) {
    if (state === "DOWN") {
        return "text-danger";
    }

    if (state === "DEGRADED") {
        return "text-amber-700";
    }

    return "text-success";
}
