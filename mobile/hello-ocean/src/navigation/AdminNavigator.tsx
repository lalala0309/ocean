import {
    createNativeStackNavigator,
} from "@react-navigation/native-stack";

import AdminBusinessRegistrationDetailScreen from "../screens/admin/business-registration/AdminBusinessRegistrationDetailScreen";
import AdminBusinessRegistrationsScreen from "../screens/admin/business-registration/AdminBusinessRegistrationsScreen";
import AdminProviderCategoryServicesScreen from "../screens/admin/providers/AdminProviderCategoryServicesScreen";
import AdminProviderDetailScreen from "../screens/admin/providers/AdminProviderDetailScreen";
import AdminProviderServiceDetailScreen from "../screens/admin/providers/AdminProviderServiceDetailScreen";
import AdminProvidersScreen from "../screens/admin/providers/AdminProvidersScreen";
import AdminUserDetailScreen from "../screens/admin/users/AdminUserDetailScreen";
import AdminUsersScreen from "../screens/admin/users/AdminUsersScreen";
import AdminBottomTabs from "./AdminBottomTabs";
import type {
    AdminStackParamList,
} from "./types";

const Stack =
    createNativeStackNavigator<AdminStackParamList>();

export default function AdminNavigator() {
    return (
        <Stack.Navigator
            initialRouteName="AdminTabs"
            screenOptions={{
                headerShown: false,
                animation:
                    "slide_from_right",
                contentStyle: {
                    backgroundColor:
                        "#F8FAFC",
                },
            }}
        >
            <Stack.Screen
                name="AdminTabs"
                component={
                    AdminBottomTabs
                }
            />

            <Stack.Screen
                name="AdminUsers"
                component={
                    AdminUsersScreen
                }
            />

            <Stack.Screen
                name="AdminUserDetail"
                component={
                    AdminUserDetailScreen
                }
            />

            <Stack.Screen
                name="AdminBusinessRegistrations"
                component={
                    AdminBusinessRegistrationsScreen
                }
            />

            <Stack.Screen
                name="AdminBusinessRegistrationDetail"
                component={
                    AdminBusinessRegistrationDetailScreen
                }
            />

            <Stack.Screen
                name="AdminProviders"
                component={AdminProvidersScreen}
            />

            <Stack.Screen
                name="AdminProviderDetail"
                component={AdminProviderDetailScreen}
            />

            <Stack.Screen
                name="AdminProviderCategoryServices"
                component={
                    AdminProviderCategoryServicesScreen
                }
            />

            <Stack.Screen
                name="AdminProviderServiceDetail"
                component={
                    AdminProviderServiceDetailScreen
                }
            />
        </Stack.Navigator>
    );
}
