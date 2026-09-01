import { Ionicons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import PublicLayout from "../../layouts/PublicLayout";
import type { PublicStackParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "ForgotPassword"
>;

export default function ForgotPasswordScreen({
    navigation,
}: Props) {
    return (
        <PublicLayout
            navigation={navigation}
            showFooter={false}
            keyboardAvoiding
            contentContainerClassName="flex-grow"
        >
            <View className="flex-1 items-center justify-center px-5 py-10">
                <View className="h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF4F7]">
                    <Ionicons
                        name="key-outline"
                        size={30}
                        color={colors.primary}
                    />
                </View>

                <Text className="mt-5 text-center text-[28px] font-black text-primary">
                    Quên mật khẩu
                </Text>

                <Text className="mt-3 text-center text-sm leading-[22px] text-text-secondary">
                    Chức năng khôi phục mật khẩu đang được hoàn thiện.
                </Text>

                <Pressable
                    className="mt-7 min-h-[52px] w-full items-center justify-center rounded-2xl bg-primary active:opacity-80"
                    onPress={() =>
                        navigation.navigate("Login")
                    }
                >
                    <Text className="text-[15px] font-extrabold text-white">
                        Quay lại đăng nhập
                    </Text>
                </Pressable>
            </View>
        </PublicLayout>
    );
}
