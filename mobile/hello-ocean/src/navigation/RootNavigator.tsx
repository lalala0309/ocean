import React from "react";
import {
    ActivityIndicator,
    Text,
    View,
} from "react-native";

import {
    USER_ROLES,
    isProviderRole,
} from "../constants/roles";
import {
    useAuth,
} from "../hooks/useAuth";
import AdminNavigator from "./AdminNavigator";
import ProviderNavigator from "./ProviderNavigator";
import PublicNavigator from "./PublicNavigator";
import StaffNavigator from "./StaffNavigator";
import UserNavigator from "./UserNavigator";

export default function RootNavigator() {
    const {
        user,
        isAuthenticated,
        isInitializing,
    } = useAuth();

    if (isInitializing) {
        return (
            <View className="flex-1 items-center justify-center bg-white">
                <ActivityIndicator
                    size="large"
                    color="#2F416D"
                />

                <Text className="mt-3 text-sm font-semibold text-slate-500">
                    Đang khởi tạo Ocean...
                </Text>
            </View>
        );
    }

    if (!isAuthenticated || !user) {
        return <PublicNavigator />;
    }

    if (
        user.role === USER_ROLES.ADMIN
    ) {
        return <AdminNavigator />;
    }

    if (
        user.role === USER_ROLES.STAFF
    ) {
        return <StaffNavigator />;
    }

    if (isProviderRole(user.role)) {
        return <ProviderNavigator />;
    }

    return <UserNavigator />;
}
