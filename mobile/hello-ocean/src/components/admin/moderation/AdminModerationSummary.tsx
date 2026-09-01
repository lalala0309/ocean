import {
    Bot,
    Flag,
    ShieldAlert,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminModerationItem,
} from "../../../types/admin/moderation";

import {
    getDetectionLabel,
    getModerationStatusConfig,
    getSeverityConfig,
} from "./AdminModerationListItem";

type Props = {
    item: AdminModerationItem;
};

export default function AdminModerationSummary({
    item,
}: Props) {
    const status =
        getModerationStatusConfig(
            item.status,
        );

    const severity =
        getSeverityConfig(
            item.severity,
        );

    const StatusIcon =
        status.icon;

    const DetectionIcon =
        item.detectionType === "AI"
            ? Bot
            : item.detectionType ===
                "REPORT"
                ? Flag
                : ShieldAlert;

    return (
        <View className="rounded-xl border border-border bg-white p-3">
            <View className="flex-row items-center gap-2">
                <View
                    className={`h-10 w-10 items-center justify-center rounded-xl ${status.backgroundClass}`}
                >
                    <StatusIcon
                        size={19}
                        color={
                            status.iconColor
                        }
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-[10px] text-text-secondary">
                        Trạng thái kiểm duyệt
                    </Text>

                    <Text
                        className={`mt-0.5 text-base font-semibold ${status.textClass}`}
                    >
                        {status.label}
                    </Text>
                </View>

                <View
                    className={`rounded-full px-2.5 py-1 ${severity.backgroundClass}`}
                >
                    <Text
                        className={`text-[10px] font-medium ${severity.textClass}`}
                    >
                        Mức {severity.label}
                    </Text>
                </View>
            </View>

            <View className="mt-3 flex-row items-center gap-2 border-t border-border pt-3">
                <DetectionIcon
                    size={14}
                    color="#64748B"
                />

                <Text className="text-xs text-text-secondary">
                    {getDetectionLabel(
                        item.detectionType,
                    )}
                </Text>

                {item.confidence != null && (
                    <Text className="ml-auto text-xs font-medium text-text">
                        {Math.round(
                            item.confidence *
                            100,
                        )}
                        %
                    </Text>
                )}
            </View>
        </View>
    );
}
