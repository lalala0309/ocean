import {
    Text,
    View,
} from "react-native";

export type AdminAuditActionType =
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "SECURITY"
    | "ACTION";

type Props = {
    type: AdminAuditActionType;
};

export default function AdminAuditActionBadge({
    type,
}: Props) {
    const config =
        getConfig(type);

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
    type: AdminAuditActionType,
) {
    if (type === "CREATE") {
        return {
            label: "Tạo mới",
            container: "bg-emerald-50",
            text: "text-success",
        };
    }

    if (type === "UPDATE") {
        return {
            label: "Thay đổi",
            container: "bg-sky",
            text: "text-primary",
        };
    }

    if (type === "DELETE") {
        return {
            label: "Xóa",
            container: "bg-red-50",
            text: "text-danger",
        };
    }

    if (type === "SECURITY") {
        return {
            label: "Bảo mật",
            container: "bg-amber-50",
            text: "text-amber-700",
        };
    }

    return {
        label: "Thao tác",
        container: "bg-slate-100",
        text: "text-text-secondary",
    };
}
