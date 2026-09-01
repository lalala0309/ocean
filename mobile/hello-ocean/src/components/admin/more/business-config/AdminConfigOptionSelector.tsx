import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminConfigOption = {
    value: string;
    label: string;
    description?: string;
};

type Props = {
    value: string;
    options: AdminConfigOption[];

    onChange: (
        value: string,
    ) => void;
};

export default function AdminConfigOptionSelector({
    value,
    options,
    onChange,
}: Props) {
    return (
        <View className="gap-2">
            {options.map(
                (item) => {
                    const active =
                        value ===
                        item.value;

                    return (
                        <Pressable
                            key={
                                item.value
                            }
                            onPress={() => {
                                onChange(
                                    item.value,
                                );
                            }}
                            className={`rounded-xl border px-4 py-3 ${active
                                ? "border-primary bg-sky/40"
                                : "border-border bg-white"
                                }`}
                        >
                            <View className="flex-row items-center gap-3">
                                <View className="flex-1">
                                    <Text className="text-sm font-medium text-text">
                                        {
                                            item.label
                                        }
                                    </Text>

                                    {item.description ? (
                                        <Text className="mt-1 text-[10px] leading-4 text-text-secondary">
                                            {
                                                item.description
                                            }
                                        </Text>
                                    ) : null}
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
                },
            )}
        </View>
    );
}
