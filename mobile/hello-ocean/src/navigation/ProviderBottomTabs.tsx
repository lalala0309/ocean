import { useCallback } from "react";

import {
    createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import ProviderCustomTabBar from "../components/provider/ProviderCustomTabBar";
import { useRegisterWorkChatOpener } from "../components/chat/WorkChatToast";
import { useChatSocket, type ChatToast } from "../contexts/ChatSocketProvider";

import ProviderHomeScreen from "../screens/provider/ProviderHomeScreen";
import ProviderMessagesScreen from "../screens/provider/chat/ProviderMessagesScreen";
import ProviderOrdersScreen from "../screens/provider/orders/ProviderOrdersScreen";
import ProviderProfileScreen from "../screens/provider/ProviderProfileScreen";

import type {
    ProviderStackParamList,
    ProviderTabParamList,
} from "./types";

const Tab =
    createBottomTabNavigator<ProviderTabParamList>();

type Props = NativeStackScreenProps<ProviderStackParamList, "ProviderTabs">;

export default function ProviderBottomTabs({ navigation }: Props) {
    // Số tin nhắn chưa đọc thật, lấy từ ChatSocketProvider (tổng unreadCount các phòng).
    const { unreadCount } = useChatSocket();

    // Bấm vào toast tin nhắn mới thì mở đúng phòng chat.
    const openChatFromToast = useCallback(
        (toast: ChatToast) => {
            navigation.navigate("ProviderChatDetail", {
                roomId: Number(toast.roomId),
                roomName:
                    toast.roomType === "INTERNAL_STORE"
                        ? `${toast.providerName || toast.roomName || "Cửa hàng"} - Nội bộ`
                        : toast.targetDisplayName || toast.roomName || "Đoạn chat",
                roomType: String(toast.roomType),
                avatarUrl: toast.targetAvatarUrl || toast.avatarUrl || null,
            });
        },
        [navigation],
    );
    useRegisterWorkChatOpener(openChatFromToast);

    return (
        <Tab.Navigator
            initialRouteName="ProviderHome"
            tabBar={(props) => (
                <ProviderCustomTabBar
                    {...props}
                />
            )}
            screenOptions={{
                headerShown: false,
                lazy: true,
                freezeOnBlur: true,
                tabBarHideOnKeyboard: true,
            }}
        >
            <Tab.Screen
                name="ProviderHome"
                component={ProviderHomeScreen}
                options={{
                    title: "Trang chủ",
                }}
            />

            <Tab.Screen
                name="ProviderOrders"
                component={ProviderOrdersScreen}
                options={{
                    title: "Đơn hàng",
                }}
            />

            <Tab.Screen
                name="ProviderMessages"
                component={ProviderMessagesScreen}
                options={{
                    title: "Tin nhắn",
                    tabBarBadge:
                        unreadCount > 0
                            ? unreadCount
                            : undefined,
                }}
            />

            <Tab.Screen
                name="ProviderProfile"
                component={ProviderProfileScreen}
                options={{
                    title: "Hồ sơ",
                }}
            />
        </Tab.Navigator>
    );
}
