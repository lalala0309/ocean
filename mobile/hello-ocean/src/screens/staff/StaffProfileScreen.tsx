import {
    BadgeCheck,
    BriefcaseBusiness,
    CalendarDays,
    ChevronRight,
    KeyRound,
    Mail,
    MapPin,
    Pencil,
    Phone,
    ShieldCheck,
    Star,
    Store,
    UserRound,
    X,
} from "lucide-react-native";

import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    useCallback,
    useState,
} from "react";

import {
    useFocusEffect,
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    StaffStackParamList,
} from "../../navigation/types";

import {
    getMyEmployeeProfile,
} from "../../api/ProviderApi";

import {
    getStaffRatingSummary,
} from "../../api/ReviewApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import StaffHeader from "../../components/staff/StaffHeader";
import ChangePasswordSection from "../../components/profile/ChangePasswordSection";

export default function StaffProfileScreen() {
    const navigation =
        useNavigation<
            NativeStackNavigationProp<StaffStackParamList>
        >();

    const {
        user,
    } = useAuth();

    const [
        showPasswordModal,
        setShowPasswordModal,
    ] = useState(false);

    const [
        staff,
        setStaff,
    ] = useState<any>(null);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState<string | null>(null);

    const loadStaffProfile =
        useCallback(async () => {
            try {
                setLoading(true);
                setError(null);

                if (!user?.authId) {
                    setStaff(null);

                    setError(
                        "Không tìm thấy tài khoản nhân viên.",
                    );

                    return;
                }

                const data =
                    await getMyEmployeeProfile(
                        Number(user.authId),
                    );

                console.log(
                    "STAFF PROFILE DATA:",
                    data,
                );

                let rating = {
                    ratingAvg: Number(data?.ratingAvg ?? 0),
                    ratingCount: Number(data?.ratingCount ?? 0),
                };

                try {
                    const summary =
                        await getStaffRatingSummary(user.authId);

                    if (summary.ratingCount > 0) {
                        rating = summary;
                    }
                } catch (reviewErr) {
                    console.warn(
                        "LOAD STAFF RATING ERROR:",
                        reviewErr,
                    );
                }

                setStaff({
                    ...data,
                    ...rating,
                });
            } catch (err: any) {
                console.error(
                    "LOAD STAFF PROFILE ERROR:",
                    err,
                );

                setStaff(null);

                setError(
                    err?.response?.data
                        ?.message ??
                        err?.message ??
                        "Không thể tải hồ sơ nhân viên.",
                );
            } finally {
                setLoading(false);
            }
        }, [user?.authId]);

    useFocusEffect(
        useCallback(() => {
            void loadStaffProfile();
        }, [loadStaffProfile]),
    );

    if (loading) {
        return (
            <SafeAreaView
                edges={["top"]}
                className="flex-1"
                style={{ backgroundColor: "#F5EFEB" }}
            >
                <StaffHeader />

                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[11px] text-[#587C8D]">
                        Đang tải hồ sơ nhân viên...
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    if (!staff) {
        return (
            <SafeAreaView
                edges={["top"]}
                className="flex-1"
                style={{ backgroundColor: "#F5EFEB" }}
            >
                <StaffHeader />

                <View className="flex-1 items-center justify-center px-6">
                    <Text className="text-center text-[12px] font-semibold text-red-500">
                        {error ??
                            "Không thể tải hồ sơ nhân viên."}
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1"
                style={{ backgroundColor: "#F5EFEB" }}
        >
            <StaffHeader />

            <ScrollView
                style={{ backgroundColor: "#F5EFEB" }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 36,
                }}
            >
                {/* =========================
                    PROFILE HERO
                ========================= */}
                <View className="px-4 pt-4">
                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        {/* COVER */}
                        <View className="relative">
                            <Image
                                source={{
                                    uri: resolveImageUrl(
                                        staff.coverUrl,
                                    ),
                                }}
                                className="h-[155px] w-full bg-slate-200"
                                resizeMode="cover"
                            />


                            {/* SHOP BADGE */}
                            <View className="absolute right-3 top-3 flex-row items-center rounded-full bg-[#2F416D]/90 px-2.5 py-1.5">
                                <Store
                                    size={11}
                                    color="#FFFFFF"
                                />

                                <Text
                                    numberOfLines={1}
                                    className="ml-1.5 max-w-[150px] text-[10px] font-medium text-white"
                                >
                                    {staff.shopName}
                                </Text>
                            </View>
                        </View>

                        <View className="px-4 pb-4">
                            {/* AVATAR + BASIC INFO */}
                            <View className="-mt-10 flex-row items-end">
                                <View className="rounded-[20px] bg-white p-1">
                                    <Image
                                        source={{
                                            uri: resolveImageUrl(
                                                staff.avatarUrl,
                                            ),
                                        }}
                                        className="h-[80px] w-[80px] rounded-[16px] bg-slate-100"
                                        resizeMode="cover"
                                    />
                                </View>

                                <View className="ml-3 flex-1 pb-1">
                                    <Text
                                        numberOfLines={2}
                                        className="text-[19px] font-bold text-[#1E293B]"
                                    >
                                        {staff.fullName}
                                    </Text>

                                    <Text className="mt-1 text-[12px] text-[#587C8D]">
                                        Nhân viên dịch vụ
                                    </Text>
                                </View>
                            </View>

                            {/* STATUS */}
                            <View className="mt-3 flex-row flex-wrap gap-2">
                                <View className="flex-row items-center rounded-full bg-emerald-50 px-2.5 py-1.5">
                                    <View className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                                    <Text className="ml-1.5 text-[11px] font-semibold text-emerald-700">
                                        Đang hoạt động
                                    </Text>
                                </View>

                                <View className="flex-row items-center rounded-full bg-[#EEF2F7] px-2.5 py-1.5">
                                    <BadgeCheck
                                        size={12}
                                        color="#2F416D"
                                    />

                                    <Text className="ml-1.5 text-[11px] font-semibold text-[#2F416D]">
                                        {staff.employeeCode}
                                    </Text>
                                </View>

                                <View className="flex-row items-center rounded-full bg-[#F7EFE8] px-2.5 py-1.5">
                                    <MapPin
                                        size={11}
                                        color="#8B6847"
                                    />

                                    <Text
                                        numberOfLines={1}
                                        className="ml-1.5 max-w-[145px] text-[10px] font-medium text-[#7A5A3D]"
                                    >
                                        {staff.shopName}
                                    </Text>
                                </View>
                            </View>

                            {/* ACTIONS */}
                            <View className="mt-3 flex-row gap-2.5">
                                <Pressable
                                    onPress={() =>
                                        navigation.navigate(
                                            "StaffProfileForm",
                                        )
                                    }
                                    className="
                                        flex-1
                                        flex-row
                                        items-center
                                        justify-center
                                        rounded-xl
                                        bg-[#2F416D]
                                        py-3
                                        active:opacity-85
                                    "
                                >
                                    <Pencil
                                        size={14}
                                        color="#FFFFFF"
                                    />

                                    <Text className="ml-2 text-[11px] font-semibold text-white">
                                        Chỉnh sửa hồ sơ
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() =>
                                        setShowPasswordModal(true)
                                    }
                                    accessibilityLabel="Đổi mật khẩu"
                                    className="
                                        h-[42px]
                                        w-[46px]
                                        items-center
                                        justify-center
                                        rounded-xl
                                        border
                                        border-[#D9E6F2]
                                        bg-[#F8FAFC]
                                        active:bg-slate-100
                                    "
                                >
                                    <KeyRound
                                        size={17}
                                        color="#2F416D"
                                    />
                                </Pressable>
                            </View>
                        </View>
                    </View>
                </View>

                {/* =========================
                    QUICK STATS
                ========================= */}
                <View className="px-4 pt-3">
                    <View className="flex-row gap-2.5">
                        <StatCard
                            iconBackground="#FFF5E6"
                            icon={
                                <Star
                                    size={15}
                                    color="#D97706"
                                />
                            }
                            value={
                                Number(staff.ratingCount || 0) > 0
                                    ? Number(staff.ratingAvg || 0).toFixed(1)
                                    : "—"
                            }
                            label={
                                Number(staff.ratingCount || 0) > 0
                                    ? `${staff.ratingCount} lượt đánh giá`
                                    : "Chưa có đánh giá"
                            }
                        />

                        <StatCard
                            icon={
                                <BriefcaseBusiness
                                    size={15}
                                    color="#2F416D"
                                />
                            }
                            value={staff.bookingCount}
                            label="Đơn hoàn thành"
                        />

                        <StatCard
                            iconBackground="#EAF7F1"
                            icon={
                                <ShieldCheck
                                    size={15}
                                    color="#059669"
                                />
                            }
                            value="Active"
                            label="Tài khoản"
                        />
                    </View>
                </View>

                {/* =========================
                    PERSONAL INFO
                ========================= */}
                <ProfileSection
                    title="Thông tin cá nhân"
                    subtitle="Thông tin liên hệ và hồ sơ cơ bản"
                >
                    <ProfileRow
                        icon={
                            <Mail
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Email"
                        value={staff.email}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <Phone
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Số điện thoại"
                        value={staff.phone}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <CalendarDays
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Ngày sinh"
                        value={staff.dateOfBirth}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <UserRound
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Giới tính"
                        value={staff.gender}
                    />
                </ProfileSection>

                {/* =========================
                    WORK INFO
                ========================= */}
                <ProfileSection
                    title="Thông tin làm việc"
                    subtitle="Thông tin nhân sự tại nhà cung cấp"
                >
                    <ProfileRow
                        icon={
                            <BriefcaseBusiness
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Mã nhân viên"
                        value={staff.employeeCode}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <Store
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Cửa hàng"
                        value={staff.shopName}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <CalendarDays
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Ngày vào làm"
                        value={staff.joinedAt}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <ShieldCheck
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Trạng thái"
                        value={staff.status}
                    />

                    <Divider />

                    <ProfileRow
                        icon={
                            <CalendarDays
                                size={16}
                                color="#587C8D"
                            />
                        }
                        label="Cập nhật gần nhất"
                        value={staff.updatedAt}
                    />
                </ProfileSection>
            </ScrollView>

            <Modal
                visible={showPasswordModal}
                transparent
                animationType="slide"
                statusBarTranslucent
                onRequestClose={() =>
                    setShowPasswordModal(false)
                }
            >
                <KeyboardAvoidingView
                    behavior={
                        Platform.OS === "ios"
                            ? "padding"
                            : undefined
                    }
                    style={{
                        flex: 1,
                        justifyContent: "flex-end",
                        backgroundColor: "rgba(0,0,0,0.4)",
                    }}
                >
                    <View
                        className="max-h-[85%] rounded-t-[26px] bg-white"
                        style={{
                            backgroundColor: "#FFFFFF",
                        }}
                    >
                        <View className="flex-row items-center border-b border-[#EDF1F4] px-5 pb-4 pt-4">
                            <Text className="flex-1 text-[16px] font-bold text-[#2F416D]">
                                Đổi mật khẩu
                            </Text>

                            <Pressable
                                onPress={() =>
                                    setShowPasswordModal(false)
                                }
                                className="h-9 w-9 items-center justify-center rounded-xl"
                                style={{
                                    backgroundColor: "#F5F7FA",
                                }}
                            >
                                <X
                                    size={18}
                                    color="#587C8D"
                                />
                            </Pressable>
                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{
                                padding: 20,
                                paddingBottom: 36,
                            }}
                        >
                            <ChangePasswordSection />
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </SafeAreaView>
    );
}

// Ô thống kê nhỏ, đồng bộ với trang tổng quan.
function StatCard({
    icon,
    value,
    label,
    iconBackground = "#EDF3F8",
}: {
    icon: React.ReactNode;
    value: string | number;
    label: string;
    iconBackground?: string;
}) {
    return (
        <View className="min-h-[70px] flex-1 rounded-xl border border-[#D9E6F2] bg-white px-2 py-2.5">
            <View className="flex-row items-center justify-center gap-1.5">
                <View
                    className="h-7 w-7 items-center justify-center rounded-lg"
                    style={{ backgroundColor: iconBackground }}
                >
                    {icon}
                </View>

                <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    className="shrink text-[17px] font-bold text-[#2F416D]"
                >
                    {value}
                </Text>
            </View>

            <Text className="mt-1.5 text-center text-[10px] leading-4 text-[#64748B]">
                {label}
            </Text>
        </View>
    );
}

function ProfileSection({
    title,
    subtitle,
    children,
}: {
    title: string;
    subtitle?: string;
    children: React.ReactNode;
}) {
    return (
        <View className="px-4 pt-4">
            <View className="mb-2.5">
                <Text className="text-[15px] font-bold text-[#2F416D]">
                    {title}
                </Text>

                {subtitle && (
                    <Text className="mt-0.5 text-[11px] text-[#64748B]">
                        {subtitle}
                    </Text>
                )}
            </View>

            <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white px-4">
                {children}
            </View>
        </View>
    );
}

function ProfileRow({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <View className="flex-row items-center py-2.5">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3F8]">
                {icon}
            </View>

            <View className="ml-3 flex-1">
                <Text className="text-[11px] text-[#64748B]">
                    {label}
                </Text>

                <Text
                    numberOfLines={2}
                    className="mt-0.5 text-[12px] font-semibold text-[#1E293B]"
                >
                    {value ||
                        "Chưa cập nhật"}
                </Text>
            </View>
        </View>
    );
}

function Divider() {
    return (
        <View className="h-px bg-[#EDF1F4]" />
    );
}

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.7:8080"
    ).replace(/\/$/, "");

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
        path.startsWith("http://") ||
        path.startsWith("https://") ||
        path.startsWith("file://") ||
        path.startsWith("content://")
    ) {
        return path;
    }

    return `${API_ORIGIN}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
}