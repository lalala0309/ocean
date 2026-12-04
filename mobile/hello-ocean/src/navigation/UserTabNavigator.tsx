import { useChatSocket } from "../contexts/ChatSocketProvider";
import { useRegisterChatNavigation } from "../components/chat/ChatNotificationToast";
import {
    createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";

import {
    CalendarDays,
    Grid2X2,
    House,
    MessageCircleMore,
    UserRound,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import UserProfileDrawer from "../components/user/UserProfileDrawer";

import BookingHistoryScreen from "../screens/user/BookingHistoryScreen";
import UserHomeScreen from "../screens/user/UserHomeScreen";
import UserMessagesScreen from "../screens/user/UserMessagesScreen";
import UserServicesScreen from "../screens/user/UserServicesScreen";

import type {
    UserStackParamList,
    UserTabParamList,
} from "./types";

const Tab =
    createBottomTabNavigator<UserTabParamList>();

// =====================================================
// PROPS
// =====================================================

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserTabs"
    >;

// =====================================================
// PROFILE TAB PLACEHOLDER
// =====================================================

function UserProfileTabPlaceholder() {
    return (
        <View className="flex-1 bg-[#F8FAFC]" />
    );
}

// =====================================================
// USER TAB NAVIGATOR
// =====================================================

export default function UserTabNavigator({
    navigation,
    route,
}: Props) {
    const { unreadCount } = useChatSocket();
    useRegisterChatNavigation(navigation);
    const [
        profileDrawerVisible,
        setProfileDrawerVisible,
    ] =
        useState(false);

    // =================================================
    // TỰ MỞ LẠI PROFILE DRAWER
    // =================================================

    useEffect(() => {
        const params =
            route.params;

        if (
            params &&
            "openProfileDrawer" in params &&
            params.openProfileDrawer
        ) {
            setProfileDrawerVisible(
                true,
            );

            navigation.setParams({
                openProfileDrawer:
                    false,
            });
        }
    }, [
        route.params,
        navigation,
    ]);

    return (
        <>
            <Tab.Navigator
                initialRouteName="UserHome"
                screenOptions={{
                    headerShown:
                        false,

                    tabBarHideOnKeyboard:
                        true,

                    tabBarActiveTintColor:
                        "#2F416D",

                    tabBarInactiveTintColor:
                        "#94A3B8",

                    tabBarStyle: {
                        height:
                            70,

                        paddingTop:
                            7,

                        paddingBottom:
                            8,

                        backgroundColor:
                            "#FFFFFF",

                        borderTopWidth:
                            1,

                        borderTopColor:
                            "#E2E8F0",

                        elevation:
                            10,
                    },

                    tabBarLabelStyle: {
                        fontSize:
                            11,

                        fontWeight:
                            "600",
                    },
                }}
            >
                {/* ================================= */}
                {/* TRANG CHỦ */}
                {/* ================================= */}

                <Tab.Screen
                    name="UserHome"
                    component={
                        UserHomeScreen
                    }
                    options={{
                        tabBarLabel:
                            "Trang chủ",

                        tabBarIcon: ({
                            color,
                            size,
                        }) => (
                            <House
                                size={
                                    size
                                }
                                color={
                                    color
                                }
                            />
                        ),
                    }}
                />

                {/* ================================= */}
                {/* DỊCH VỤ */}
                {/* ================================= */}

                <Tab.Screen
                    name="UserServices"
                    component={
                        UserServicesScreen
                    }
                    options={{
                        tabBarLabel:
                            "Dịch vụ",

                        tabBarIcon: ({
                            color,
                            size,
                        }) => (
                            <Grid2X2
                                size={
                                    size
                                }
                                color={
                                    color
                                }
                            />
                        ),
                    }}
                />

                {/* ================================= */}
                {/* ĐƠN ĐẶT */}
                {/* ================================= */}

                <Tab.Screen
                    name="UserBookings"
                    component={
                        BookingHistoryScreen
                    }
                    options={{
                        tabBarLabel:
                            "Đơn đặt",

                        tabBarIcon: ({
                            color,
                            size,
                        }) => (
                            <CalendarDays
                                size={
                                    size
                                }
                                color={
                                    color
                                }
                            />
                        ),
                    }}
                />

                {/* ================================= */}
                {/* TIN NHẮN */}
                {/* ================================= */}

                <Tab.Screen
                    name="UserMessages"
                    component={
                        UserMessagesScreen
                    }
                    options={{
                        tabBarLabel:
                            "Tin nhắn",
                        tabBarBadge: unreadCount > 0 ? (unreadCount > 99 ? "99+" : unreadCount) : undefined,
                        tabBarBadgeStyle: { backgroundColor: "#EF4444", color: "#FFFFFF", fontSize: 10 },

                        tabBarIcon: ({
                            color,
                            size,
                        }) => (
                            <MessageCircleMore
                                size={
                                    size
                                }
                                color={
                                    color
                                }
                            />
                        ),
                    }}
                />

                {/* ================================= */}
                {/* CÁ NHÂN */}
                {/* ================================= */}

                <Tab.Screen
                    name="UserProfile"
                    component={
                        UserProfileTabPlaceholder
                    }
                    listeners={{
                        tabPress: (
                            event,
                        ) => {
                            event.preventDefault();

                            setProfileDrawerVisible(
                                true,
                            );
                        },
                    }}
                    options={{
                        tabBarLabel:
                            "Cá nhân",

                        tabBarIcon: ({
                            color,
                            size,
                        }) => (
                            <UserRound
                                size={
                                    size
                                }
                                color={
                                    color
                                }
                            />
                        ),
                    }}
                />
            </Tab.Navigator>

            {/* ================================= */}
            {/* PROFILE DRAWER */}
            {/* ================================= */}

            <UserProfileDrawer
                visible={
                    profileDrawerVisible
                }

                onClose={() =>
                    setProfileDrawerVisible(
                        false,
                    )
                }

                onOpenProfile={() =>
                    navigation.navigate(
                        "UserProfileDetail",
                    )
                }

                onFavorite={() =>
                    navigation.navigate(
                        "UserFavorites",
                    )
                }

                onStatus={() =>
                    navigation.navigate(
                        "UserAccountStatus",
                    )
                }

                onStatistics={() =>
                    navigation.navigate(
                        "UserStatistics",
                    )
                }

                onViolation={() =>
                    navigation.navigate(
                        "UserViolations",
                    )
                }

                onRefund={() =>
                    navigation.navigate(
                        "UserRefunds",
                    )
                }
                onComplaint={() =>
                    navigation.navigate("UserComplaints")
                }

                onSupport={() =>
                    navigation.navigate("UserSupport")
                }

                onSettings={() =>
                    navigation.navigate("UserSettings")
                }
            />
        </>
    );
}