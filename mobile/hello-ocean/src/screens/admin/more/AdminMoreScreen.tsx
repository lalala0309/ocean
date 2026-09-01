import type {
    LucideIcon,
} from "lucide-react-native";
import {
    Bell,
    ChevronRight,
    CircleHelp,
    CircleUserRound,
    FileClock,
    Flag,
    Info,
    KeyRound,
    ListChecks,
    LogOut,
    Settings,
    ShieldCheck,
    SlidersHorizontal,
    UserCog,
    Wrench,
} from "lucide-react-native";
import {
    Alert,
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
import AdminLayout from "../../../layouts/AdminLayout";

export default function AdminMoreScreen() {
    const {
        user,
        logout,
    } = useAuth();

    const handleLogout = () => {
        Alert.alert(
            "Đăng xuất",
            "Bạn có chắc muốn kết thúc phiên đăng nhập hiện tại?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Đăng xuất",
                    style: "destructive",
                    onPress: () => {
                        void logout();
                    },
                },
            ],
        );
    };

    return (
        <AdminLayout>
            <AdminHeader
                title="Ocean Admin"
                onPressSearch={() => {
                    console.log(
                        "Mở tìm kiếm chức năng",
                    );
                }}
            />

            <AdminScreenContainer>
                {/* Tiêu đề */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Thêm
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Quản lý tài khoản, cấu hình
                        và các chức năng nâng cao.
                    </Text>
                </View>

                {/* Thông tin Admin */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Mở hồ sơ quản trị viên",
                        );
                    }}
                    className="mb-6 flex-row items-center gap-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
                >
                    <View className="h-14 w-14 items-center justify-center rounded-xl bg-sky">
                        <CircleUserRound
                            size={27}
                            color="#2F416D"
                        />
                    </View>

                    <View className="flex-1">
                        <Text
                            numberOfLines={1}
                            className="text-base font-black text-text"
                        >
                            {user?.fullName ??
                                "Quản trị viên"}
                        </Text>

                        <Text
                            numberOfLines={1}
                            className="mt-1 text-sm text-text-secondary"
                        >
                            {user?.email ??
                                "Tài khoản Ocean Admin"}
                        </Text>
                    </View>

                    <ChevronRight
                        size={19}
                        color="#64748B"
                    />
                </Pressable>

                {/* Tài khoản */}
                <AdminSection
                    title="Tài khoản và quyền"
                    description="Thông tin đăng nhập và quyền quản trị"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MoreMenuItem
                            title="Hồ sơ quản trị viên"
                            description="Thông tin cá nhân và tài khoản"
                            icon={UserCog}
                            onPress={() => {
                                console.log(
                                    "Mở hồ sơ Admin",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Phiên đăng nhập"
                            description="Thiết bị, IP và các phiên đang hoạt động"
                            icon={KeyRound}
                            onPress={() => {
                                console.log(
                                    "Mở phiên đăng nhập",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Phân quyền Admin"
                            description="Nhóm quyền và phạm vi quản trị"
                            icon={ShieldCheck}
                            showDivider={false}
                            onPress={() => {
                                console.log(
                                    "Mở phân quyền Admin",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Điều hành */}
                <AdminSection
                    title="Điều hành hệ thống"
                    description="Thông báo và chức năng vận hành"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MoreMenuItem
                            title="Thông báo hệ thống"
                            description="Gửi thông báo đến người dùng Ocean"
                            icon={Bell}
                            onPress={() => {
                                console.log(
                                    "Mở thông báo hệ thống",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Chế độ bảo trì"
                            description="Bảo trì toàn hệ thống hoặc từng chức năng"
                            icon={Wrench}
                            onPress={() => {
                                console.log(
                                    "Mở chế độ bảo trì",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Feature Flags"
                            description="Bật hoặc tắt tính năng theo nền tảng"
                            icon={Flag}
                            onPress={() => {
                                console.log(
                                    "Mở Feature Flags",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Tác vụ nền"
                            description="Lịch chạy, trạng thái và retry tác vụ"
                            icon={ListChecks}
                            showDivider={false}
                            onPress={() => {
                                console.log(
                                    "Mở tác vụ nền",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Cấu hình */}
                <AdminSection
                    title="Cấu hình"
                    description="Thiết lập nghiệp vụ và bảo mật"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MoreMenuItem
                            title="Cấu hình nghiệp vụ"
                            description="Booking, thanh toán, hoàn tiền và phí"
                            icon={SlidersHorizontal}
                            onPress={() => {
                                console.log(
                                    "Mở cấu hình nghiệp vụ",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Chat và tệp tải lên"
                            description="Giới hạn tin nhắn, tệp và nội dung"
                            icon={Settings}
                            onPress={() => {
                                console.log(
                                    "Mở cấu hình chat",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Cấu hình bảo mật"
                            description="JWT, rate limit, CORS và mật khẩu"
                            icon={ShieldCheck}
                            showDivider={false}
                            onPress={() => {
                                console.log(
                                    "Mở cấu hình bảo mật",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Kiểm soát */}
                <AdminSection
                    title="Lịch sử và kiểm soát"
                    description="Theo dõi các thay đổi quản trị"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MoreMenuItem
                            title="Audit Log"
                            description="Lịch sử thao tác của quản trị viên"
                            icon={FileClock}
                            onPress={() => {
                                console.log(
                                    "Mở Audit Log",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Lịch sử cấu hình"
                            description="Phiên bản, thay đổi và khôi phục cấu hình"
                            icon={SlidersHorizontal}
                            showDivider={false}
                            onPress={() => {
                                console.log(
                                    "Mở lịch sử cấu hình",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Trợ giúp */}
                <AdminSection title="Trợ giúp">
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <MoreMenuItem
                            title="Hướng dẫn sử dụng"
                            description="Hướng dẫn các chức năng Ocean Admin"
                            icon={CircleHelp}
                            onPress={() => {
                                console.log(
                                    "Mở hướng dẫn",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Giới thiệu Ocean"
                            description="Phiên bản và thông tin ứng dụng"
                            icon={Info}
                            showDivider={false}
                            onPress={() => {
                                console.log(
                                    "Mở giới thiệu",
                                );
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Đăng xuất */}
                <Pressable
                    onPress={handleLogout}
                    className="mb-3 flex-row items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-4 active:bg-danger/10"
                >
                    <LogOut
                        size={20}
                        color="#DC2626"
                    />

                    <Text className="text-sm font-black text-danger">
                        Đăng xuất
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

type MoreMenuItemProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    badge?: number;
    showDivider?: boolean;
    onPress?: () => void;
};

function MoreMenuItem({
    title,
    description,
    icon: Icon,
    badge,
    showDivider = true,
    onPress,
}: MoreMenuItemProps) {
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

            {!!badge && badge > 0 && (
                <View className="min-w-7 items-center rounded-lg bg-danger px-2 py-1">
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
