import {
    Ionicons,
} from "@expo/vector-icons";
import React from "react";
import {
    Pressable,
    SafeAreaView,
    Text,
    View,
} from "react-native";

import {
    useAuth,
} from "../../hooks/useAuth";

export default function UserHomeScreen() {
    const {
        user,
        logout,
    } = useAuth();

    return (
        <SafeAreaView className="flex-1 bg-white">
            <View className="flex-row items-center justify-between border-b border-slate-100 px-5 py-4">
                <View>
                    <Text className="text-xs font-bold text-[#587C8D]">
                        Ocean
                    </Text>

                    <Text className="mt-1 text-xl font-black text-[#2F416D]">
                        Trang chủ
                    </Text>
                </View>

                <Pressable
                    onPress={logout}
                    className="h-11 w-11 items-center justify-center rounded-2xl bg-slate-100"
                >
                    <Ionicons
                        name="log-out-outline"
                        size={22}
                        color="#2F416D"
                    />
                </Pressable>
            </View>

            <View className="px-5 pt-6">
                <Text className="text-lg font-black text-[#2F416D]">
                    Xin chào,{" "}
                    {user?.fullName ??
                        "Khách hàng"}
                </Text>

                <Text className="mt-2 text-sm text-slate-500">
                    Bạn đã đăng nhập thành công.
                </Text>
            </View>
        </SafeAreaView>
    );
}
