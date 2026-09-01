import {
    Text,
    View,
} from "react-native";

export type DependencyStatus =
    | "UP"
    | "DOWN"
    | "DEGRADED"
    | "UNKNOWN";

type Props = {
    status: DependencyStatus;
};

export default function AdminDependencyStatusBadge({
    status,
}: Props) {
    const config = {
        UP: {
            label: "UP",
            container:
                "bg-emerald-50",
            text:
                "text-success",
        },

        DOWN: {
            label: "DOWN",
            container:
                "bg-red-50",
            text:
                "text-danger",
        },

        DEGRADED: {
            label: "DEGRADED",
            container:
                "bg-[#587C8D]/10",
            text:
                "text-[#587C8D]",
        },

        UNKNOWN: {
            label: "UNKNOWN",
            container:
                "bg-slate-100",
            text:
                "text-slate-600",
        },
    }[status];

    return (
        <View
            className={`rounded-md px-2.5 py-1 ${config.container}`}
        >
            <Text
                className={`text-[9px] font-bold ${config.text}`}
            >
                {config.label}
            </Text>
        </View>
    );
}
