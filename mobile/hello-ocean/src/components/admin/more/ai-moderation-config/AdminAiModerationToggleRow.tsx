import {
    Switch,
    Text,
    View,
} from "react-native";

type Props = {
    title: string;

    description?: string;

    value: boolean;

    showDivider?: boolean;

    onValueChange: (
        value: boolean,
    ) => void;
};

export default function AdminAiModerationToggleRow({
    title,
    description,
    value,
    showDivider = true,
    onValueChange,
}: Props) {
    return (
        <View
            className={`flex-row items-center gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {title}
                </Text>

                {description ? (
                    <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                        {description}
                    </Text>
                ) : null}
            </View>

            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{
                    false: "#CBD5E1",
                    true: "#CBD9E6",
                }}
                thumbColor={
                    value
                        ? "#2F416D"
                        : "#FFFFFF"
                }
            />
        </View>
    );
}
