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
        "UserStatistics"
    >;

// =====================================================
// SCREEN
// =====================================================

export default function UserStatisticsScreen({
    navigation,
}: Props) {
    const {
        accessToken,
        logout,
    } = useAuth();

    // =================================================
    // LOADING
    // =================================================

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    // =================================================
    // STATISTICS
    // =================================================

    const [
        stats,
        setStats,
    ] =
        useState({
            totalBookings:
                0,

            totalSpending:
                0,

            totalReviews:
                0,

            totalFavorites:
                0,

            reputationScore:
                0,

            cancellationRate:
                0,
        });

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

                setStats({
                    totalBookings:
                        Number(
                            profile
                                ?.totalBookings ??
                                0,
                        ),

                    totalSpending:
                        Number(
                            profile
                                ?.totalSpending ??
                                0,
                        ),

                    totalReviews:
                        Number(
                            profile
                                ?.totalReviews ??
                                0,
                        ),

                    totalFavorites:
                        Number(
                            profile
                                ?.totalFavorites ??
                                0,
                        ),

                    reputationScore:
                        Number(
                            profile
                                ?.reputationScore ??
                                0,
                        ),

                    cancellationRate:
                        Number(
                            profile
                                ?.cancellationRate ??
                                0,
                        ),
                });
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
                    "Không thể tải thống kê.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    // =================================================
    // ITEMS
    // =================================================

    const items =
        [
            {
                title:
                    "Tổng dịch vụ đã đặt",

                value:
                    `${stats.totalBookings} đơn`,
            },

            {
                title:
                    "Tổng chi tiêu",

                value:
                    `${stats.totalSpending.toLocaleString(
                        "vi-VN",
                    )}đ`,
            },

            {
                title:
                    "Số đánh giá",

                value:
                    `${stats.totalReviews} phản hồi`,
            },

            {
                title:
                    "Dịch vụ yêu thích",

                value:
                    `${stats.totalFavorites} mục`,
            },

            {
                title:
                    "Điểm uy tín",

                value:
                    `${stats.reputationScore} / 100`,
            },

            {
                title:
                    "Tỉ lệ hủy",

                value:
                    `${stats.cancellationRate}%`,
            },
        ];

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
                    title="Thống kê"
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
                            Đang tải thống kê...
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
                        <View className="flex-row flex-wrap justify-between">
                            {items.map(
                                (
                                    item,
                                ) => (
                                    <View
                                        key={
                                            item.title
                                        }
                                        className="mb-3 w-[48%] rounded-2xl border border-[#E2E8F0] bg-white p-4"
                                    >
                                        <Text className="text-[11px] font-semibold text-[#587C8D]">
                                            {
                                                item.title
                                            }
                                        </Text>

                                        <Text className="mt-2 text-[16px] font-bold text-[#172033]">
                                            {
                                                item.value
                                            }
                                        </Text>
                                    </View>
                                ),
                            )}
                        </View>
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