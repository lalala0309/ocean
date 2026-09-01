import {
    Text,
    View,
} from "react-native";

export type SecuritySeverity =
    | "INFO"
    | "WARNING"
    | "CRITICAL";

type Props = {
    severity: SecuritySeverity;
};

export default function AdminSecurityRiskBadge({
    severity,
}: Props) {
    const config =
        getSeverityConfig(
            severity,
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

function getSeverityConfig(
    severity: SecuritySeverity,
) {
    if (
        severity ===
        "CRITICAL"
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
        severity ===
        "WARNING"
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
