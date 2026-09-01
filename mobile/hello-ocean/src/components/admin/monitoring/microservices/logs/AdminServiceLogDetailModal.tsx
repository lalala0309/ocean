import {
    Copy,
    X,
} from "lucide-react-native";

import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    AdminServiceLogItemData,
} from "./AdminServiceLogItem";

type Props = {
    visible: boolean;

    log:
    | AdminServiceLogItemData
    | null;

    onClose: () => void;
};

export default function AdminServiceLogDetailModal({
    visible,
    log,
    onClose,
}: Props) {
    if (!log) {
        return null;
    }

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[82%] rounded-t-2xl bg-white">
                    <View className="flex-row items-center border-b border-border px-4 py-4">
                        <View className="flex-1">
                            <Text className="text-base font-bold text-text">
                                Chi tiết log
                            </Text>

                            <Text className="mt-1 text-[11px] text-text-secondary">
                                {
                                    log.timestamp
                                }
                            </Text>
                        </View>

                        <Pressable
                            onPress={onClose}
                            className="h-9 w-9 items-center justify-center rounded-lg bg-background"
                        >
                            <X
                                size={18}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        className="px-4"
                        contentContainerStyle={{
                            paddingVertical: 16,
                            paddingBottom: 28,
                        }}
                    >
                        <InfoRow
                            label="Level"
                            value={
                                log.level
                            }
                        />

                        {log.logger && (
                            <InfoRow
                                label="Logger"
                                value={
                                    log.logger
                                }
                            />
                        )}

                        {log.traceId && (
                            <InfoRow
                                label="Trace ID"
                                value={
                                    log.traceId
                                }
                            />
                        )}

                        {log.requestId && (
                            <InfoRow
                                label="Request ID"
                                value={
                                    log.requestId
                                }
                            />
                        )}

                        <View className="mt-5">
                            <Text className="text-xs font-semibold text-text-secondary">
                                Message
                            </Text>

                            <View className="mt-2 rounded-xl bg-background p-3">
                                <Text className="text-sm leading-6 text-text">
                                    {
                                        log.message
                                    }
                                </Text>
                            </View>
                        </View>

                        {log.stackTrace && (
                            <View className="mt-5">
                                <View className="flex-row items-center justify-between">
                                    <Text className="text-xs font-semibold text-text-secondary">
                                        Stack trace
                                    </Text>

                                    <Pressable
                                        onPress={() => {
                                            console.log(
                                                "Copy stack trace",
                                            );
                                        }}
                                        className="flex-row items-center gap-1"
                                    >
                                        <Copy
                                            size={13}
                                            color="#587C8D"
                                        />

                                        <Text className="text-[11px] font-semibold text-[#587C8D]">
                                            Sao chép
                                        </Text>
                                    </Pressable>
                                </View>

                                <View className="mt-2 rounded-xl bg-slate-950 p-3">
                                    <Text className="text-[11px] leading-5 text-slate-100">
                                        {
                                            log.stackTrace
                                        }
                                    </Text>
                                </View>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

function InfoRow({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <View className="flex-row items-start justify-between gap-4 border-b border-border py-3">
            <Text className="text-xs text-text-secondary">
                {label}
            </Text>

            <Text className="max-w-[68%] text-right text-xs font-semibold text-text">
                {value}
            </Text>
        </View>
    );
}
