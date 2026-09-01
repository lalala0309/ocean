import {
    Text,
    View,
} from "react-native";

export type AdminLoginStatus =
    | "SUCCESS"
    | "FAILED";

type Props = {
    status: AdminLoginStatus;
};

export default function AdminLoginStatusBadge({
    status,
}: Props) {
    const success =
        status === "SUCCESS";

    return (
        <View
            className={`rounded-md px-2 py-1 ${success
                ? "bg-emerald-50"
                : "bg-red-50"
                }`}
        >
            <Text
                className={`text-[9px] font-medium ${success
                    ? "text-success"
                    : "text-danger"
                    }`}
            >
                {success
                    ? "Thành công"
                    : "Thất bại"}
            </Text>
        </View>
    );
}
