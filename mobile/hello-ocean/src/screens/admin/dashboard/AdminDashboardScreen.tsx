import type {
    LucideIcon,
} from "lucide-react-native";
import {
    CalendarCheck2,
    ChevronRight,
    CircleDollarSign,
    CreditCard,
    FileCheck2,
    FileText,
    MessageSquareWarning,
    Server,
    Store,
    UserRoundCheck,
    Users,
    WalletCards,
    Wifi
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import AdminHeader from "../../../components/admin/AdminHeader";
import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import {
    useAuth,
} from "../../../hooks/useAuth";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";

type NavigationProp = NativeStackNavigationProp<AdminStackParamList>;
export default function AdminDashboardScreen() {
    const { user, } = useAuth();

    const navigation = useNavigation<NavigationProp>();


    return (
        <AdminLayout>
            <AdminHeader
                title="Ocean Admin"
                onPressSearch={() => {
                    console.log(
                        "Mở tìm kiếm quản trị",
                    );
                }}
            />

            <AdminScreenContainer>
                {/* Lời chào */}
                <View className="mb-6">
                    <Text className="text-sm font-medium text-text-secondary">
                        Xin chào,
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-1 text-2xl font-black text-text"
                    >
                        {user?.fullName ??
                            "Quản trị viên"}
                    </Text>
                </View>

                {/* Tổng quan */}
                <AdminSection
                    title="Tổng quan hôm nay"
                    description="Dữ liệu hoạt động cập nhật gần nhất"
                >
                    <View className="-mx-1 flex-row flex-wrap gap-y-2">
                        <OverviewItem
                            title="Người dùng"
                            value="12.542"
                            note="+21 mới"
                            icon={Users}
                        />

                        <OverviewItem
                            title="Nhà cung cấp"
                            value="253"
                            note="238 hoạt động"
                            icon={Store}
                        />

                        <OverviewItem
                            title="Booking"
                            value="146"
                            note="Hôm nay"
                            icon={CalendarCheck2}
                        />

                        <OverviewItem
                            title="Doanh thu"
                            value="86,2tr"
                            note="Hôm nay"
                            icon={CircleDollarSign}
                        />

                        <OverviewItem
                            title="Đang online"
                            value="328"
                            note="Web và Mobile"
                            icon={Wifi}
                        />

                        <OverviewItem
                            title="Service"
                            value="11/12"
                            note="Đang hoạt động"
                            icon={Server}
                        />
                    </View>
                </AdminSection>

                {/* Truy cập nhanh */}
                <AdminSection
                    title="Truy cập nhanh"
                    description="Các chức năng thường sử dụng"
                >
                    <View className="rounded-2xl border border-border bg-white px-2 py-4">
                        <View className="flex-row flex-wrap gap-y-4">
                            <QuickAction
                                title="Người dùng"
                                icon={Users}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminUsers",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Nhà cung cấp"
                                icon={Store}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminProviders",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Đăng ký kinh doanh"
                                icon={FileCheck2}
                                badge={3}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminBusinessRegistrations",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Booking"
                                icon={CalendarCheck2}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminBookings",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Thanh toán"
                                icon={CreditCard}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminPayments",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Hoàn tiền"
                                icon={WalletCards}
                                badge={5}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminRefunds",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Khiếu nại"
                                icon={MessageSquareWarning}
                                badge={2}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminComplaints",
                                    );
                                }}
                            />

                            <QuickAction
                                title="Báo cáo"
                                icon={FileText}
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminBusinessReports",
                                    );
                                }}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Trạng thái hệ thống */}
                <AdminSection
                    title="Trạng thái hệ thống"
                    description="Tình trạng vận hành hiện tại"
                    actionLabel="Chi tiết"
                    onPressAction={() => {
                        console.log(
                            "Mở trang giám sát",
                        );
                    }}
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-center gap-3">
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                                <Server
                                    size={21}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-base font-bold text-text">
                                    Hệ thống ổn định
                                </Text>

                                <Text className="mt-1 text-sm text-text-secondary">
                                    11/12 service đang hoạt động
                                </Text>
                            </View>

                            <View className="h-2.5 w-2.5 rounded-full bg-success" />
                        </View>

                        <View className="mt-4 flex-row border-t border-border pt-4">
                            <SystemValue
                                label="UP"
                                value="11"
                                valueClassName="text-success"
                            />

                            <SystemValue
                                label="DEGRADED"
                                value="1"
                                valueClassName="text-primary"
                            />

                            <SystemValue
                                label="DOWN"
                                value="0"
                                valueClassName="text-danger"
                            />

                            <SystemValue
                                label="p95"
                                value="420ms"
                                valueClassName="text-text"
                                showDivider={false}
                            />
                        </View>
                    </View>
                </AdminSection>

                {/* Hoạt động gần đây */}
                <AdminSection
                    title="Hoạt động gần đây"
                    description="Các thay đổi mới nhất trong Ocean"
                    actionLabel="Xem lịch sử"
                    onPressAction={() => {
                        console.log(
                            "Mở lịch sử hoạt động",
                        );
                    }}
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <ActivityRow
                            icon={UserRoundCheck}
                            title="Hồ sơ nhà cung cấp được duyệt"
                            description="Provider #203"
                            time="10:42"
                        />

                        <ActivityRow
                            icon={CalendarCheck2}
                            title="Booking chuyển sang tranh chấp"
                            description="Booking #OCEAN-4821"
                            time="10:30"
                        />

                        <ActivityRow
                            icon={WalletCards}
                            title="Yêu cầu hoàn tiền hoàn tất"
                            description="Refund #RF102"
                            time="10:15"
                        />

                        <ActivityRow
                            icon={Server}
                            title="Payment Service chuyển DEGRADED"
                            description="Hệ thống giám sát"
                            time="09:58"
                            showDivider={false}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   Tổng quan: 3 ô mỗi hàng
========================= */

type OverviewItemProps = {
    title: string;
    value: string;
    note: string;
    icon: LucideIcon;
};

function OverviewItem({
    title,
    value,
    note,
    icon: Icon,
}: OverviewItemProps) {
    return (
        <View className="w-1/3 px-1">
            <View className="min-h-[116px] rounded-xl border border-border bg-white p-3">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                    <Icon
                        size={17}
                        color="#2F416D"
                    />
                </View>

                <Text
                    numberOfLines={1}
                    className="mt-2 text-[11px] font-medium text-text-secondary"
                >
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="mt-1 text-lg font-black text-text"
                >
                    {value}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-[10px] text-text-secondary"
                >
                    {note}
                </Text>
            </View>
        </View>
    );
}

/* =========================
   Truy cập nhanh: 4 ô/hàng
========================= */

type QuickActionProps = {
    title: string;
    icon: LucideIcon;
    badge?: number;
    onPress?: () => void;
};

function QuickAction({
    title,
    icon: Icon,
    badge,
    onPress,
}: QuickActionProps) {
    return (
        <Pressable
            onPress={onPress}
            className="w-1/4 items-center px-1 active:opacity-60"
        >
            <View className="relative h-11 w-11 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={20}
                    color="#2F416D"
                />

                {!!badge && badge > 0 && (
                    <View className="absolute -right-1.5 -top-1.5 min-w-[17px] items-center rounded-full bg-danger px-1">
                        <Text className="text-[9px] font-bold text-white">
                            {badge > 99
                                ? "99+"
                                : badge}
                        </Text>
                    </View>
                )}
            </View>

            <Text
                numberOfLines={2}
                className="mt-2 min-h-[32px] text-center text-[11px] font-semibold leading-4 text-text"
            >
                {title}
            </Text>
        </Pressable>
    );
}

/* =========================
   Hàng danh sách
========================= */

type ListRowProps = {
    icon: LucideIcon;
    title: string;
    description: string;
    value: string;
    showDivider?: boolean;
};

function ListRow({
    icon: Icon,
    title,
    description,
    value,
    showDivider = true,
}: ListRowProps) {
    return (
        <Pressable
            className={`flex-row items-center gap-3 px-4 py-3 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text className="text-sm font-bold text-text">
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-xs text-text-secondary"
                >
                    {description}
                </Text>
            </View>

            <Text className="text-base font-black text-primary">
                {value}
            </Text>

            <ChevronRight
                size={17}
                color="#64748B"
            />
        </Pressable>
    );
}

/* =========================
   Trạng thái hệ thống
========================= */

type SystemValueProps = {
    label: string;
    value: string;
    valueClassName: string;
    showDivider?: boolean;
};

function SystemValue({
    label,
    value,
    valueClassName,
    showDivider = true,
}: SystemValueProps) {
    return (
        <View
            className={`flex-1 items-center ${showDivider
                ? "border-r border-border"
                : ""
                }`}
        >
            <Text className="text-[10px] font-semibold text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`mt-1 text-base font-black ${valueClassName}`}
            >
                {value}
            </Text>
        </View>
    );
}

/* =========================
   Hoạt động gần đây
========================= */

type ActivityRowProps = {
    icon: LucideIcon;
    title: string;
    description: string;
    time: string;
    showDivider?: boolean;
};

function ActivityRow({
    icon: Icon,
    title,
    description,
    time,
    showDivider = true,
}: ActivityRowProps) {
    return (
        <Pressable
            className={`flex-row items-center gap-3 px-4 py-3 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={17}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <Text
                    numberOfLines={1}
                    className="text-sm font-bold text-text"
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

            <Text className="text-xs text-text-secondary">
                {time}
            </Text>
        </Pressable>
    );
}
