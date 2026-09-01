import {
    Text,
    View,
} from "react-native";

export type SystemNotificationStatus =
    | "DRAFT"
    | "SCHEDULED"
    | "SENT"
    | "CANCELLED";

type Props = {
    status: SystemNotificationStatus;
};

export default function AdminSystemNotificationStatusBadge({
    status,
}: Props) {
    const config =
        getStatusConfig(status);

    return (
        <View
            className={`rounded-md px-2 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-medium ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}

function getStatusConfig(
    status: SystemNotificationStatus,
) {
    if (status === "SENT") {
        return {
            label: "Đã gửi",
            container: "bg-emerald-50",
            text: "text-success",
        };
    }

    if (status === "SCHEDULED") {
        return {
            label: "Đã lên lịch",
            container: "bg-sky",
            text: "text-primary",
        };
    }

    if (status === "CANCELLED") {
        return {
            label: "Đã hủy",
            container: "bg-red-50",
            text: "text-danger",
        };
    }

    return {
        label: "Bản nháp",
        container: "bg-slate-100",
        text: "text-text-secondary",
    };
}
