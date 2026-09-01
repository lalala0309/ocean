import {
    AlertTriangle,
    ChevronRight,
    Clock3,
    LockKeyhole,
    MessageCircleMore,
    Store,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminChatRoomStatus =
    | "ACTIVE"
    | "LOCKED"
    | "CLOSED"
    | "ARCHIVED";

export type AdminChatRoomType =
    | "PROVIDER_INTERNAL"
    | "BOOKING"
    | "STAFF_PROVIDER"
    | "PROVIDER_CUSTOMER";

export type AdminChatRoomListItemData = {
    id: string;

    type: AdminChatRoomType;

    status: AdminChatRoomStatus;

    providerName: string;

    lastActiveAt: string;

    hasWarning?: boolean;
};

type Props = {
    room: AdminChatRoomListItemData;

    onPress?: () => void;
};

export default function AdminChatRoomListItem({
    room,
    onPress,
}: Props) {
    const typeLabel =
        getRoomTypeLabel(
            room.type,
        );

    return (
        <Pressable
            onPress={onPress}
            className="mb-1 rounded-2xl border border-border bg-white px-4 py-4 active:bg-cream"
        >
            {/* Header */}
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <MessageCircleMore
                        size={21}
                        color="#2F416D"
                        strokeWidth={2}
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[15px] font-extrabold text-text">
                                {room.id}
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-1 text-xs font-semibold text-primary"
                            >
                                {typeLabel}
                            </Text>
                        </View>

                        <RoomStatusBadge
                            status={
                                room.status
                            }
                        />
                    </View>

                    {/* Provider */}
                    <View className="mt-3 flex-row items-center gap-2">
                        <Store
                            size={15}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm font-semibold text-text"
                        >
                            {
                                room.providerName
                            }
                        </Text>
                    </View>
                </View>
            </View>

            {/* Footer */}
            <View className="mt-4 flex-row items-center border-t border-border pt-3">
                <Clock3
                    size={14}
                    color="#64748B"
                />

                <Text className="ml-1.5 flex-1 text-[11px] text-text-secondary">
                    Hoạt động{" "}
                    {
                        room.lastActiveAt
                    }
                </Text>

                {room.hasWarning && (
                    <View className="mr-3 flex-row items-center gap-1 rounded-lg bg-amber-50 px-2 py-1">
                        <AlertTriangle
                            size={12}
                            color="#D97706"
                        />

                        <Text className="text-[10px] font-bold text-amber-700">
                            Cần chú ý
                        </Text>
                    </View>
                )}

                <ChevronRight
                    size={18}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function RoomStatusBadge({
    status,
}: {
    status: AdminChatRoomStatus;
}) {
    if (status === "ACTIVE") {
        return (
            <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-success">
                    Đang mở
                </Text>
            </View>
        );
    }

    if (status === "LOCKED") {
        return (
            <View className="flex-row items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1">
                <LockKeyhole
                    size={11}
                    color="#DC2626"
                />

                <Text className="text-[10px] font-bold text-danger">
                    Đã khoá
                </Text>
            </View>
        );
    }

    if (status === "CLOSED") {
        return (
            <View className="rounded-lg bg-slate-100 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-slate-600">
                    Đã đóng
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-slate-100 px-2.5 py-1">
            <Text className="text-[10px] font-bold text-slate-500">
                Lưu trữ
            </Text>
        </View>
    );
}

function getRoomTypeLabel(
    type: AdminChatRoomType,
) {
    switch (type) {
        case "PROVIDER_INTERNAL":
            return "Nội bộ nhà cung cấp";

        case "BOOKING":
            return "Phòng theo Booking";

        case "STAFF_PROVIDER":
            return "Nhân viên ↔ Nhà cung cấp";

        case "PROVIDER_CUSTOMER":
            return "Nhà cung cấp ↔ Khách hàng";

        default:
            return "Phòng chat";
    }
}
