import {
    Pressable,
    Text,
    View,
} from "react-native";

export type MaintenanceScope =
    | "ALL"
    | "SELECTED_SERVICES";

type Props = {
    value: MaintenanceScope;

    onChange: (
        value: MaintenanceScope,
    ) => void;
};

export default function AdminMaintenanceScopeSelector({
    value,
    onChange,
}: Props) {
    return (
        <View className="gap-2">
            <ScopeOption
                title="Toàn hệ thống"
                description="Tạm ngừng toàn bộ chức năng Ocean."
                active={
                    value === "ALL"
                }
                onPress={() => {
                    onChange("ALL");
                }}
            />

            <ScopeOption
                title="Một số service"
                description="Chỉ bảo trì các service được chọn."
                active={
                    value ===
                    "SELECTED_SERVICES"
                }
                onPress={() => {
                    onChange(
                        "SELECTED_SERVICES",
                    );
                }}
            />
        </View>
    );
}

function ScopeOption({
    title,
    description,
    active,
    onPress,
}: {
    title: string;
    description: string;
    active: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`rounded-xl border px-4 py-3 ${active
                ? "border-primary bg-sky/40"
                : "border-border bg-white"
                }`}
        >
            <View className="flex-row items-center gap-3">
                <View className="flex-1">
                    <Text className="text-sm font-medium text-text">
                        {title}
                    </Text>

                    <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                        {description}
                    </Text>
                </View>

                <View
                    className={`h-4 w-4 items-center justify-center rounded-full border ${active
                        ? "border-primary"
                        : "border-slate-300"
                        }`}
                >
                    {active ? (
                        <View className="h-2 w-2 rounded-full bg-primary" />
                    ) : null}
                </View>
            </View>
        </Pressable>
    );
}
