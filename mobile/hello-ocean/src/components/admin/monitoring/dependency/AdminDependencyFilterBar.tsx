import {
    Pressable,
    Text,
    View,
} from "react-native";

export type DependencyDirection =
    | "ALL"
    | "UPSTREAM"
    | "DOWNSTREAM";

export type DependencyStatusFilter =
    | "ALL"
    | "UP"
    | "DEGRADED"
    | "DOWN";

export type DependencySourceFilter =
    | "ALL"
    | "DECLARED"
    | "TRACE";

type Props = {
    direction: DependencyDirection;
    onDirectionChange: (
        value: DependencyDirection,
    ) => void;

    status: DependencyStatusFilter;
    onStatusChange: (
        value: DependencyStatusFilter,
    ) => void;

    source: DependencySourceFilter;
    onSourceChange: (
        value: DependencySourceFilter,
    ) => void;
};

export default function AdminDependencyFilterBar({
    direction,
    onDirectionChange,
    status,
    onStatusChange,
    source,
    onSourceChange,
}: Props) {
    return (
        <View className="gap-4">
            <FilterGroup
                title="Quan hệ"
                items={[
                    {
                        label: "Tất cả",
                        value: "ALL",
                    },
                    {
                        label: "Upstream",
                        value: "UPSTREAM",
                    },
                    {
                        label: "Downstream",
                        value: "DOWNSTREAM",
                    },
                ]}
                value={direction}
                onChange={onDirectionChange}
            />

            <FilterGroup
                title="Trạng thái"
                items={[
                    {
                        label: "Tất cả",
                        value: "ALL",
                    },
                    {
                        label: "UP",
                        value: "UP",
                    },
                    {
                        label: "Degraded",
                        value: "DEGRADED",
                    },
                    {
                        label: "Down",
                        value: "DOWN",
                    },
                ]}
                value={status}
                onChange={onStatusChange}
            />

            <FilterGroup
                title="Nguồn dependency"
                items={[
                    {
                        label: "Tất cả",
                        value: "ALL",
                    },
                    {
                        label: "Khai báo",
                        value: "DECLARED",
                    },
                    {
                        label: "Suy ra từ trace",
                        value: "TRACE",
                    },
                ]}
                value={source}
                onChange={onSourceChange}
            />
        </View>
    );
}

function FilterGroup<T extends string>({
    title,
    items,
    value,
    onChange,
}: {
    title: string;

    items: {
        label: string;
        value: T;
    }[];

    value: T;

    onChange: (
        value: T,
    ) => void;
}) {
    return (
        <View>
            <Text className="mb-2 text-[10px] font-medium uppercase tracking-wide text-text-secondary">
                {title}
            </Text>

            <View className="flex-row flex-wrap gap-2">
                {items.map(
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
                                className={`rounded-md border px-3 py-2 ${active
                                    ? "border-[#587C8D] bg-[#587C8D]"
                                    : "border-border bg-white"
                                    }`}
                            >
                                <Text
                                    className={`text-[10px] font-medium ${active
                                        ? "text-white"
                                        : "text-text-secondary"
                                        }`}
                                >
                                    {
                                        item.label
                                    }
                                </Text>
                            </Pressable>
                        );
                    },
                )}
            </View>
        </View>
    );
}
