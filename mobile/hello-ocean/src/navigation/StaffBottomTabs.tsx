import {
    createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";

import {
    Text,
    View,
} from "react-native";

import StaffCustomTabBar from "../components/staff/StaffCustomTabBar";

import StaffHomeScreen from "../screens/staff/StaffHomeScreen";
import StaffOrdersScreen from "../screens/staff/orders/StaffOrdersScreen";
import StaffProfileScreen from "../screens/staff/StaffProfileScreen";

export type StaffTabParamList = {
    StaffHome: undefined;
    StaffOrders: undefined;
    StaffMessages: undefined;
    StaffProfile: undefined;
};

const Tab =
    createBottomTabNavigator<StaffTabParamList>();

function PlaceholderScreen({
    title,
}: {
    title: string;
}) {
    return (
        <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
            <Text className="text-[16px] font-semibold text-[#2F416D]">
                {title}
            </Text>
        </View>
    );
}

function StaffMessagesPlaceholder() {
    return (
        <PlaceholderScreen title="Tin nhắn" />
    );
}

function StaffProfilePlaceholder() {
    return (
        <PlaceholderScreen title="Hồ sơ" />
    );
}

export default function StaffBottomTabs() {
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
                component={StaffMessagesPlaceholder}
                options={{
                    title: "Tin nhắn",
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