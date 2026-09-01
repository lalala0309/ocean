import {
    Check,
    ChevronDown,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

type Option<T extends string> = {
    label: string;
    value: T;
};

type Props<T extends string> = {
    value: T;

    options: Option<T>[];

    onChange: (
        value: T,
    ) => void;
};

export default function AdminProtectionSelect<
    T extends string,
>({
    value,
    options,
    onChange,
}: Props<T>) {
    const [
        open,
        setOpen,
    ] = useState(false);

    const selected =
        options.find(
            (item) =>
                item.value ===
                value,
        ) ??
        options[0];

    return (
        <View>
            <Pressable
                onPress={() => {
                    setOpen(
                        (current) =>
                            !current,
                    );
                }}
                className={`h-12 flex-row items-center rounded-lg border bg-white px-4 ${open
                    ? "border-[#587C8D]"
                    : "border-border"
                    }`}
            >
                <Text className="flex-1 text-sm font-medium text-text">
                    {selected?.label}
                </Text>

                <ChevronDown
                    size={18}
                    color="#64748B"
                />
            </Pressable>

            {open && (
                <View className="mt-1 overflow-hidden rounded-lg border border-border bg-white">
                    {options.map(
                        (
                            item,
                            index,
                        ) => {
                            const active =
                                item.value ===
                                value;

                            return (
                                <Pressable
                                    key={
                                        item.value
                                    }
                                    onPress={() => {
                                        onChange(
                                            item.value,
                                        );

                                        setOpen(
                                            false,
                                        );
                                    }}
                                    className={`flex-row items-center px-4 py-3.5 ${index !==
                                        options.length -
                                        1
                                        ? "border-b border-border"
                                        : ""
                                        } ${active
                                            ? "bg-[#587C8D]/5"
                                            : "bg-white"
                                        }`}
                                >
                                    <Text
                                        className={`flex-1 text-sm ${active
                                            ? "font-semibold text-[#587C8D]"
                                            : "text-text"
                                            }`}
                                    >
                                        {
                                            item.label
                                        }
                                    </Text>

                                    {active && (
                                        <Check
                                            size={16}
                                            color="#587C8D"
                                        />
                                    )}
                                </Pressable>
                            );
                        },
                    )}
                </View>
            )}
        </View>
    );
}
