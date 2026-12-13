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
import { Pressable } from "react-native";
import ProviderNavigator from "./ProviderNavigator";
import PublicNavigator from "./PublicNavigator";
import StaffNavigator from "./StaffNavigator";
import UserNavigator from "./UserNavigator";

export default function RootNavigator() {
    const {
        user,
        isAuthenticated,
        isInitializing,
        logout,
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
        return (
            <View className="flex-1 items-center justify-center bg-white px-6">
                <Text className="text-lg font-bold text-[#2F416D]">Quản trị trên Ocean Web</Text>
                <Text className="mt-3 text-center text-slate-500">Ứng dụng Mobile dành cho khách hàng, nhà cung cấp và nhân viên.</Text>
                <Pressable onPress={() => void logout()} className="mt-6 rounded-xl bg-[#2F416D] px-6 py-3">
                    <Text className="font-semibold text-white">Đăng xuất</Text>
                </Pressable>
            </View>
        );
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
