import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import StaffBottomTabs from "./StaffBottomTabs";

import StaffOrderDetailScreen from "../screens/staff/orders/StaffOrderDetailScreen";
import StaffProfileFormScreen from "../screens/staff/StaffProfileFormScreen";

import StaffComplaintDetailScreen from "../screens/staff/complaints/StaffComplaintDetailScreen";
import StaffComplaintsScreen from "../screens/staff/complaints/StaffComplaintsScreen";
import StaffReviewsScreen from "../screens/staff/StaffReviewsScreen";

import type {
    StaffStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<StaffStackParamList>();

export default function StaffNavigator() {
    return (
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
                name="StaffProfileForm"
                component={StaffProfileFormScreen}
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
        </Stack.Navigator>
    );
}
