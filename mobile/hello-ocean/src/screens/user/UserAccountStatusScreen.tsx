import {
    DISPLAY_TIME_ZONE,
    apiDate,
} from "../../utils/dateTime";

import {
    ShieldCheck,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getProfile,
} from "../../api/UserApi";

import UserNotificationModal from "../../components/notification/UserNotificationModal";

import UserScreenHeader from "../../components/user/header/UserScreenHeader";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

// =====================================================
// TYPES
// =====================================================

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserAccountStatus"
    >;

// =====================================================
// SCREEN
// =====================================================

export default function UserAccountStatusScreen({
    navigation,
}: Props) {
    const {
        accessToken,
        logout,
    } = useAuth();

    // =================================================
    // DATA
    // =================================================

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        data,
        setData,
    ] =
        useState<any>(
            null,
        );

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(false);

    const notificationSections:
        any[] = [];

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        if (
            !accessToken
        ) {
            setLoading(
                false,
            );

            return;
        }

        void loadData();
    }, [
        accessToken,
    ]);

    // =================================================
    // LOAD PROFILE
    // =================================================

    const loadData =
        async () => {
            try {
                if (
                    !accessToken
                ) {
                    return;
                }

                setLoading(
                    true,
                );

                const profile =
                    await getProfile(
                        accessToken,
                    );

                setData(
                    profile,
                );
            } catch (
                error: any
            ) {
                if (
                    error
                        ?.response
                        ?.status ===
                        401 ||
                    error
                        ?.response
                        ?.status ===
                        403
                ) {
                    await logout();

                    return;
                }

                Alert.alert(
                    "Lỗi",
                    "Không thể tải trạng thái tài khoản.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    // =================================================
    // STATUS
    // =================================================

    const status =
        data?.status ===
        "ACTIVE"
            ? "HOẠT ĐỘNG"
            : data?.status ||
              "Chưa xác định";

    const lastLogin =
        data?.lastLoginAt
            ? apiDate(
                  data.lastLoginAt,
              ).toLocaleString(
                  "vi-VN", { timeZone: DISPLAY_TIME_ZONE }
              )
            : "Chưa xác định";

    // =================================================
    // HEADER ACTIONS
    // =================================================

    const handleBack =
        () => {
            navigation.navigate(
                "UserTabs",
                {
                    openProfileDrawer:
                        true,
                },
            );
        };

    const handleFavorite =
        () => {
            navigation.navigate(
                "UserFavorites",
            );
        };

    const handleNotification =
        () => {
            setNotificationVisible(
                true,
            );
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
        >
            <View className="flex-1 bg-[#F8FAFC]">
                {/* ================================= */}
                {/* COMMON HEADER */}
                {/* ================================= */}

                <UserScreenHeader
                    title="Trạng thái tài khoản"
                    onBack={
                        handleBack
                    }
                    onFavoritePress={
                        handleFavorite
                    }
                    onNotificationPress={
                        handleNotification
                    }
                />

                {/* ================================= */}
                {/* CONTENT */}
                {/* ================================= */}

                {loading ? (
                    <Loading />
                ) : (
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
                        {/* ACCOUNT STATUS */}
                        {/* ================================= */}

                        <InfoCard
                            title="Trạng thái hệ thống"
                            value={
                                status
                            }
                        />

                        {/* ================================= */}
                        {/* LAST LOGIN */}
                        {/* ================================= */}

                        <InfoCard
                            title="Đăng nhập gần nhất"
                            value={
                                lastLogin
                            }
                        />

                        {/* ================================= */}
                        {/* EMAIL */}
                        {/* ================================= */}

                        <VerificationCard
                            title="Xác thực Email"
                            value={
                                data
                                    ?.email ||
                                "Chưa cập nhật"
                            }
                            verified={
                                data
                                    ?.emailVerified ??
                                true
                            }
                        />

                        {/* ================================= */}
                        {/* PHONE */}
                        {/* ================================= */}

                        <VerificationCard
                            title="Xác thực số điện thoại"
                            value={
                                data
                                    ?.phone ||
                                "Chưa cập nhật"
                            }
                            verified={
                                data
                                    ?.phoneVerified ??
                                false
                            }
                        />
                    </ScrollView>
                )}

                {/* ================================= */}
                {/* NOTIFICATION MODAL */}
                {/* ================================= */}

                <UserNotificationModal
                    visible={
                        notificationVisible
                    }
                    onClose={() =>
                        setNotificationVisible(
                            false,
                        )
                    }
                    sections={
                        notificationSections
                    }
                />
            </View>
        </UserLayout>
    );
}

// =====================================================
// LOADING
// =====================================================

function Loading() {
    return (
        <View className="flex-1 items-center justify-center">
            <ActivityIndicator
                size="large"
                color="#2F416D"
            />

            <Text className="mt-3 text-[11px] text-[#64748B]">
                Đang tải trạng thái tài khoản...
            </Text>
        </View>
    );
}

// =====================================================
// INFO CARD
// =====================================================

function InfoCard({
    title,
    value,
}: {
    title: string;

    value: string;
}) {
    return (
        <View className="mb-3 rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <Text className="text-[11px] text-[#64748B]">
                {title}
            </Text>

            <Text className="mt-2 text-[14px] font-bold text-[#172033]">
                {value}
            </Text>
        </View>
    );
}

// =====================================================
// VERIFICATION CARD
// =====================================================

function VerificationCard({
    title,
    value,
    verified,
}: {
    title: string;

    value: string;

    verified: boolean;
}) {
    return (
        <View className="mb-3 flex-row items-center rounded-2xl border border-[#E2E8F0] bg-white p-4">
            <View className="flex-1 pr-3">
                <Text className="text-[11px] text-[#64748B]">
                    {title}
                </Text>

                <Text className="mt-1 text-[13px] font-semibold text-[#172033]">
                    {value}
                </Text>

                <Text
                    className={`mt-1 text-[9px] font-medium ${
                        verified
                            ? "text-emerald-600"
                            : "text-slate-400"
                    }`}
                >
                    {verified
                        ? "Đã xác thực"
                        : "Chưa xác thực"}
                </Text>
            </View>

            <View
                className={`h-10 w-10 items-center justify-center rounded-xl ${
                    verified
                        ? "bg-emerald-50"
                        : "bg-slate-100"
                }`}
            >
                <ShieldCheck
                    size={21}
                    color={
                        verified
                            ? "#059669"
                            : "#94A3B8"
                    }
                />
            </View>
        </View>
    );
}