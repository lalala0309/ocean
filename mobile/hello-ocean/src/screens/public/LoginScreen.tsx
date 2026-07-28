import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import React, { useMemo, useState } from "react";
import {
    Alert,
    Image,
    Pressable,
    Text,
    TextInput,
    View
} from "react-native";

import PublicLayout from "../../layouts/PublicLayout";
import type { PublicStackParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "Login"
>;

export default function LoginScreen({
    navigation,
}: Props) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] =
        useState(false);

    const canSubmit = useMemo(() => {
        return (
            email.trim().length > 0 &&
            password.trim().length > 0
        );
    }, [email, password]);

    const handleLogin = () => {
        const normalizedEmail = email.trim();

        if (!normalizedEmail) {
            Alert.alert(
                "Thiếu email",
                "Vui lòng nhập email.",
            );
            return;
        }

        if (!password.trim()) {
            Alert.alert(
                "Thiếu mật khẩu",
                "Vui lòng nhập mật khẩu.",
            );
            return;
        }

        Alert.alert(
            "Ocean",
            `Đăng nhập thử với ${normalizedEmail}`,
        );
    };

    return (
        <PublicLayout
            navigation={navigation}
            showHeader={false}
            showFooter={false}
            keyboardAvoiding
            contentContainerClassName="flex-grow"
        >
            <View className="flex-1 px-6 pb-10 pt-12">
                <Pressable
                    className="self-start flex-row items-center gap-1 active:opacity-70"
                    onPress={() => {
                        if (navigation.canGoBack()) {
                            navigation.goBack();
                            return;
                        }

                        navigation.navigate("Home");
                    }}
                >
                    <Ionicons
                        name="chevron-back"
                        size={22}
                        color={colors.primary}
                    />

                    <Text className="text-sm font-semibold text-primary">
                        Trang chủ
                    </Text>
                </Pressable>

                <View className="mt-[60px] self-center h-[78px] w-[78px] items-center justify-center">
                    <Image
                        source={require("../../assets/images/logo.png")}
                        className="h-[70px] w-[70px]"
                        resizeMode="contain"
                    />
                </View>

                <Text className="text-center text-[32px] font-black text-text">
                    Đăng nhập
                </Text>

                <Text className="mt-2 text-center text-sm text-slate-400">
                    Đăng nhập để tiếp tục sử dụng Ocean
                </Text>

                <View className="mt-9">
                    <Text className="mb-2 text-[13px] font-bold text-slate-700">
                        Email
                    </Text>

                    <View className="h-[54px] flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white px-[15px]">
                        <Ionicons
                            name="mail-outline"
                            size={19}
                            color="#98A2B3"
                        />

                        <TextInput
                            value={email}
                            onChangeText={setEmail}
                            placeholder="Nhập email"
                            placeholderTextColor="#98A2B3"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="emailAddress"
                            className="h-full flex-1 text-[15px] text-text"
                        />
                    </View>

                    <Text className="mb-2 mt-[18px] text-[13px] font-bold text-slate-700">
                        Mật khẩu
                    </Text>

                    <View className="h-[54px] flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white px-[15px]">
                        <Ionicons
                            name="lock-closed-outline"
                            size={19}
                            color="#98A2B3"
                        />

                        <TextInput
                            value={password}
                            onChangeText={setPassword}
                            placeholder="Nhập mật khẩu"
                            placeholderTextColor="#98A2B3"
                            secureTextEntry={!showPassword}
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="password"
                            className="h-full flex-1 text-[15px] text-text"
                        />

                        <Pressable
                            hitSlop={8}
                            className="active:opacity-60"
                            onPress={() =>
                                setShowPassword(
                                    (current) => !current,
                                )
                            }
                        >
                            <Ionicons
                                name={
                                    showPassword
                                        ? "eye-off-outline"
                                        : "eye-outline"
                                }
                                size={20}
                                color="#98A2B3"
                            />
                        </Pressable>
                    </View>

                    <Pressable
                        className="mt-3 self-end active:opacity-70"
                        onPress={() =>
                            navigation.navigate(
                                "ForgotPassword",
                            )
                        }
                    >
                        <Text className="text-[13px] font-bold text-[#456EFF]">
                            Quên mật khẩu?
                        </Text>
                    </Pressable>

                    <View className="mt-[22px] min-h-[52px] flex-row items-center justify-center gap-2 rounded-2xl border border-[#DCE6EB] bg-slate-50 px-[14px]">
                        <Ionicons
                            name="location-outline"
                            size={18}
                            color={colors.teal}
                        />

                        <Text className="text-[13px] text-slate-600">
                            Vị trí sẽ được lấy khi đăng nhập
                        </Text>
                    </View>

                    <Pressable
                        disabled={!canSubmit}
                        className={`mt-[18px] min-h-[54px] items-center justify-center rounded-2xl ${canSubmit
                            ? "bg-primary active:opacity-80"
                            : "bg-slate-300"
                            }`}
                        onPress={handleLogin}
                    >
                        <Text className="text-[15px] font-extrabold text-white">
                            Đăng nhập
                        </Text>
                    </Pressable>

                    <View className="mt-6 flex-row items-center justify-center gap-1.5">
                        <Text className="text-sm text-text-secondary">
                            Chưa có tài khoản?
                        </Text>

                        <Pressable
                            className="active:opacity-70"
                            onPress={() =>
                                navigation.navigate("Register")
                            }
                        >
                            <Text className="text-sm font-extrabold text-[#456EFF]">
                                Đăng ký
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </PublicLayout>
    );
}
