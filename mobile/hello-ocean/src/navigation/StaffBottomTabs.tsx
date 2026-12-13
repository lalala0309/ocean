import { useCallback } from "react";

import {
    createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import StaffCustomTabBar from "../components/staff/StaffCustomTabBar";
import { useRegisterWorkChatOpener } from "../components/chat/WorkChatToast";
import { useChatSocket, type ChatToast } from "../contexts/ChatSocketProvider";

import StaffHomeScreen from "../screens/staff/StaffHomeScreen";
import StaffOrdersScreen from "../screens/staff/orders/StaffOrdersScreen";
import StaffProfileScreen from "../screens/staff/StaffProfileScreen";
import StaffMessagesScreen from "../screens/staff/chat/StaffMessagesScreen";

import type { StaffStackParamList } from "./types";

export type StaffTabParamList = {
    StaffHome: undefined;
    StaffOrders: undefined;
    StaffMessages: undefined;
    StaffProfile: undefined;
};

const Tab =
    createBottomTabNavigator<StaffTabParamList>();

type Props = NativeStackScreenProps<StaffStackParamList, "StaffTabs">;

export default function StaffBottomTabs({ navigation }: Props) {
    // Số tin nhắn chưa đọc thật, lấy từ ChatSocketProvider.
    const { unreadCount } = useChatSocket();

    // Bấm vào toast tin nhắn mới thì mở đúng phòng chat.
    const openChatFromToast = useCallback(
        (toast: ChatToast) => {
            navigation.navigate("StaffChatDetail", {
                roomId: Number(toast.roomId),
                roomName:
                    toast.roomType === "INTERNAL_STORE"
                        ? `${toast.providerName || toast.roomName || "Cửa hàng"} - Nội bộ`
                        : toast.roomType === "OWNER_STAFF"
                          ? toast.providerName || toast.roomName || "Nhà cung cấp"
                          : toast.targetDisplayName || toast.roomName || "Khách hàng",
                roomType: String(toast.roomType),
                avatarUrl: toast.targetAvatarUrl || toast.avatarUrl || null,
            });
        },
        [navigation],
    );
    useRegisterWorkChatOpener(openChatFromToast);

    return (
        <Tab.Navigator
            initialRouteName="StaffHome"
            tabBar={(props) => (
                <StaffCustomTabBar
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
                name="StaffHome"
                component={StaffHomeScreen}
                options={{
                    title: "Trang chủ",
                }}
            />

            <Tab.Screen
                name="StaffOrders"
                component={StaffOrdersScreen}
                options={{
                    title: "Đơn phân công",
                }}
            />

            <Tab.Screen
                name="StaffMessages"
                component={StaffMessagesScreen}
                options={{
                    title: "Tin nhắn",
                    tabBarBadge:
                        unreadCount > 0
                            ? unreadCount
                            : undefined,
                }}
            />

            <Tab.Screen
                name="StaffProfile"
                component={StaffProfileScreen}
                options={{
                    title: "Hồ sơ",
                }}
            />
        </Tab.Navigator>
    );
}
