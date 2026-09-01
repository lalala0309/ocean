import {
    ChevronRight,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type ServiceLogLevel =
    | "INFO"
    | "WARN"
    | "ERROR";

export type AdminServiceLogItemData = {
    id: string;

    timestamp: string;

    level: ServiceLogLevel;

    message: string;

    logger?: string;

    traceId?: string;

    requestId?: string;

    stackTrace?: string;
};

type Props = {
    log: AdminServiceLogItemData;

    onPress?: () => void;
};

export default function AdminServiceLogItem({
    log,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="border-b border-border bg-white px-4 py-3.5 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <LogLevelBadge
                    level={
                        log.level
                    }
                />

                <View className="flex-1">
                    <View className="flex-row items-center justify-between gap-3">
                        <Text className="text-[11px] text-text-secondary">
                            {
                                log.timestamp
                            }
                        </Text>

                        {log.traceId && (
                            <Text
                                numberOfLines={1}
                                className="max-w-[45%] text-[10px] font-medium text-[#587C8D]"
                            >
                                Trace{" "}
                                {
                                    log.traceId
                                }
                            </Text>
                        )}
                    </View>

                    <Text
                        numberOfLines={3}
                        className="mt-2 text-sm leading-5 text-text"
                    >
                        {
                            log.message
                        }
                    </Text>

                    {(log.logger ||
                        log.requestId) && (
                            <View className="mt-2 flex-row flex-wrap gap-x-3 gap-y-1">
                                {log.logger && (
                                    <Text className="text-[10px] text-text-secondary">
                                        {
                                            log.logger
                                        }
                                    </Text>
                                )}

                                {log.requestId && (
                                    <Text className="text-[10px] text-text-secondary">
                                        Request{" "}
                                        {
                                            log.requestId
                                        }
                                    </Text>
                                )}
                            </View>
                        )}
                </View>

                <ChevronRight
                    size={16}
                    color="#94A3B8"
                />
            </View>
        </Pressable>
    );
}

function LogLevelBadge({
    level,
}: {
    level: ServiceLogLevel;
}) {
    const config = {
        INFO: {
            container:
                "bg-[#587C8D]/10",
            text:
                "text-[#587C8D]",
        },

        WARN: {
            container:
                "bg-amber-50",
            text:
                "text-amber-700",
        },

        ERROR: {
            container:
                "bg-red-50",
            text:
                "text-danger",
        },
    }[level];

    return (
        <View
            className={`mt-0.5 rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-bold ${config.text}`}
            >
                {level}
            </Text>
        </View>
    );
}
