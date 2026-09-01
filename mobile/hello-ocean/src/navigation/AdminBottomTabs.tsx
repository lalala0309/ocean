import {
    createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";

import AdminCustomTabBar from "../components/admin/AdminCustomTabBar";
import AdminAlertsScreen from "../screens/admin/alerts/AdminAlertsScreen";
import AdminDashboardScreen from "../screens/admin/dashboard/AdminDashboardScreen";
import AdminMonitoringScreen from "../screens/admin/monitoring/AdminMonitoringScreen";
import AdminMoreScreen from "../screens/admin/more/AdminMoreScreen";
import AdminWorkScreen from "../screens/admin/work/AdminWorkScreen";
import type {
    AdminTabParamList,
} from "./types";

const Tab =
    createBottomTabNavigator<AdminTabParamList>();

export default function AdminBottomTabs() {
    return (
        <Tab.Navigator
            initialRouteName="AdminDashboard"
            tabBar={(props) => (
                <AdminCustomTabBar
                    {...props}
                />
            )}
            screenOptions={{
                headerShown: false,
                lazy: true,
                freezeOnBlur: true,
                tabBarHideOnKeyboard:
                    true,
            }}
        >
            <Tab.Screen
                name="AdminDashboard"
                component={
                    AdminDashboardScreen
                }
                options={{
                    title: "Trang chủ",
                }}
            />

            <Tab.Screen
                name="AdminWork"
                component={
                    AdminWorkScreen
                }
                options={{
                    title: "Nghiệp vụ",
                }}
            />

            <Tab.Screen
                name="AdminMonitoring"
                component={
                    AdminMonitoringScreen
                }
                options={{
                    title: "Giám sát",
                }}
            />

            <Tab.Screen
                name="AdminAlerts"
                component={
                    AdminAlertsScreen
                }
                options={{
                    title: "Cảnh báo",
                    tabBarBadge: 12,
                }}
            />

            <Tab.Screen
                name="AdminMore"
                component={
                    AdminMoreScreen
                }
                options={{
                    title: "Thêm",
                }}
            />
        </Tab.Navigator>
    );
}
