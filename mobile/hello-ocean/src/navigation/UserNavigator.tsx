import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View } from "react-native";

import { UserNotificationProvider } from "../contexts/UserNotificationContext";
import ChatNotificationToast from "../components/chat/ChatNotificationToast";

import UserTabNavigator from "./UserTabNavigator";

import UserSearchScreen from "../screens/user/UserSearchScreen";
import UserServiceDetailScreen from "../screens/user/UserServiceDetailScreen";
import UserCategoryServicesScreen from "../screens/user/UserCategoryServicesScreen";
import UserServiceGroupScreen from "../screens/user/UserServiceGroupScreen";
import UserProviderStoreScreen from "../screens/user/UserProviderStoreScreen";
import BookingPageScreen from "../screens/user/BookingPageScreen";
import BookingDetailScreen from "../screens/user/BookingDetailScreen";
import BookingTrackingScreen from "../screens/user/BookingTrackingScreen";
import UserProfileScreen from "../screens/user/UserProfileScreen";
import UserFavoritesScreen from "../screens/user/UserFavoritesScreen";
import UserAccountStatusScreen from "../screens/user/UserAccountStatusScreen";
import UserStatisticsScreen from "../screens/user/UserStatisticsScreen";
import UserViolationsScreen from "../screens/user/UserViolationsScreen";
import UserRefundsScreen from "../screens/user/UserRefundsScreen";
import UserChatRoomScreen from "../screens/user/UserChatRoomScreen";
import UserComplaintsScreen from "../screens/user/UserComplaintsScreen";
import UserSupportScreen from "../screens/user/UserSupportScreen";
import UserHelpDocumentScreen from "../screens/user/UserHelpDocumentScreen";
import UserSettingsScreen from "../screens/user/UserSettingsScreen";

import type { UserStackParamList } from "./types";

const Stack = createNativeStackNavigator<UserStackParamList>();

export default function UserNavigator() {
    return (
        <UserNotificationProvider>
            <View style={{ flex: 1 }}>
                <Stack.Navigator
                    initialRouteName="UserTabs"
                    screenOptions={{
                        headerShown: false,
                        contentStyle: {
                            backgroundColor: "#FFFFFF",
                        },
                    }}
                >
                    {/* Điều hướng chính của khách hàng */}
                    <Stack.Screen
                        name="UserTabs"
                        component={UserTabNavigator}
                    />

                    {/* Tìm kiếm và khám phá dịch vụ */}
                    <Stack.Screen
                        name="UserSearch"
                        component={UserSearchScreen}
                    />

                    <Stack.Screen
                        name="UserServiceDetail"
                        component={UserServiceDetailScreen}
                    />

                    <Stack.Screen
                        name="UserCategoryServices"
                        component={UserCategoryServicesScreen}
                    />

                    <Stack.Screen
                        name="UserServiceGroup"
                        component={UserServiceGroupScreen}
                    />

                    <Stack.Screen
                        name="UserProviderStore"
                        component={UserProviderStoreScreen}
                    />

                    <Stack.Screen
                        name="UserFavorites"
                        component={UserFavoritesScreen}
                    />

                    {/* Đặt dịch vụ và theo dõi đơn */}
                    <Stack.Screen
                        name="UserBookingCreate"
                        component={BookingPageScreen}
                    />

                    <Stack.Screen
                        name="UserBookingDetail"
                        component={BookingDetailScreen}
                    />

                    <Stack.Screen
                        name="UserBookingTracking"
                        component={BookingTrackingScreen}
                    />

                    {/* Thông tin và quản lý tài khoản */}
                    <Stack.Screen
                        name="UserProfileDetail"
                        component={UserProfileScreen}
                    />

                    <Stack.Screen
                        name="UserAccountStatus"
                        component={UserAccountStatusScreen}
                    />

                    <Stack.Screen
                        name="UserStatistics"
                        component={UserStatisticsScreen}
                    />

                    <Stack.Screen
                        name="UserViolations"
                        component={UserViolationsScreen}
                    />

                    <Stack.Screen
                        name="UserRefunds"
                        component={UserRefundsScreen}
                    />

                    {/* Nhắn tin và hỗ trợ khách hàng */}
                    <Stack.Screen
                        name="UserChatRoom"
                        component={UserChatRoomScreen}
                    />

                    <Stack.Screen
                        name="UserComplaints"
                        component={UserComplaintsScreen}
                    />

                    <Stack.Screen
                        name="UserSupport"
                        component={UserSupportScreen}
                    />

                    <Stack.Screen
                        name="UserHelpDocument"
                        component={UserHelpDocumentScreen}
                    />

                    {/* Cài đặt ứng dụng */}
                    <Stack.Screen
                        name="UserSettings"
                        component={UserSettingsScreen}
                    />
                </Stack.Navigator>

                <ChatNotificationToast />
            </View>
        </UserNotificationProvider>
    );
}