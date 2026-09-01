import type {
    LucideIcon,
} from "lucide-react-native";

import {
    AlertTriangle,
    Ban,
    ChevronRight,
    Clock3,
    FileWarning,
    History,
    LockKeyhole,
    MessageCircleMore,
    MessageSquareWarning,
    Search,
    ShieldAlert,
    ShieldCheck,
    Store,
    UserRound,
    Users,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminLayout from "../../../layouts/AdminLayout";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

type SummaryStatProps = {
    title: string;
    value: string;
    description: string;
    icon: LucideIcon;
};

type RoomTypeStatProps = {
    title: string;
    value: string;
    description: string;
    icon: LucideIcon;
};

type ManagementItemProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    value?: string;
    badge?: number;
    showDivider?: boolean;
    onPress?: () => void;
};

type ActivityItemProps = {
    title: string;
    description: string;
    time: string;
    type:
    | "warning"
    | "danger"
    | "normal";
    showDivider?: boolean;
};

/* =========================
   MOCK DATA
========================= */

const CHAT_ROOM_STATS: SummaryStatProps[] = [
    {
        title: "Phòng chat",
        value: "1.248",
        description: "Tổng số phòng",
        icon: MessageCircleMore,
    },
    {
        title: "Đang hoạt động",
        value: "326",
        description: "Phòng đang mở",
        icon: Users,
    },
    {
        title: "Bị gắn cờ",
        value: "18",
        description: "Nội dung cần kiểm tra",
        icon: ShieldAlert,
    },
    {
        title: "Chờ xử lý",
        value: "7",
        description: "Báo cáo mới",
        icon: Clock3,
    },
];

const ACTIVE_ROOM_TYPE_STATS: RoomTypeStatProps[] = [
    {
        title: "Phòng nội bộ nhà cung cấp",
        value: "86",
        description:
            "Trao đổi nội bộ trong nhà cung cấp",
        icon: Store,
    },
    {
        title: "Phòng theo Booking",
        value: "142",
        description:
            "Phòng được tạo theo Booking",
        icon: MessageCircleMore,
    },
    {
        title: "Nhân viên ↔ Nhà cung cấp",
        value: "54",
        description:
            "Trao đổi giữa nhân viên và nhà cung cấp",
        icon: Users,
    },
    {
        title: "Nhà cung cấp ↔ Khách hàng",
        value: "44",
        description:
            "Trao đổi trực tiếp với khách hàng",
        icon: UserRound,
    },
];

const RECENT_ACTIVITIES: ActivityItemProps[] = [
    {
        title: "Booking #BK1024",
        description:
            "Tin nhắn có dấu hiệu chia sẻ số điện thoại.",
        time: "10:42",
        type: "warning",
    },
    {
        title: "Booking #BK1018",
        description:
            "Khách hàng vừa báo cáo một tin nhắn.",
        time: "10:31",
        type: "danger",
    },
    {
        title: "Phòng #CR-0184",
        description:
            "Phòng đã bị khóa do nghi ngờ giao dịch ngoài sàn.",
        time: "09:48",
        type: "danger",
    },
    {
        title: "Tài khoản #US-1048",
        description:
            "Đã hết thời gian cấm chat tạm thời.",
        time: "08:55",
        type: "normal",
        showDivider: false,
    },
];

/* =========================
   SCREEN
========================= */

export default function AdminChatRoomManagementScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Quản lý phòng chat"
                subtitle="Theo dõi và kiểm soát hoạt động trò chuyện"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Tiêu đề */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Quản lý phòng chat
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi phòng chat, nội dung
                        bị báo cáo, vi phạm và các hạn
                        chế trò chuyện trên Ocean.
                    </Text>
                </View>

                {/* Tìm kiếm */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Mở tìm kiếm phòng chat",
                        );
                    }}
                    className="mb-6 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Search
                        size={20}
                        color="#64748B"
                    />

                    <Text className="flex-1 text-sm text-text-secondary">
                        Tìm Booking, phòng chat,
                        cửa hàng, người dùng...
                    </Text>
                </Pressable>

                {/* Tổng quan */}
                <AdminSection
                    title="Tổng quan"
                    description="Tình trạng hoạt động của hệ thống phòng chat"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <View className="flex-row border-b border-border">
                            <SummaryStatItem
                                {...CHAT_ROOM_STATS[0]}
                                showRightDivider
                            />

                            <SummaryStatItem
                                {...CHAT_ROOM_STATS[1]}
                            />
                        </View>

                        <View className="flex-row">
                            <SummaryStatItem
                                {...CHAT_ROOM_STATS[2]}
                                showRightDivider
                            />

                            <SummaryStatItem
                                {...CHAT_ROOM_STATS[3]}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Phòng theo loại */}
                <AdminSection
                    title="Phòng đang hoạt động theo loại"
                    description="Phân bố 326 phòng đang hoạt động"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {ACTIVE_ROOM_TYPE_STATS.map(
                            (
                                item,
                                index,
                            ) => (
                                <RoomTypeStatItem
                                    key={
                                        item.title
                                    }
                                    {...item}
                                    showDivider={
                                        index !==
                                        ACTIVE_ROOM_TYPE_STATS.length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Cần xử lý */}
                <AdminSection
                    title="Cần xử lý"
                    description="Các vấn đề đang cần quản trị viên xem xét"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <ManagementItem
                            title="Báo cáo chờ xử lý"
                            description="Báo cáo về tin nhắn, phòng chat hoặc người dùng"
                            icon={
                                MessageSquareWarning
                            }
                            badge={7}
                            onPress={() => {
                                console.log(
                                    "Mở báo cáo chờ xử lý",
                                );
                            }}
                        />

                        <ManagementItem
                            title="Nội dung bị gắn cờ"
                            description="Tin nhắn hoặc tệp được hệ thống đánh dấu"
                            icon={
                                ShieldAlert
                            }
                            badge={18}
                            onPress={() => {
                                console.log(
                                    "Mở nội dung bị gắn cờ",
                                );
                            }}
                        />

                        <ManagementItem
                            title="Phòng đang bị khóa"
                            description="Phòng bị khóa do vi phạm hoặc tranh chấp"
                            icon={
                                LockKeyhole
                            }
                            value="3"
                            showDivider={
                                false
                            }
                            onPress={() => {
                                console.log(
                                    "Mở phòng bị khóa",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Quản lý */}
                <AdminSection
                    title="Quản lý"
                    description="Quản lý phòng chat, nội dung và hạn chế"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <ManagementItem
                            title="Danh sách phòng chat"
                            description="Xem theo loại, Booking, cửa hàng, trạng thái và thời gian"
                            icon={MessageCircleMore}
                            value="1.248"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatRooms",
                                );
                            }}
                        />

                        <ManagementItem
                            title="Tin nhắn và tệp"
                            description="Nội dung bị báo cáo, gắn cờ, ẩn hoặc xóa mềm"
                            icon={
                                FileWarning
                            }
                            badge={18}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatMessageManagement",
                                );
                            }}
                        />

                        <ManagementItem
                            title="Báo cáo vi phạm"
                            description="Tiếp nhận, xem xét và xử lý báo cáo liên quan"
                            icon={AlertTriangle}
                            badge={7}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatReports",
                                );
                            }}
                        />

                        <ManagementItem
                            title="Hạn chế trò chuyện"
                            description="Quản lý tài khoản bị hạn chế quyền trò chuyện"
                            icon={Ban}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatRestrictions",
                                );
                            }}
                        />

                        <ManagementItem
                            title="Lịch sử xử lý"
                            description="Bằng chứng, quyết định và thao tác quản trị"
                            icon={
                                History
                            }
                            showDivider={
                                false
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatHistory",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Hoạt động gần đây */}
                <AdminSection
                    title="Hoạt động gần đây"
                    description="Các sự kiện quản trị phòng chat mới nhất"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {RECENT_ACTIVITIES.map(
                            (
                                item,
                                index,
                            ) => (
                                <ActivityItem
                                    key={`${item.title}-${index}`}
                                    {...item}
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Quyền riêng tư */}
                <View className="mb-4 flex-row items-start gap-3 rounded-2xl border border-sky bg-sky/40 px-4 py-4">
                    <View className="mt-0.5 h-10 w-10 items-center justify-center rounded-xl bg-white">
                        <ShieldCheck
                            size={20}
                            color="#2F416D"
                            strokeWidth={2}
                        />
                    </View>

                    <View className="flex-1">
                        <Text className="text-sm font-black text-primary">
                            Bảo vệ quyền riêng tư
                        </Text>

                        <Text className="mt-1 text-xs leading-5 text-text-secondary">
                            Quản trị viên chỉ truy
                            cập nội dung trò chuyện
                            khi có báo cáo, vi phạm,
                            tranh chấp hoặc lý do
                            quản trị hợp lệ.
                        </Text>
                    </View>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   SUMMARY STAT
========================= */

function SummaryStatItem({
    title,
    value,
    description,
    icon: Icon,
    showRightDivider = false,
}: SummaryStatProps & {
    showRightDivider?: boolean;
}) {
    return (
        <View
            className={`flex-1 px-4 py-5 ${showRightDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <View className="mb-3 h-9 w-9 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <Text className="text-2xl font-black text-text">
                {value}
            </Text>

            <Text
                numberOfLines={1}
                className="mt-1 text-[13px] font-bold text-text"
            >
                {title}
            </Text>

            <Text
                numberOfLines={1}
                className="mt-1 text-[11px] text-text-secondary"
            >
                {description}
            </Text>
        </View>
    );
}

/* =========================
   ROOM TYPE
========================= */

function RoomTypeStatItem({
    title,
    value,
    description,
    icon: Icon,
    showDivider = true,
}: RoomTypeStatProps & {
    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={20}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-[14px] font-bold text-text"
                >
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-xs text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            <View className="items-end">
                <Text className="text-lg font-black text-primary">
                    {value}
                </Text>

                <Text className="mt-0.5 text-[10px] font-semibold text-text-secondary">
                    phòng
                </Text>
            </View>
        </View>
    );
}

/* =========================
   MANAGEMENT
========================= */

function ManagementItem({
    title,
    description,
    icon: Icon,
    value,
    badge,
    showDivider = true,
    onPress,
}: ManagementItemProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={21}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-[15px] font-bold text-text"
                >
                    {title}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-1 text-xs leading-5 text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            {value && (
                <Text className="mr-1 text-sm font-black text-primary">
                    {value}
                </Text>
            )}

            {!!badge && badge > 0 && (
                <View className="mr-1 min-w-7 items-center rounded-lg bg-danger px-2 py-1">
                    <Text className="text-xs font-black text-white">
                        {badge > 99
                            ? "99+"
                            : badge}
                    </Text>
                </View>
            )}

            <ChevronRight
                size={18}
                color="#64748B"
            />
        </Pressable>
    );
}

/* =========================
   ACTIVITY
========================= */

function ActivityItem({
    title,
    description,
    time,
    type,
    showDivider = true,
}: ActivityItemProps) {
    const Icon =
        type === "danger"
            ? AlertTriangle
            : type === "warning"
                ? ShieldAlert
                : ShieldCheck;

    const iconColor =
        type === "danger"
            ? "#DC2626"
            : type === "warning"
                ? "#D97706"
                : "#2F416D";

    return (
        <View
            className={`flex-row gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-cream">
                <Icon
                    size={19}
                    color={iconColor}
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center justify-between gap-3">
                    <Text
                        numberOfLines={1}
                        className="flex-1 text-sm font-bold text-text"
                    >
                        {title}
                    </Text>

                    <Text className="text-[11px] font-semibold text-text-secondary">
                        {time}
                    </Text>
                </View>

                <Text
                    numberOfLines={2}
                    className="mt-1 text-xs leading-5 text-text-secondary"
                >
                    {description}
                </Text>
            </View>
        </View>
    );
}
