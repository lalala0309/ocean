import type {
    LucideIcon,
} from "lucide-react-native";
import {
    CalendarCheck2,
    ChevronRight,
    ClipboardList,
    CreditCard,
    FileCheck2,
    FileSpreadsheet,
    FileText,
    MessageCircleMore,
    MessageSquareWarning,
    ReceiptText,
    RefreshCcw,
    Search,
    ShieldCheck,
    Star,
    Store,
    Tags,
    Users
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

import AdminHeader from "../../../components/admin/AdminHeader";
import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminLayout from "../../../layouts/AdminLayout";

type AdminNavigationProp =
    NativeStackNavigationProp<AdminStackParamList>;

export default function AdminWorkScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();
    return (
        <AdminLayout>
            <AdminHeader
                title="Ocean Admin"
                onPressSearch={() => {
                    console.log(
                        "Mở tìm kiếm nghiệp vụ",
                    );
                }}
            />

            <AdminScreenContainer>
                {/* Tiêu đề trang */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Nghiệp vụ
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Quản lý tài khoản, giao dịch,
                        nội dung và hoạt động kinh doanh
                        trên Ocean.
                    </Text>
                </View>

                {/* Tìm kiếm toàn cục */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Tìm kiếm nghiệp vụ",
                        );
                    }}
                    className="mb-6 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Search
                        size={20}
                        color="#64748B"
                    />

                    <Text className="flex-1 text-sm text-text-secondary">
                        Tìm người dùng, Booking,
                        giao dịch...
                    </Text>
                </Pressable>

                {/* Tài khoản và đối tác */}
                <AdminSection
                    title="Tài khoản và đối tác"
                    description="Quản lý người dùng, hồ sơ và nhà cung cấp"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <WorkMenuItem
                            title="Người dùng"
                            description="Tài khoản, trạng thái, vai trò và phiên đăng nhập"
                            icon={Users}
                            value="12.542"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminUsers",
                                );
                            }}
                        />
                        <WorkMenuItem
                            title="Hồ sơ đăng ký"
                            description="Xét duyệt hồ sơ cá nhân, tổ chức và giấy tờ xác minh"
                            icon={FileCheck2}
                            badge={11}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBusinessRegistrations",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Nhà cung cấp"
                            description="Cửa hàng, nhân viên, hoạt động và vi phạm"
                            icon={Store}
                            value="253"
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviders",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Giao dịch và vận hành */}
                <AdminSection
                    title="Giao dịch và vận hành"
                    description="Theo dõi Booking, thanh toán và đối soát"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <WorkMenuItem
                            title="Booking"
                            description="Theo dõi đơn, dòng thời gian và tranh chấp"
                            icon={CalendarCheck2}
                            badge={4}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBookings",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Thanh toán"
                            description="Giao dịch, payment code và trạng thái thanh toán"
                            icon={CreditCard}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPayments",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Webhook thanh toán"
                            description="Sự kiện chưa khớp, trùng hoặc xử lý thất bại"
                            icon={RefreshCcw}
                            badge={3}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminPaymentWebhooks",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Hoàn tiền"
                            description="Yêu cầu chờ xử lý, đang xử lý và thất bại"
                            icon={ReceiptText}
                            badge={5}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminRefunds",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Đối soát"
                            description="Phí nền tảng, khoản tạm giữ và kỳ khóa sổ"
                            icon={FileSpreadsheet}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminReconciliation",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Dịch vụ và nội dung */}
                <AdminSection
                    title="Dịch vụ và nội dung"
                    description="Quản lý danh mục, dịch vụ và kiểm duyệt"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <WorkMenuItem
                            title="Danh mục dịch vụ"
                            description="Loại hình dịch vụ và nhà cung cấp liên kết"
                            icon={Tags}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminServiceCategories",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Gói dịch vụ"
                            description="Duyệt, ẩn hoặc yêu cầu chỉnh sửa nội dung"
                            icon={ClipboardList}
                            badge={6}
                            onPress={() => {
                                console.log(
                                    "Mở gói dịch vụ",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Kiểm duyệt nội dung"
                            description="Nội dung bị gắn cờ, từ khóa cấm và vi phạm"
                            icon={ShieldCheck}
                            badge={7}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminModeration",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Hỗ trợ và phản hồi */}
                <AdminSection
                    title="Hỗ trợ và phản hồi"
                    description="Chat, đánh giá, báo cáo và khiếu nại"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <WorkMenuItem
                            title="Quản lý phòng chat"
                            description="Phòng chat, nội dung bị báo cáo và hạn chế trò chuyện"
                            icon={MessageCircleMore}
                            badge={7}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminChatRoomManagement",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Đánh giá"
                            description="Đánh giá vi phạm, spam và nội dung bị báo cáo"
                            icon={Star}
                            badge={2}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminReviews",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Khiếu nại và tranh chấp"
                            description="Hồ sơ xử lý, bằng chứng và kết luận"
                            icon={MessageSquareWarning}
                            badge={3}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminComplaints",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Báo cáo */}
                <AdminSection
                    title="Báo cáo và dữ liệu"
                    description="Phân tích nghiệp vụ và xuất dữ liệu"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <WorkMenuItem
                            title="Báo cáo nghiệp vụ"
                            description="Người dùng, Booking, doanh thu và hiệu suất"
                            icon={FileText}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBusinessReports",
                                );
                            }}
                        />

                        <WorkMenuItem
                            title="Xuất dữ liệu"
                            description="Xuất Excel, CSV hoặc PDF theo bộ lọc"
                            icon={FileSpreadsheet}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminDataExport",
                                );
                            }}
                        />
                    </View>
                </AdminSection>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

type WorkMenuItemProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    badge?: number;
    value?: string;
    showDivider?: boolean;
    onPress?: () => void;
};

function WorkMenuItem({
    title,
    description,
    icon: Icon,
    badge,
    value,
    showDivider = true,
    onPress,
}: WorkMenuItemProps) {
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
