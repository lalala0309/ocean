import {
    Text,
    View,
} from "react-native";

export type AdminAlertLevel =
    | "CRITICAL"
    | "WARNING"
    | "INFO";

type Props = {
    level: AdminAlertLevel;
};

export default function AdminAlertLevelBadge({
    level,
}: Props) {
    const config =
        getConfig(
            level,
        );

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

function getConfig(
    level: AdminAlertLevel,
) {
    if (
        level === "CRITICAL"
    ) {
        return {
            label:
                "Nghiêm trọng",
            container:
                "bg-red-50",
            text:
                "text-danger",
        };
    }

    if (
        level === "WARNING"
    ) {
        return {
            label:
                "Cảnh báo",
            container:
                "bg-amber-50",
            text:
                "text-amber-700",
        };
    }

    return {
        label:
            "Thông tin",
        container:
            "bg-sky",
        text:
            "text-primary",
    };
}
