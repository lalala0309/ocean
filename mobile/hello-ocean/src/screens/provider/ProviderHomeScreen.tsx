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

export default function ProviderHomeScreen() {
    const {
        user,
        logout,
    } = useAuth();

    return (
        <SafeAreaView className="flex-1 bg-[#F5EFEB]">
            <View className="flex-row items-center justify-between bg-[#2F416D] px-5 py-4">
                <View>
                    <Text className="text-xs font-bold text-[#C8D9E6]">
                        Provider Center
                    </Text>

                    <Text className="mt-1 text-xl font-black text-white">
                        Ocean
                    </Text>
                </View>

                <Pressable
                    onPress={logout}
                    className="h-11 w-11 items-center justify-center rounded-2xl bg-white/10"
                >
                    <Ionicons
                        name="log-out-outline"
                        size={22}
                        color="#FFFFFF"
                    />
                </Pressable>
            </View>

            <View className="px-5 pt-6">
                <Text className="text-2xl font-black text-[#2F416D]">
                    Trang tổng quan
                </Text>

                <Text className="mt-2 text-sm text-[#587C8D]">
                    Xin chào,{" "}
                    {user?.fullName ??
                        "Nhà cung cấp"}
                </Text>

                <Text className="mt-1 text-xs text-slate-400">
                    {user?.role}
                </Text>
            </View>
        </SafeAreaView>
    );
}
