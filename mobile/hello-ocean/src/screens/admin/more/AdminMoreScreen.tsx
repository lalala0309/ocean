import {
    useNavigation,
} from "@react-navigation/native";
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
    LogOut,
    Settings,
    ShieldCheck,
    SlidersHorizontal,
    Wrench
} from "lucide-react-native";
import {
    Alert,
    Image,
    Pressable,
    Text,
    View,
} from "react-native";
import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import {
    useAuth,
} from "../../../hooks/useAuth";
import AdminLayout from "../../../layouts/AdminLayout";


import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

export default function AdminMoreScreen() {
    const navigation =
        useNavigation<NavigationProp>();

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
            <AdminScreenContainer>

                {/* Thông tin Admin */}
                {/* Profile Admin */}
                <Pressable
                    onPress={() => {
                        navigation.navigate(
                            "AdminProfile",
                        );
                    }}
                    className="-mx-4 mb-7 overflow-hidden bg-white active:opacity-90"
                >
                    {/* Cover */}
                    <View className="h-[80px] bg-primary px-5 pt-3">

                    </View>

                    <View className="px-5 pb-5">
                        {/* Avatar */}
                        <View className="-mt-10 flex-row items-end">
                            {user?.avatarUrl ? (
                                <Image
                                    source={{
                                        uri: user.avatarUrl,
                                    }}
                                    className="h-20 w-20 rounded-full border-4 border-white bg-sky"
                                    resizeMode="cover"
                                />
                            ) : (
                                <View className="h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-sky">
                                    <CircleUserRound
                                        size={38}
                                        color="#2F416D"
                                    />
                                </View>
                            )}

                            <View className="mb-1 ml-auto flex-row items-center gap-1">
                                <Text className="text-xs font-medium text-primary">
                                    Xem hồ sơ
                                </Text>

                                <ChevronRight
                                    size={15}
                                    color="#2F416D"
                                />
                            </View>
                        </View>

                        <Text
                            numberOfLines={1}
                            className="mt-3 text-xl font-semibold text-text"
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
                </Pressable>

                {/* Tài khoản */}
                <AdminSection
                    title="Tài khoản và quyền"
                    description="Thông tin đăng nhập và quyền quản trị"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">


                        <MoreMenuItem
                            title="Hoạt động đăng nhập"
                            description="Lịch sử đăng nhập, IP và thiết bị truy cập"
                            icon={KeyRound}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminLoginActivity",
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
                                navigation.navigate(
                                    "AdminSystemNotifications",
                                );
                            }}
                        />

                        <MoreMenuItem
                            title="Chế độ bảo trì"
                            description="Bảo trì toàn hệ thống hoặc từng chức năng"
                            icon={Wrench}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminMaintenance",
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
                                navigation.navigate(
                                    "AdminBusinessConfig",);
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

                        <MoreMenuItem
                            title="Cấu hình AI Moderation"
                            description="Threshold, mô hình và chính sách kiểm duyệt AI"
                            icon={SlidersHorizontal}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAiModerationConfig",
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
                                navigation.navigate(
                                    "AdminAuditLog",);
                            }}
                        />

                        <MoreMenuItem
                            title="Lịch sử cấu hình"
                            description="Phiên bản, thay đổi và khôi phục cấu hình"
                            icon={SlidersHorizontal}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminConfigHistory",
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
                                navigation.navigate(
                                    "AdminHelp",);
                            }}
                        />

                        <MoreMenuItem
                            title="Giới thiệu Ocean"
                            description="Phiên bản và thông tin ứng dụng"
                            icon={Info}
                            showDivider={false}
                            onPress={() => {
                                navigation.navigate(
                                    "AdminAboutOcean",);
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
