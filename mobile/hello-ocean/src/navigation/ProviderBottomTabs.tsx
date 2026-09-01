import {
    createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";

import ProviderCustomTabBar from "../components/provider/ProviderCustomTabBar";

import ProviderHomeScreen from "../screens/provider/ProviderHomeScreen";
import ProviderMessagesScreen from "../screens/provider/chat/ProviderMessagesScreen";
import ProviderOrdersScreen from "../screens/provider/orders/ProviderOrdersScreen";
import ProviderProfileScreen from "../screens/provider/ProviderProfileScreen";

import type {
    ProviderTabParamList,
} from "./types";

const Tab =
    createBottomTabNavigator<ProviderTabParamList>();

export default function ProviderBottomTabs() {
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

                    // Tạm thời để test badge.
                    // Sau này thay bằng số tin nhắn chưa đọc thật.
                    tabBarBadge: 3,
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