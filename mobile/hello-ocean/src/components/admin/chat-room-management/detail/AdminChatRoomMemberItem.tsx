import {
    ShieldCheck,
    UserRound,
} from "lucide-react-native";

import {
    Text,
    View,
} from "react-native";

export type ChatRoomMemberRole =
    | "CUSTOMER"
    | "PROVIDER"
    | "STAFF";

type Props = {
    name: string;
    role: ChatRoomMemberRole;
    online?: boolean;
    showDivider?: boolean;
};

export default function AdminChatRoomMemberItem({
    name,
    role,
    online = false,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                <UserRound
                    size={20}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-text"
                >
                    {name}
                </Text>

                <Text className="mt-1 text-xs text-text-secondary">
                    {getRoleLabel(role)}
                </Text>
            </View>

            <View className="items-end">
                <View className="flex-row items-center gap-1.5">
                    <View
                        className={`h-2 w-2 rounded-full ${online
                            ? "bg-success"
                            : "bg-slate-300"
                            }`}
                    />

                    <Text className="text-[11px] font-semibold text-text-secondary">
                        {online
                            ? "Hoạt động"
                            : "Ngoại tuyến"}
                    </Text>
                </View>

                {role ===
                    "PROVIDER" && (
                        <View className="mt-1 flex-row items-center gap-1">
                            <ShieldCheck
                                size={11}
                                color="#2F416D"
                            />

                            <Text className="text-[10px] font-semibold text-primary">
                                Nhà cung cấp
                            </Text>
                        </View>
                    )}
            </View>
        </View>
    );
}

function getRoleLabel(
    role: ChatRoomMemberRole,
) {
    switch (role) {
        case "CUSTOMER":
            return "Khách hàng";

        case "PROVIDER":
            return "Nhà cung cấp";

        case "STAFF":
            return "Nhân viên";

        default:
            return "Thành viên";
    }
}
