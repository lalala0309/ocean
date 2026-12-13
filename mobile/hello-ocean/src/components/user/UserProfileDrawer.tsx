import {
    useEffect,
    useState,
    useRef,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    Camera,
    CalendarCheck,
    ChevronRight,
    ClipboardList,
    Headset,
    Heart,
    LogOut,
    Settings,
    Star,
    UserRound,
    Wallet,
    ChartNoAxesColumn,
    ArrowLeft,
} from "lucide-react-native";

import {
    SafeAreaView,
    SafeAreaProvider,
} from "react-native-safe-area-context";

import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { UserStackParamList } from "../../navigation/types";
import { useUserNotificationContext } from "../../contexts/UserNotificationContext";
import NotificationBellButton from "../user/header/NotificationBellButton";
import {
    useCustomerProfile,
    resolveProfileImageUrl,
    type ActivityStats,
} from "../../hooks/useCustomerProfile";

// =====================================================
// COLORS
// =====================================================

const NAVY = "#2F416D";
const TEAL = "#587C8D";
const SKY = "#CBD9E6";
const BEIGE = "#F5EFEB";

// =====================================================
// TYPES
// =====================================================

type Props = {
    visible: boolean;
    onClose: () => void;
    onOpenProfile: () => void;
    onFavorite: () => void;
    // Legacy optional props for compatibility with the existing tab navigator.
    // Not rendered or invoked by this drawer.
    onStatus?: () => void;
    onStatistics?: () => void;
    onViolation?: () => void;
    onRefund: () => void;

    onComplaint?: () => void;
    onSupport?: () => void;
    onSettings?: () => void;
};

function formatMoney(
    value: number | null,
) {
    if (value === null) {
        return "—";
    }

    return `${value.toLocaleString("vi-VN")}đ`;
}

// =====================================================
// MAIN PROFILE DRAWER
// =====================================================

export default function UserProfileDrawer({
    visible,
    onClose,
    onOpenProfile,
    onFavorite,
    onRefund,
    onComplaint,
    onSupport,
    onSettings,
}: Props) {

    const p = useCustomerProfile(visible, true);
    const {
        profile,
        stats,
        loading,
        statsLoading,
        refreshing,
        error: profileError,
        statsError,
        uploadingAvatar,
        uploadingCover,
        busy: uploadBusy,
        load: loadData,
        logout,
        accessToken,
        user,
    } = p;

    const navigation =
        useNavigation<NativeStackNavigationProp<UserStackParamList>>();
    const { open: openNotifications } = useUserNotificationContext();
    const pendingNotification = useRef<(() => void) | null>(null);
    const notificationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [coverFailed, setCoverFailed] = useState(false);

    useEffect(() => setAvatarFailed(false), [profile.avatarUrl, p.sessionKey]);
    useEffect(() => setCoverFailed(false), [profile.coverUrl, p.sessionKey]);

    // =================================================
    // NAVIGATION
    // =================================================

    const openPage = (
        action?: () => void,
    ) => {
        if (!action) {
            Alert.alert(
                "Thông báo",
                "Mục này đang được hoàn thiện.",
            );

            return;
        }

        if (uploadBusy) {
            return;
        }

        onClose();
        action();
    };

    const finishNotificationOpen = () => {
        if (notificationTimer.current !== null) {
            clearTimeout(notificationTimer.current);
            notificationTimer.current = null;
        }

        const action = pendingNotification.current;
        pendingNotification.current = null;
        action?.();
    };

    const handleOpenNotifications = () => {
        if (uploadBusy || pendingNotification.current) {
            return;
        }

        const token = accessToken;

        if (!token) {
            return;
        }

        pendingNotification.current = () => {
            if (tokenRef.current === token) {
                openNotifications(navigation);
            }
        };

        // Close the existing native modal before presenting the shared one.
        // iOS uses onDismiss; the timer also covers a parent unmount.
        notificationTimer.current = setTimeout(
            finishNotificationOpen,
            Platform.OS === "ios" ? 650 : 350,
        );

        onClose();
    };

    // =================================================
    // UPLOAD AVATAR / COVER
    // =================================================

    const handleUploadImage = p.pick;

    // =================================================
    // LOGOUT
    // =================================================

    const handleLogout = () => {
        Alert.alert(
            "Đăng xuất",
            "Bạn có muốn đăng xuất khỏi Ocean không?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Đăng xuất",
                    style: "destructive",

                    onPress: async () => {
                        onClose();
                        await logout();
                    },
                },
            ],
        );
    };

    const avatarUrl = resolveProfileImageUrl(profile.avatarUrl || user?.avatarUrl);
    const coverUrl = resolveProfileImageUrl(profile.coverUrl);
    const fullName = profile.fullName || user?.fullName || "Người dùng Ocean";

    // =================================================
    // RENDER
    // =================================================

    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            statusBarTranslucent={false}
            onRequestClose={() => { if (!uploadBusy) onClose(); }}
            onDismiss={finishNotificationOpen}
        >
            <SafeAreaProvider style={{ flex: 1 }}>
                <SafeAreaView
                    edges={["top", "bottom", "left", "right"]}
                    style={{
                        flex: 1,
                        backgroundColor: "#F2F4F7",
                    }}
                >
                    {/* HEADER */}

                    <View className="h-14 shrink-0 flex-row items-center gap-2 border-b border-slate-200 bg-white px-3">

                        <Pressable
                            onPress={onClose}
                            disabled={uploadBusy}
                            hitSlop={10}
                            accessibilityLabel="Quay lại"
                        >
                            <ArrowLeft
                                size={21}
                                color="#2F416D"
                            />
                        </Pressable>

                        <Text className="flex-1 text-[18px] font-semibold text-[#2F416D]">
                            Tôi
                        </Text>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Dịch vụ yêu thích"
                            onPress={() => openPage(onFavorite)}
                            hitSlop={6}
                            className="h-10 w-10 items-center justify-center active:opacity-60"
                        >
                            <Heart
                                size={24}
                                color={NAVY}
                                strokeWidth={2}
                            />
                        </Pressable>

                        <NotificationBellButton
                            onPress={handleOpenNotifications}
                        />

                    </View>

                    {/* CONTENT */}

                    <ScrollView
                        style={{ flex: 1 }}
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
                            padding: 8,
                            paddingBottom: 12,
                        }}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={() =>
                                    void loadData(true)
                                }
                                tintColor={NAVY}
                            />
                        }
                    >
                        {/* PROFILE CARD */}

                        <View className="overflow-hidden rounded-xl border border-[#DCE5F1] bg-white">

                            {/* COVER IMAGE */}

                            <View className="relative h-[140px] overflow-hidden bg-[#CBD9E6]">

                                {coverUrl &&
                                !coverFailed ? (
                                    <Image
                                        source={{
                                            uri: coverUrl,
                                        }}
                                        resizeMode="cover"
                                        className="h-full w-full"
                                        onError={() =>
                                            setCoverFailed(true)
                                        }
                                    />
                                ) : (
                                    <DefaultCover />
                                )}

                                {/* CHANGE COVER */}

                                <Pressable
                                    disabled={uploadBusy}
                                    onPress={() =>
                                        void handleUploadImage(
                                            "cover",
                                        )
                                    }
                                    accessibilityLabel="Đổi ảnh bìa"
                                    className="absolute right-3 top-3 h-8 w-8 items-center justify-center rounded-lg bg-white"
                                >
                                    {uploadingCover ? (
                                        <ActivityIndicator
                                            size="small"
                                            color={NAVY}
                                        />
                                    ) : (
                                        <Camera
                                            size={18}
                                            color={NAVY}
                                        />
                                    )}
                                </Pressable>

                            </View>

                            {/* AVATAR + FULL NAME */}

                            <View className="flex-row items-end gap-3 px-3 pb-3">

                                <View className="relative -mt-10 h-[84px] w-[84px] shrink-0">

                                    <Pressable
                                        onPress={() =>
                                            openPage(
                                                onOpenProfile,
                                            )
                                        }
                                        className="h-full w-full overflow-hidden rounded-full border-4 border-white bg-[#E2E8F0]"
                                    >
                                        {avatarUrl &&
                                        !avatarFailed ? (
                                            <Image
                                                source={{
                                                    uri: avatarUrl,
                                                }}
                                                className="h-full w-full"
                                                resizeMode="cover"
                                                onError={() =>
                                                    setAvatarFailed(true)
                                                }
                                            />
                                        ) : (
                                            <View className="flex-1 items-center justify-center">

                                                <UserRound
                                                    size={40}
                                                    color="#94A8BB"
                                                    strokeWidth={1.6}
                                                />

                                            </View>
                                        )}
                                    </Pressable>

                                    {/* CHANGE AVATAR */}

                                    <Pressable
                                        disabled={uploadBusy}
                                        onPress={() =>
                                            void handleUploadImage(
                                                "avatar",
                                            )
                                        }
                                        accessibilityLabel="Đổi ảnh đại diện"
                                        className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-white"
                                    >
                                        {uploadingAvatar ? (
                                            <ActivityIndicator
                                                size="small"
                                                color={NAVY}
                                            />
                                        ) : (
                                            <Camera
                                                size={16}
                                                color={NAVY}
                                            />
                                        )}
                                    </Pressable>

                                </View>

                                {/* NAME AND PROFILE LINK */}

                                <Pressable
                                    onPress={() =>
                                        openPage(
                                            onOpenProfile,
                                        )
                                    }
                                    className="min-w-0 flex-1 flex-row items-center gap-2 pt-2"
                                >
                                    <View className="min-w-0 flex-1">

                                        <Text
                                            numberOfLines={1}
                                            className="text-[16px] font-semibold leading-6 text-[#2F416D]"
                                        >
                                            {fullName}
                                        </Text>

                                        <Text className="text-[11px] leading-4 text-[#587C8D]">
                                            Xem và chỉnh sửa hồ sơ
                                        </Text>

                                    </View>

                                    <ChevronRight
                                        size={20}
                                        color={TEAL}
                                    />

                                </Pressable>

                            </View>

                            {loading && (
                                <View className="items-center pb-2">

                                    <ActivityIndicator
                                        size="small"
                                        color={TEAL}
                                    />

                                </View>
                            )}

                            {!!profileError && (
                                <Text className="px-3 pb-3 text-[11px] text-red-600">
                                    {profileError}
                                </Text>
                            )}

                        </View>

                        {/* ACTIVITY SUMMARY */}

                        <ActivitySummary
                            stats={stats}
                            loading={statsLoading}
                            error={statsError}
                            onFavorite={() => openPage(onFavorite)}
                            onRetry={() =>
                                void loadData(true)
                            }
                        />

                        {/* ACCOUNT MANAGEMENT */}

                        <View className="mt-2 rounded-xl border border-[#DCE5F1] bg-white px-3">

                            <MenuItem
                                icon={Wallet}
                                title="Hoàn tiền"
                                description="Theo dõi yêu cầu, trạng thái và lịch sử hoàn tiền"
                                onPress={() =>
                                    openPage(onRefund)
                                }
                            />

                            <MenuItem
                                icon={ClipboardList}
                                title="Khiếu nại"
                                description="Theo dõi và xem chi tiết khiếu nại đã gửi"
                                onPress={() =>
                                    openPage(onComplaint)
                                }
                            />

                            <MenuItem
                                icon={Headset}
                                title="Trung tâm hỗ trợ"
                                description="Câu hỏi thường gặp, hướng dẫn đặt dịch vụ và hỗ trợ"
                                onPress={() =>
                                    openPage(onSupport)
                                }
                            />

                            <MenuItem
                                icon={Settings}
                                title="Cài đặt tài khoản"
                                description="Bảo mật, giao diện, ngôn ngữ và quyền riêng tư"
                                onPress={() =>
                                    openPage(onSettings)
                                }
                                last
                            />

                        </View>

                    </ScrollView>

                    {/* FIXED LOGOUT FOOTER */}

                    <View className="shrink-0 border-t border-[#DCE5F1] bg-white px-3 py-2">
                        <Pressable
                            disabled={uploadBusy}
                            onPress={handleLogout}
                            className="h-11 flex-row items-center justify-center gap-2 rounded-lg border border-[#DCE5F1] bg-white"
                        >
                            <LogOut
                                size={17}
                                color="#DC2626"
                            />

                            <Text className="text-[13px] font-medium text-red-600">
                                Đăng xuất
                            </Text>

                        </Pressable>
                    </View>

                </SafeAreaView>
            </SafeAreaProvider>

        </Modal>
    );
}

// =====================================================
// DEFAULT COVER
// =====================================================

function DefaultCover() {
    return (
        <View
            className="flex-1 overflow-hidden"
            style={{
                backgroundColor: SKY,
            }}
        >
            <View
                style={{
                    position: "absolute",
                    width: "140%",
                    height: 200,
                    left: "-30%",
                    top: 55,
                    borderRadius: 150,
                    backgroundColor: "#92AEBF",
                    transform: [
                        { rotate: "10deg" },
                    ],
                }}
            />

            <View
                style={{
                    position: "absolute",
                    width: "140%",
                    height: 180,
                    left: "10%",
                    top: 100,
                    borderRadius: 150,
                    backgroundColor: TEAL,
                    transform: [
                        { rotate: "-10deg" },
                    ],
                }}
            />
        </View>
    );
}

// =====================================================
// ACTIVITY SUMMARY
// =====================================================

function ActivitySummary({
    stats,
    loading,
    error,
    onRetry,
    onFavorite,
}: {
    stats: ActivityStats;
    loading: boolean;
    error: string;
    onRetry: () => void;
    onFavorite: () => void;
}) {
    const items = [
        {
            label: "Đơn hoàn thành",
            value: stats.completedBookings,
            icon: CalendarCheck,
            background: SKY,
        },
        {
            label: "Tổng chi tiêu",

            value:
                stats.totalSpending === null
                    ? null
                    : formatMoney(
                        stats.totalSpending,
                    ),

            icon: Wallet,
            background: BEIGE,
        },
        {
            label: "Đánh giá đã viết",
            value: stats.totalReviews,
            icon: Star,
            background: SKY,
        },
        {
            label: "Dịch vụ yêu thích",
            value: stats.totalFavorites,
            icon: Heart,
            background: BEIGE,
        },
    ];

    return (
        <View className="mt-2 gap-2 rounded-xl border border-[#DCE5F1] bg-white p-3">

            {/* SECTION HEADER */}

            <View className="flex-row items-center gap-2">

                <ChartNoAxesColumn
                    size={17}
                    color={TEAL}
                />

                <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">
                    Hoạt động của bạn
                </Text>

                {loading && (
                    <ActivityIndicator
                        size="small"
                        color={TEAL}
                    />
                )}

            </View>

            <Text className="text-[10px] text-[#64748B]">Số liệu được lấy từ API.</Text>

            {/* STATISTICS GRID */}

            <View className="gap-2">

                {[0, 2].map(start => (
                    <View
                        key={start}
                        className="flex-row gap-2"
                    >
                        {items
                            .slice(start, start + 2)
                            .map(item => (
                                <ActivityItem
                                    key={item.label}
                                    icon={item.icon}
                                    label={item.label}
                                    value={item.value}
                                    background={item.background}
                                    loading={loading}
                                    onPress={item.label === "Dịch vụ yêu thích" ? onFavorite : undefined}
                                />
                            ))}
                    </View>
                ))}

            </View>

            {!!error && (
                <View className="flex-row items-center gap-2 border-t border-slate-100 pt-2">

                    <Text className="flex-1 text-[10px] text-[#64748B]">
                        {error}
                    </Text>

                    <Pressable
                        disabled={loading}
                        onPress={onRetry}
                    >
                        <Text className="text-[11px] font-medium text-[#587C8D]">
                            Thử lại
                        </Text>
                    </Pressable>

                </View>
            )}

        </View>
    );
}

// =====================================================
// ACTIVITY ITEM
// =====================================================

function ActivityItem({
    icon: Icon,
    label,
    value,
    background,
    loading,
    onPress,
}: {
    icon: any;
    label: string;
    value: number | string | null;
    background: string;
    loading: boolean;
    onPress?: () => void;
}) {
    const Container = onPress ? Pressable : View;

    return (
        <Container onPress={onPress} className="min-w-0 flex-1 flex-row items-center gap-2 rounded-lg bg-[#F8FAFC] px-2 py-3">

            <View
                className="h-8 w-8 shrink-0 items-center justify-center rounded-md"
                style={{
                    backgroundColor: background,
                }}
            >
                <Icon
                    size={17}
                    color={TEAL}
                    strokeWidth={1.8}
                />
            </View>

            <View className="min-w-0 flex-1">

                <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    className="text-[14px] font-semibold text-[#2F416D]"
                >
                    {loading && value === null
                        ? "..."
                        : value ?? "—"}
                </Text>

                <Text className="mt-0.5 text-[10px] leading-[14px] text-[#64748B]">
                    {label}
                </Text>

            </View>

        </Container>
    );
}

// =====================================================
// MENU ITEM
// =====================================================

function MenuItem({
    icon: Icon,
    title,
    description,
    onPress,
    last = false,
}: {
    icon: any;
    title: string;
    description?: string;
    onPress: () => void;
    last?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            className={`
                flex-row items-center
                gap-2.5 py-3
                ${
                    last
                        ? ""
                        : "border-b border-slate-100"
                }
            `}
        >
            <View className="h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F6]">

                <Icon
                    size={18}
                    color={TEAL}
                    strokeWidth={1.8}
                />

            </View>

            <View className="min-w-0 flex-1">

                <Text className="text-[13px] font-medium text-[#2F416D]">
                    {title}
                </Text>

                {!!description && (
                    <Text className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
                        {description}
                    </Text>
                )}

            </View>

            <ChevronRight
                size={16}
                color={TEAL}
            />

        </Pressable>
    );
}