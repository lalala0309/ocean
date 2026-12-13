import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import StaffBottomTabs from "./StaffBottomTabs";

import StaffOrderDetailScreen from "../screens/staff/orders/StaffOrderDetailScreen";
import StaffRouteMapScreen from "../screens/staff/orders/StaffRouteMapScreen";
import StaffProfileFormScreen from "../screens/staff/StaffProfileFormScreen";

import StaffComplaintDetailScreen from "../screens/staff/complaints/StaffComplaintDetailScreen";
import StaffComplaintsScreen from "../screens/staff/complaints/StaffComplaintsScreen";
import StaffReviewsScreen from "../screens/staff/StaffReviewsScreen";
import StaffMessagesScreen from "../screens/staff/chat/StaffMessagesScreen";
import StaffChatDetailScreen from "../screens/staff/chat/StaffChatDetailScreen";
import StaffLeaveRequestsScreen from "../screens/staff/leave/StaffLeaveRequestsScreen";
import StaffPayrollScreen from "../screens/staff/StaffPayrollScreen";
import { ProviderNotificationProvider } from "../contexts/ProviderNotificationContext";
import { View } from "react-native";
import WorkChatToast from "../components/chat/WorkChatToast";

import type {
    StaffStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<StaffStackParamList>();

export default function StaffNavigator() {
    return (
        <ProviderNotificationProvider role="STAFF">
            <View style={{ flex: 1 }}>
            <Stack.Navigator
                initialRouteName="StaffTabs"
                screenOptions={{
                    headerShown: false,
                    contentStyle: {
                        backgroundColor:
                            "#F5EFEB",
                    },
                }}
            >
                <Stack.Screen
                    name="StaffTabs"
                    component={StaffBottomTabs}
                />

                <Stack.Screen
                    name="StaffOrderDetail"
                    component={StaffOrderDetailScreen}
                />

                <Stack.Screen
                    name="StaffRouteMap"
                    component={StaffRouteMapScreen}
                />

                <Stack.Screen
                    name="StaffProfileForm"
                    component={StaffProfileFormScreen}
                />

                <Stack.Screen
                    name="StaffLeaveRequests"
                    component={StaffLeaveRequestsScreen}
                />

                <Stack.Screen
                    name="StaffPayroll"
                    component={StaffPayrollScreen}
                />

                <Stack.Screen
                    name="StaffComplaints"
                    component={StaffComplaintsScreen}
                />

                <Stack.Screen
                    name="StaffReviews"
                    component={StaffReviewsScreen}
                />

                <Stack.Screen
                    name="StaffComplaintDetail"
                    component={StaffComplaintDetailScreen}
                />

                <Stack.Screen
                    name="StaffMessages"
                    component={StaffMessagesScreen}
                />

                <Stack.Screen
                    name="StaffChatDetail"
                    component={StaffChatDetailScreen}
                />
            </Stack.Navigator>
            <WorkChatToast />
            </View>
        </ProviderNotificationProvider>
    );
}
