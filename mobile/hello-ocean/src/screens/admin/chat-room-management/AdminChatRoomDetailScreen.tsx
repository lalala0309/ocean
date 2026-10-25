import type { RouteProp } from "@react-navigation/native";
import {
    AlertTriangle,
    Ban,
    CalendarCheck2,
    Clock3,
    FileImage,
    Flag,
    History,
    LockKeyhole,
    MessageCircleMore,
    MessageSquareText,
    ShieldAlert,
    Store,
    Users
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminChatRoomMemberItem from "../../../components/admin/chat-room-management/detail/AdminChatRoomMemberItem";

import AdminChatRoomModerationItem from "../../../components/admin/chat-room-management/detail/AdminChatRoomModerationItem";

import AdminChatRoomStatGrid, {
    type ChatRoomStatItem,
} from "../../../components/admin/chat-room-management/detail/AdminChatRoomStatGrid";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

type AdminChatRoomDetailRouteProp =
    RouteProp<
        AdminStackParamList,
        "AdminChatRoomDetail"
    >;

/* =========================
   MOCK DATA
========================= */

const ACTIVITY_STATS: ChatRoomStatItem[] = [
    {
        label: "Tổng tin nhắn",
        value: "248",
        description: "Từ khi tạo phòng",
        icon: MessageSquareText,
    },
    {
        label: "Hôm nay",
        value: "32",
        description: "Tin nhắn mới",
        icon: Clock3,
    },
    {
        label: "Thành viên",
        value: "2",
        description: "Đang tham gia",
        icon: Users,
    },
    {
        label: "Tệp / ảnh",
        value: "18",
        description: "Đã chia sẻ",
        icon: FileImage,
    },
];

const MODERATION_STATS: ChatRoomStatItem[] = [
    {
        label: "Bị gắn cờ",
        value: "3",
        description: "Cần kiểm tra",
        icon: ShieldAlert,
    },
    {
        label: "Báo cáo",
        value: "1",
        description: "Từ người dùng",
        icon: Flag,
    },
    {
        label: "Đã ẩn",
        value: "2",
        description: "Tin nhắn",
        icon: Ban,
    },
    {
        label: "Vi phạm",
        value: "4",
        description: "Đã phát hiện",
        icon: AlertTriangle,
    },
];

/* =========================
   SCREEN
========================= */

export default function AdminChatRoomDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<AdminChatRoomDetailRouteProp>();

    const roomId =
        route.params?.roomId ??
        "CR-0241";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết phòng chat"
                subtitle={roomId}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Room summary */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sky">
                            <MessageCircleMore
                                size={23}
                                color="#2F416D"
                                strokeWidth={2}
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            roomId
                                        }
                                    </Text>

                                    <Text className="mt-1 text-xs font-bold text-primary">
                                        Nhà cung
                                        cấp ↔
                                        Khách hàng
                                    </Text>
                                </View>

                                <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
                                    <Text className="text-[10px] font-black text-success">
                                        ĐANG MỞ
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-4 flex-row items-center gap-2">
                                <Store
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="flex-1 text-sm font-bold text-text">
                                    Ocean
                                    Cleaning
                                </Text>
                            </View>

                            <View className="mt-2 flex-row items-center gap-2">
                                <CalendarCheck2
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    Booking
                                    #BK1024
                                </Text>
                            </View>

                            <View className="mt-2 flex-row items-center gap-2">
                                <Clock3
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    Tạo lúc
                                    08/08/2026
                                    · 09:14
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Activity statistics */}
                <AdminSection
                    title="Thống kê hoạt động"
                    description="Hoạt động bên trong phòng chat"
                >
                    <AdminChatRoomStatGrid
                        items={
                            ACTIVITY_STATS
                        }
                    />
                </AdminSection>

                {/* Moderation statistics */}
                <AdminSection
                    title="Thống kê kiểm duyệt"
                    description="Các vấn đề được hệ thống và người dùng ghi nhận"
                >
                    <AdminChatRoomStatGrid
                        items={
                            MODERATION_STATS
                        }
                    />
                </AdminSection>

                {/* Room information */}
                <AdminSection
                    title="Thông tin phòng"
                    description="Thông tin quản trị cơ bản"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <InfoRow
                            label="Mã phòng"
                            value={roomId}
                        />

                        <InfoRow
                            label="Loại phòng"
                            value="Nhà cung cấp ↔ Khách hàng"
                        />

                        <InfoRow
                            label="Booking"
                            value="#BK1024"
                        />

                        <InfoRow
                            label="Nhà cung cấp"
                            value="Ocean Cleaning"
                        />

                        <InfoRow
                            label="Tạo lúc"
                            value="08/08/2026 · 09:14"
                        />

                        <InfoRow
                            label="Hoạt động cuối"
                            value="10:42"
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Members */}
                <AdminSection
                    title="Thành viên"
                    description="Các tài khoản đang thuộc phòng chat"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminChatRoomMemberItem
                            name="Nguyễn Văn A"
                            role="CUSTOMER"
                            online
                        />

                        <AdminChatRoomMemberItem
                            name="Ocean Cleaning"
                            role="PROVIDER"
                            online
                            showDivider={
                                false
                            }
                        />
                    </View>
                </AdminSection>

                {/* Moderation content */}
                <AdminSection
                    title="Nội dung cần quản trị"
                    description="Chỉ hiển thị nội dung bị gắn cờ hoặc báo cáo"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <AdminChatRoomModerationItem
                            id="MSG-1452"
                            type="FLAGGED"
                            title="Chia sẻ số điện thoại"
                            description="Hệ thống phát hiện nội dung có khả năng chứa thông tin liên hệ cá nhân."
                            time="10:42"
                            onPress={() => {
                                console.log(
                                    "Mở MSG-1452",
                                );
                            }}
                        />

                        <AdminChatRoomModerationItem
                            id="MSG-1448"
                            type="OFF_PLATFORM"
                            title="Nghi giao dịch ngoài sàn"
                            description="Nội dung có dấu hiệu hướng người dùng thực hiện giao dịch ngoài Ocean."
                            time="10:31"
                            onPress={() => {
                                console.log(
                                    "Mở MSG-1448",
                                );
                            }}
                        />

                        <AdminChatRoomModerationItem
                            id="MSG-1439"
                            type="REPORTED"
                            title="Tin nhắn bị báo cáo"
                            description="Khách hàng đã gửi báo cáo yêu cầu quản trị viên xem xét."
                            time="10:18"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                console.log(
                                    "Mở MSG-1439",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Privacy */}
                <View className="mb-6 rounded-2xl border border-sky bg-sky/40 p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-10 w-10 items-center justify-center rounded-xl bg-white">
                            <ShieldAlert
                                size={20}
                                color="#2F416D"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-sm font-black text-primary">
                                Nội dung trò
                                chuyện được bảo
                                vệ
                            </Text>

                            <Text className="mt-1 text-xs leading-5 text-text-secondary">
                                Chỉ các nội dung
                                liên quan đến báo
                                cáo, vi phạm hoặc
                                tranh chấp mới được
                                hiển thị cho mục
                                đích quản trị.
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Room actions */}
                <AdminSection
                    title="Quản lý phòng"
                    description="Các thao tác quản trị đối với phòng chat"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Đóng phòng",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <MessageCircleMore
                                size={18}
                                color="#2F416D"
                            />

                            <Text className="text-sm font-bold text-primary">
                                Đóng phòng
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Khóa phòng",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-danger px-4 py-3.5 active:opacity-90"
                        >
                            <LockKeyhole
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Khóa phòng
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Xem lịch sử xử lý",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <History
                                size={18}
                                color="#64748B"
                            />

                            <Text className="text-sm font-bold text-text">
                                Xem lịch sử
                                xử lý
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   INFO ROW
========================= */

function InfoRow({
    label,
    value,
    showDivider = true,
}: {
    label: string;
    value: string;
    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                className="max-w-[60%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}
