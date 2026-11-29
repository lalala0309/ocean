import { createNativeStackNavigator } from "@react-navigation/native-stack";
import BookingPageScreen from "../screens/user/BookingPageScreen";
import BookingDetailScreen from "../screens/user/BookingDetailScreen";
import BookingTrackingScreen from "../screens/user/BookingTrackingScreen";
import UserAccountStatusScreen from "../screens/user/UserAccountStatusScreen";
import UserFavoritesScreen from "../screens/user/UserFavoritesScreen";
import UserProfileScreen from "../screens/user/UserProfileScreen";
import UserProviderStoreScreen from "../screens/user/UserProviderStoreScreen";
import UserRefundsScreen from "../screens/user/UserRefundsScreen";
import UserSearchScreen from "../screens/user/UserSearchScreen";
import UserServiceDetailScreen from "../screens/user/UserServiceDetailScreen";
import UserStatisticsScreen from "../screens/user/UserStatisticsScreen";
import UserViolationsScreen from "../screens/user/UserViolationsScreen";
import UserChatRoomScreen from "../screens/user/UserChatRoomScreen";
import UserComplaintsScreen from "../screens/user/UserComplaintsScreen";
import UserSupportScreen from "../screens/user/UserSupportScreen";
import UserHelpDocumentScreen from "../screens/user/UserHelpDocumentScreen";
import UserSettingsScreen from "../screens/user/UserSettingsScreen";
import UserTabNavigator from "./UserTabNavigator";
import type { UserStackParamList } from "./types";

const Stack = createNativeStackNavigator<UserStackParamList>();

export default function UserNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="UserTabs"
            screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: "#FFFFFF" },
            }}
        >
            <Stack.Screen
                name="UserTabs"
                component={UserTabNavigator}
            />
            <Stack.Screen
                name="UserSearch"
                component={UserSearchScreen}
            />
            <Stack.Screen
                name="UserServiceDetail"
                component={UserServiceDetailScreen}
            />
            <Stack.Screen
                name="UserProviderStore"
                component={UserProviderStoreScreen}
            />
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
            <Stack.Screen
                name="UserProfileDetail"
                component={UserProfileScreen}
            />
            <Stack.Screen
                name="UserFavorites"
                component={UserFavoritesScreen}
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
            <Stack.Screen
                name="UserSettings"
                component={UserSettingsScreen}
            />
        </Stack.Navigator>
    );
}
