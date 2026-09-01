import { Ionicons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StatusBar } from "expo-status-bar";
import React, { useState } from "react";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import type { PublicStackParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";
import PublicDrawer from "./PublicDrawer";

type PublicHeaderProps = {
    navigation: NativeStackNavigationProp<PublicStackParamList>;
};

export default function PublicHeader({
    navigation,
}: PublicHeaderProps) {
    const [menuVisible, setMenuVisible] = useState(false);

    return (
        <>
            <StatusBar
                style="light"
                backgroundColor={colors.primary}
                translucent={false}
            />

            <SafeAreaView
                edges={["top"]}
                className="bg-primary"
            >
                <View className="h-16 flex-row items-center justify-between border-b border-white/15 bg-primary px-[18px]">
                    <Pressable
                        className="flex-row items-center gap-2 active:opacity-70"
                        onPress={() =>
                            navigation.navigate("Home")
                        }
                    >
                        <Image
                            source={require("../../assets/images/logo.png")}
                            className="h-10 w-10"
                            resizeMode="contain"
                        />

                        <Text className="text-[21px] font-black text-white">
                            Ocean
                        </Text>
                    </Pressable>

                    <View className="flex-row items-center gap-2">
                        <Pressable
                            className="min-h-10 flex-row items-center gap-1.5 rounded-[13px] border border-white/40 bg-white/10 px-3 active:opacity-70"
                            onPress={() =>
                                navigation.navigate("Login")
                            }
                        >
                            <Ionicons
                                name="person-outline"
                                size={17}
                                color={colors.white}
                            />

                            <Text className="text-[13px] font-bold text-white">
                                Đăng nhập
                            </Text>
                        </Pressable>

                        <Pressable
                            className="h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-white/10 active:opacity-70"
                            onPress={() =>
                                setMenuVisible(true)
                            }
                            hitSlop={6}
                        >
                            <Ionicons
                                name="menu"
                                size={26}
                                color={colors.white}
                            />
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>

            <PublicDrawer
                visible={menuVisible}
                navigation={navigation}
                onClose={() => setMenuVisible(false)}
            />
        </>
    );
}
