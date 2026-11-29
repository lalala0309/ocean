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
        "UserViolations"
    >;

// =====================================================
// SCREEN
// =====================================================

export default function UserViolationsScreen({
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
        violations,
        setViolations,
    ] =
        useState<any[]>(
            [],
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
    // LOAD DATA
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

                setViolations(
                    Array.isArray(
                        profile
                            ?.violations,
                    )
                        ? profile
                              .violations
                        : [],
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
                    "Không thể tải lịch sử vi phạm.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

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
                    title="Vi phạm"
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
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-[11px] text-[#64748B]">
                            Đang tải lịch sử vi phạm...
                        </Text>
                    </View>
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
                        {violations.length ===
                        0 ? (
                            <View className="rounded-2xl border border-[#E2E8F0] bg-white p-6">
                                <Text className="text-center text-[13px] font-semibold text-[#64748B]">
                                    Chưa ghi nhận vi phạm.
                                </Text>
                            </View>
                        ) : (
                            violations.map(
                                (
                                    item:
                                        any,
                                ) => (
                                    <View
                                        key={
                                            item.id
                                        }
                                        className="mb-3 rounded-2xl border border-[#E2E8F0] bg-white p-4"
                                    >
                                        {/* ================================= */}
                                        {/* STATUS */}
                                        {/* ================================= */}

                                        <View className="flex-row items-center justify-between">
                                            <Text className="rounded-lg bg-[#587C8D] px-2 py-1 text-[10px] font-bold text-white">
                                                {item.severity ||
                                                    "Không xác định"}
                                            </Text>

                                            <Text
                                                className={
                                                    item.is_active
                                                        ? "text-[10px] font-semibold text-red-600"
                                                        : "text-[10px] font-semibold text-emerald-600"
                                                }
                                            >
                                                {item.is_active
                                                    ? "Còn hiệu lực"
                                                    : "Hết hiệu lực"}
                                            </Text>
                                        </View>

                                        {/* ================================= */}
                                        {/* REASON */}
                                        {/* ================================= */}

                                        <Text className="mt-3 text-[13px] font-bold leading-5 text-[#172033]">
                                            {item.reason ||
                                                "Không có mô tả"}
                                        </Text>

                                        {/* ================================= */}
                                        {/* ACTION */}
                                        {/* ================================= */}

                                        <Text className="mt-3 text-[11px] leading-5 text-[#64748B]">
                                            Hình thức:{" "}
                                            <Text className="font-semibold text-[#172033]">
                                                {item.action ||
                                                    "Chưa xác định"}
                                            </Text>
                                        </Text>

                                        {/* ================================= */}
                                        {/* EXPIRED AT */}
                                        {/* ================================= */}

                                        <Text className="mt-1 text-[11px] text-[#64748B]">
                                            Hết hạn:{" "}
                                            <Text className="font-semibold text-[#172033]">
                                                {item.unlock_at ||
                                                    "Không xác định"}
                                            </Text>
                                        </Text>
                                    </View>
                                ),
                            )
                        )}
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