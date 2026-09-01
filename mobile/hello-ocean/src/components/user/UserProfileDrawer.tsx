import {
    BarChart3,
    ChevronRight,
    CircleAlert,
    Clock3,
    Heart,
    LogOut,
    Pencil,
    RotateCcw,
    X,
} from "lucide-react-native";

import {
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useSafeAreaInsets,
} from "react-native-safe-area-context";

import {
    useAuth,
} from "../../hooks/useAuth";

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

// =====================================================
// PROPS
// =====================================================

type Props = {
    visible: boolean;

    onClose: () => void;

    onOpenProfile: () => void;

    onFavorite?: () => void;

    onStatus?: () => void;

    onStatistics?: () => void;

    onViolation?: () => void;

    onRefund?: () => void;
};

// =====================================================
// COMPONENT
// =====================================================

export default function UserProfileDrawer({
    visible,
    onClose,
    onOpenProfile,
    onFavorite,
    onStatus,
    onStatistics,
    onViolation,
    onRefund,
}: Props) {
    const {
        user,
        logout,
    } = useAuth();

    const insets =
        useSafeAreaInsets();

    // =================================================
    // IMAGE
    // =================================================

    const getImageUrl = (
        url?: string | null,
    ) => {
        if (!url) {
            return null;
        }

        if (
            url.startsWith(
                "http://",
            ) ||
            url.startsWith(
                "https://",
            ) ||
            url.startsWith(
                "file:",
            )
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    const avatar =
        getImageUrl(
            user?.avatarUrl,
        );

    // =================================================
    // OPEN PAGE
    // =================================================

    const openPage = (
        callback?: () => void,
    ) => {
        if (!callback) {
            return;
        }

        onClose();

        setTimeout(() => {
            callback();
        }, 180);
    };

    // =================================================
    // LOGOUT
    // =================================================

    const handleLogout =
        async () => {
            onClose();

            await logout();
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <Modal
            visible={
                visible
            }
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={
                onClose
            }
        >
            <View
                style={{
                    paddingTop:
                        insets.top,

                    paddingBottom:
                        insets.bottom,
                }}
                className="flex-1 bg-[#F8FAFC]"
            >
                {/* ================================= */}
                {/* HEADER */}
                {/* ================================= */}

                <View className="bg-[#2F416D] px-4 pb-5">
                    {/* CLOSE */}

                    <View className="flex-row justify-end pt-2">
                        <Pressable
                            onPress={
                                onClose
                            }
                            hitSlop={
                                8
                            }
                            className="h-9 w-9 items-center justify-center rounded-full bg-white/10 active:opacity-70"
                        >
                            <X
                                size={
                                    19
                                }
                                color="#FFFFFF"
                            />
                        </Pressable>
                    </View>

                    {/* ================================= */}
                    {/* PROFILE */}
                    {/* ================================= */}

                    <Pressable
                        onPress={() =>
                            openPage(
                                onOpenProfile,
                            )
                        }
                        className="mt-2 flex-row items-center rounded-2xl bg-white/10 p-3 active:opacity-90"
                    >
                        {/* AVATAR */}

                        <View className="relative">
                            <View className="h-[68px] w-[68px] items-center justify-center rounded-full border-2 border-white/80 bg-[#CBD9E6]">
                                {avatar ? (
                                    <Image
                                        source={{
                                            uri:
                                                avatar,
                                        }}
                                        className="h-[62px] w-[62px] rounded-full"
                                        resizeMode="cover"
                                    />
                                ) : (
                                    <Text className="text-[24px] font-bold text-[#2F416D]">
                                        {user?.fullName
                                            ?.trim()
                                            ?.charAt(
                                                0,
                                            )
                                            ?.toUpperCase() ||
                                            "U"}
                                    </Text>
                                )}
                            </View>

                            <View className="absolute bottom-0 right-0 h-6 w-6 items-center justify-center rounded-full border-2 border-[#2F416D] bg-white">
                                <Pencil
                                    size={
                                        10
                                    }
                                    color="#587C8D"
                                />
                            </View>
                        </View>

                        {/* INFO */}

                        <View className="ml-4 flex-1">
                            <Text
                                numberOfLines={
                                    1
                                }
                                className="text-[16px] font-bold text-white"
                            >
                                {user?.fullName ||
                                    "Người dùng Ocean"}
                            </Text>

                            <Text
                                numberOfLines={
                                    1
                                }
                                className="mt-1 text-[11px] text-[#CBD9E6]"
                            >
                                {user?.email ||
                                    "Chưa cập nhật email"}
                            </Text>

                            <View className="mt-2 flex-row items-center">
                                <Text className="text-[10px] font-medium text-white/80">
                                    Xem & chỉnh sửa hồ sơ
                                </Text>

                                <ChevronRight
                                    size={
                                        12
                                    }
                                    color="#CBD9E6"
                                />
                            </View>
                        </View>

                        <ChevronRight
                            size={
                                18
                            }
                            color="#CBD9E6"
                        />
                    </Pressable>
                </View>

                {/* ================================= */}
                {/* CONTENT */}
                {/* ================================= */}

                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        padding:
                            16,

                        paddingBottom:
                            30,
                    }}
                >
                    {/* ================================= */}
                    {/* ACCOUNT TITLE */}
                    {/* ================================= */}

                    <Text className="mb-2 ml-1 text-[11px] font-semibold uppercase tracking-[0.5px] text-slate-400">
                        Tài khoản của tôi
                    </Text>

                    {/* ================================= */}
                    {/* ACCOUNT MENU */}
                    {/* ================================= */}

                    <View className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                        <DrawerItem
                            icon={
                                Heart
                            }
                            title="Dịch vụ yêu thích"
                            subtitle="Các dịch vụ bạn đã lưu"
                            onPress={() =>
                                openPage(
                                    onFavorite,
                                )
                            }
                        />

                        <Divider />

                        <DrawerItem
                            icon={
                                Clock3
                            }
                            title="Trạng thái"
                            subtitle="Trạng thái và xác thực tài khoản"
                            onPress={() =>
                                openPage(
                                    onStatus,
                                )
                            }
                        />

                        <Divider />

                        <DrawerItem
                            icon={
                                BarChart3
                            }
                            title="Thống kê"
                            subtitle="Tổng quan hoạt động của bạn"
                            onPress={() =>
                                openPage(
                                    onStatistics,
                                )
                            }
                        />

                        <Divider />

                        <DrawerItem
                            icon={
                                CircleAlert
                            }
                            title="Vi phạm"
                            subtitle="Cảnh báo và lịch sử vi phạm"
                            onPress={() =>
                                openPage(
                                    onViolation,
                                )
                            }
                        />

                        <Divider />

                        <DrawerItem
                            icon={
                                RotateCcw
                            }
                            title="Hoàn tiền"
                            subtitle="Tài khoản và yêu cầu hoàn tiền"
                            onPress={() =>
                                openPage(
                                    onRefund,
                                )
                            }
                        />
                    </View>

                    {/* ================================= */}
                    {/* LOGOUT */}
                    {/* ================================= */}

                    <Pressable
                        onPress={() =>
                            void handleLogout()
                        }
                        className="mt-4 flex-row items-center rounded-2xl border border-red-100 bg-white px-4 py-4 active:bg-red-50/30"
                    >
                        <View className="h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                            <LogOut
                                size={
                                    18
                                }
                                color="#DC2626"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[13px] font-semibold text-red-600">
                                Đăng xuất
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-slate-400">
                                Thoát khỏi tài khoản Ocean
                            </Text>
                        </View>
                    </Pressable>

                    {/* ================================= */}
                    {/* FOOTER */}
                    {/* ================================= */}

                    <Text className="mt-6 text-center text-[9px] text-slate-400">
                        Ocean • Sàn cung cấp dịch vụ trực tuyến
                    </Text>
                </ScrollView>
            </View>
        </Modal>
    );
}

// =====================================================
// DRAWER ITEM
// =====================================================

function DrawerItem({
    icon: Icon,
    title,
    subtitle,
    onPress,
}: {
    icon: any;

    title: string;

    subtitle: string;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className="flex-row items-center px-4 py-3.5 active:bg-[#F8FAFC]"
        >
            {/* ICON */}

            <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#CBD9E6]/40">
                <Icon
                    size={
                        18
                    }
                    color="#587C8D"
                    strokeWidth={
                        1.9
                    }
                />
            </View>

            {/* TEXT */}

            <View className="ml-3 flex-1">
                <Text className="text-[13px] font-semibold text-[#172033]">
                    {title}
                </Text>

                <Text
                    numberOfLines={
                        1
                    }
                    className="mt-1 text-[10px] text-slate-400"
                >
                    {subtitle}
                </Text>
            </View>

            <ChevronRight
                size={
                    17
                }
                color="#94A3B8"
            />
        </Pressable>
    );
}

// =====================================================
// DIVIDER
// =====================================================

function Divider() {
    return (
        <View className="ml-[66px] h-px bg-[#F1F5F9]" />
    );
}