import {
    Check,
    RotateCcw,
    X,
} from "lucide-react-native";

import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

export type TrafficMethod =
    | "ALL"
    | "GET"
    | "POST"
    | "PUT"
    | "DELETE";

export type TrafficStatus =
    | "ALL"
    | "2XX"
    | "4XX"
    | "5XX";

export type TrafficAdvancedFilter = {
    service: string;

    endpoint: string;

    method:
    TrafficMethod;

    status:
    TrafficStatus;
};

type Props = {
    visible: boolean;

    value:
    TrafficAdvancedFilter;

    onChange: (
        value:
            TrafficAdvancedFilter,
    ) => void;

    onClose: () => void;

    onApply: () => void;

    onReset: () => void;
};

const SERVICES = [
    "ALL",
    "AUTH-SERVICE",
    "BOOKING-SERVICE",
    "PAYMENT-SERVICE",
    "PROVIDER-SERVICE",
    "CALL-SERVICE",
];

const METHODS: TrafficMethod[] = [
    "ALL",
    "GET",
    "POST",
    "PUT",
    "DELETE",
];

const STATUSES: TrafficStatus[] = [
    "ALL",
    "2XX",
    "4XX",
    "5XX",
];

export default function AdminTrafficAdvancedFilterModal({
    visible,
    value,
    onChange,
    onClose,
    onApply,
    onReset,
}: Props) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[85%] rounded-t-2xl bg-background">
                    {/* Header */}
                    <View className="flex-row items-center border-b border-border bg-white px-4 py-4">
                        <View className="flex-1">
                            <Text className="text-base font-bold text-text">
                                Bộ lọc nâng cao
                            </Text>

                            <Text className="mt-1 text-xs text-text-secondary">
                                Lọc dữ liệu API Traffic Analytics
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onClose
                            }
                            className="h-9 w-9 items-center justify-center rounded-lg bg-background"
                        >
                            <X
                                size={18}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            padding: 16,
                            paddingBottom:
                                24,
                        }}
                    >
                        {/* Service */}
                        <FilterSection
                            title="Service"
                            description="Chọn microservice cần phân tích"
                        >
                            <View className="flex-row flex-wrap gap-2">
                                {SERVICES.map(
                                    (
                                        service,
                                    ) => {
                                        const active =
                                            value.service ===
                                            service;

                                        return (
                                            <Pressable
                                                key={
                                                    service
                                                }
                                                onPress={() => {
                                                    onChange(
                                                        {
                                                            ...value,
                                                            service,
                                                        },
                                                    );
                                                }}
                                                className={`flex-row items-center gap-1.5 rounded-md border px-3 py-2 ${active
                                                    ? "border-[#587C8D] bg-[#587C8D]"
                                                    : "border-border bg-white"
                                                    }`}
                                            >
                                                {active && (
                                                    <Check
                                                        size={
                                                            12
                                                        }
                                                        color="#FFFFFF"
                                                    />
                                                )}

                                                <Text
                                                    className={`text-[10px] font-semibold ${active
                                                        ? "text-white"
                                                        : "text-text-secondary"
                                                        }`}
                                                >
                                                    {service ===
                                                        "ALL"
                                                        ? "Tất cả"
                                                        : service}
                                                </Text>
                                            </Pressable>
                                        );
                                    },
                                )}
                            </View>
                        </FilterSection>

                        {/* Endpoint */}
                        <FilterSection
                            title="Endpoint"
                            description="Có thể nhập toàn bộ hoặc một phần path"
                        >
                            <TextInput
                                value={
                                    value.endpoint
                                }
                                onChangeText={(
                                    endpoint,
                                ) => {
                                    onChange(
                                        {
                                            ...value,
                                            endpoint,
                                        },
                                    );
                                }}
                                placeholder="/api/payments/**"
                                placeholderTextColor="#94A3B8"
                                autoCapitalize="none"
                                autoCorrect={
                                    false
                                }
                                className="h-12 rounded-lg border border-border bg-white px-4 text-sm text-text"
                            />
                        </FilterSection>

                        {/* Method */}
                        <FilterSection
                            title="HTTP Method"
                        >
                            <View className="flex-row flex-wrap gap-2">
                                {METHODS.map(
                                    (
                                        method,
                                    ) => (
                                        <FilterOption
                                            key={
                                                method
                                            }
                                            label={
                                                method ===
                                                    "ALL"
                                                    ? "Tất cả"
                                                    : method
                                            }
                                            active={
                                                value.method ===
                                                method
                                            }
                                            onPress={() => {
                                                onChange(
                                                    {
                                                        ...value,
                                                        method,
                                                    },
                                                );
                                            }}
                                        />
                                    ),
                                )}
                            </View>
                        </FilterSection>

                        {/* Status */}
                        <FilterSection
                            title="Status Code"
                        >
                            <View className="flex-row flex-wrap gap-2">
                                {STATUSES.map(
                                    (
                                        status,
                                    ) => (
                                        <FilterOption
                                            key={
                                                status
                                            }
                                            label={
                                                status ===
                                                    "ALL"
                                                    ? "Tất cả"
                                                    : status.toLowerCase()
                                            }
                                            active={
                                                value.status ===
                                                status
                                            }
                                            onPress={() => {
                                                onChange(
                                                    {
                                                        ...value,
                                                        status,
                                                    },
                                                );
                                            }}
                                        />
                                    ),
                                )}
                            </View>
                        </FilterSection>
                    </ScrollView>

                    {/* Actions */}
                    <View className="flex-row gap-2 border-t border-border bg-white px-4 pb-6 pt-4">
                        <Pressable
                            onPress={
                                onReset
                            }
                            className="flex-1 flex-row items-center justify-center gap-2 rounded-lg border border-border bg-white py-3 active:bg-cream"
                        >
                            <RotateCcw
                                size={15}
                                color="#64748B"
                            />

                            <Text className="text-sm font-semibold text-text-secondary">
                                Đặt lại
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={
                                onApply
                            }
                            className="flex-1 items-center justify-center rounded-lg bg-[#587C8D] py-3 active:opacity-90"
                        >
                            <Text className="text-sm font-semibold text-white">
                                Áp dụng
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

function FilterSection({
    title,
    description,
    children,
}: {
    title: string;

    description?: string;

    children:
    React.ReactNode;
}) {
    return (
        <View className="mb-6">
            <Text className="text-sm font-semibold text-text">
                {title}
            </Text>

            {description && (
                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            )}

            <View className="mt-3">
                {children}
            </View>
        </View>
    );
}

function FilterOption({
    label,
    active,
    onPress,
}: {
    label: string;

    active: boolean;

    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`rounded-md border px-4 py-2.5 ${active
                ? "border-[#587C8D] bg-[#587C8D]"
                : "border-border bg-white"
                }`}
        >
            <Text
                className={`text-[11px] font-semibold ${active
                    ? "text-white"
                    : "text-text-secondary"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}
