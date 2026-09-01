import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import axios from "axios";
import * as Location from "expo-location";
import React, {
    useMemo,
    useState,
} from "react";
import {
    Alert,
    Image,
    Linking,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useAuth,
} from "../../hooks/useAuth";
import PublicLayout from "../../layouts/PublicLayout";
import type {
    PublicStackParamList,
} from "../../navigation/types";
import {
    colors,
} from "../../theme/colors";

type Props = NativeStackScreenProps<
    PublicStackParamList,
    "Login"
>;

type LoginLocation = {
    latitude: number;
    longitude: number;
};

export default function LoginScreen({
    navigation,
}: Props) {
    const {
        login,
        isLoggingIn,
    } = useAuth();

    const [email, setEmail] =
        useState("");
    const [password, setPassword] =
        useState("");
    const [
        showPassword,
        setShowPassword,
    ] = useState(false);

    const canSubmit = useMemo(() => {
        return (
            email.trim().length > 0 &&
            password.length > 0
        );
    }, [email, password]);

    const getCurrentLocation =
        async (): Promise<LoginLocation | null> => {
            const servicesEnabled =
                await Location.hasServicesEnabledAsync();

            if (!servicesEnabled) {
                Alert.alert(
                    "Chưa bật dịch vụ định vị",
                    "Vui lòng bật dịch vụ định vị rồi thử lại.",
                    [
                        {
                            text: "Đóng",
                            style: "cancel",
                        },
                        {
                            text: "Mở cài đặt",
                            onPress: () => {
                                void Linking.openSettings();
                            },
                        },
                    ],
                );

                return null;
            }

            const currentPermission =
                await Location.getForegroundPermissionsAsync();

            let permissionStatus =
                currentPermission.status;

            if (
                permissionStatus !==
                Location.PermissionStatus.GRANTED
            ) {
                const requestedPermission =
                    await Location.requestForegroundPermissionsAsync();

                permissionStatus =
                    requestedPermission.status;
            }

            if (
                permissionStatus !==
                Location.PermissionStatus.GRANTED
            ) {
                Alert.alert(
                    "Cần quyền vị trí",
                    "Ocean cần quyền vị trí để đăng nhập. Vui lòng cấp quyền trong phần Cài đặt.",
                    [
                        {
                            text: "Đóng",
                            style: "cancel",
                        },
                        {
                            text: "Mở cài đặt",
                            onPress: () => {
                                void Linking.openSettings();
                            },
                        },
                    ],
                );

                return null;
            }

            const lastKnownLocation =
                await Location.getLastKnownPositionAsync({
                    maxAge: 60_000,
                    requiredAccuracy: 500,
                });

            if (lastKnownLocation) {
                return {
                    latitude:
                        lastKnownLocation
                            .coords
                            .latitude,
                    longitude:
                        lastKnownLocation
                            .coords
                            .longitude,
                };
            }

            const currentLocation =
                await Location.getCurrentPositionAsync({
                    accuracy:
                        Location.Accuracy.Balanced,
                });

            return {
                latitude:
                    currentLocation
                        .coords
                        .latitude,
                longitude:
                    currentLocation
                        .coords
                        .longitude,
            };
        };

    const handleLogin = async () => {
        if (isLoggingIn) {
            return;
        }

        const normalizedEmail =
            email.trim().toLowerCase();

        if (!normalizedEmail) {
            Alert.alert(
                "Thiếu email",
                "Vui lòng nhập email.",
            );
            return;
        }

        if (!password) {
            Alert.alert(
                "Thiếu mật khẩu",
                "Vui lòng nhập mật khẩu.",
            );
            return;
        }

        try {
            const location =
                await getCurrentLocation();

            if (!location) {
                return;
            }

            console.log(
                "Vị trí đăng nhập:",
                location,
            );

            console.log(
                "AUTH LOGIN PAYLOAD:",
                {
                    email:
                        normalizedEmail,
                    latitude:
                        location.latitude,
                    longitude:
                        location.longitude,
                },
            );

            await login({
                email: normalizedEmail,
                password,
                latitude:
                    location.latitude,
                longitude:
                    location.longitude,
            });
        } catch (error: unknown) {
            console.error(
                "========== LOGIN ERROR ==========",
            );

            if (
                axios.isAxiosError(
                    error,
                )
            ) {
                console.error(
                    "MESSAGE:",
                    error.message,
                );
                console.error(
                    "CODE:",
                    error.code,
                );
                console.error(
                    "STATUS:",
                    error.response
                        ?.status,
                );
                console.error(
                    "RESPONSE DATA:",
                    error.response
                        ?.data,
                );
                console.error(
                    "REQUEST URL:",
                    `${error.config
                        ?.baseURL ??
                    ""
                    }${error.config
                        ?.url ??
                    ""
                    }`,
                );

                const status =
                    error.response
                        ?.status;

                if (
                    status === 400 ||
                    status === 401
                ) {
                    Alert.alert(
                        "Đăng nhập thất bại",
                        "Email hoặc mật khẩu không chính xác.",
                    );
                    return;
                }

                if (
                    status === 403
                ) {
                    Alert.alert(
                        "Tài khoản bị hạn chế",
                        "Tài khoản hiện không được phép đăng nhập.",
                    );
                    return;
                }

                if (
                    !error.response
                ) {
                    Alert.alert(
                        "Không thể kết nối",
                        "Không thể kết nối đến máy chủ Ocean. Vui lòng kiểm tra mạng và thử lại.",
                    );
                    return;
                }

                Alert.alert(
                    "Lỗi hệ thống",
                    "Máy chủ đang gặp sự cố. Vui lòng thử lại sau.",
                );
                return;
            }

            if (
                error instanceof Error
            ) {
                console.error(
                    "ERROR NAME:",
                    error.name,
                );
                console.error(
                    "ERROR MESSAGE:",
                    error.message,
                );
                console.error(
                    "ERROR STACK:",
                    error.stack,
                );
            } else {
                console.error(
                    "UNKNOWN ERROR:",
                    error,
                );
            }

            Alert.alert(
                "Lỗi đăng nhập",
                "Đã xảy ra lỗi không xác định. Vui lòng thử lại.",
            );
        }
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
                        if (
                            navigation.canGoBack()
                        ) {
                            navigation.goBack();
                            return;
                        }

                        navigation.navigate(
                            "Home",
                        );
                    }}
                >
                    <Ionicons
                        name="chevron-back"
                        size={22}
                        color={
                            colors.primary
                        }
                    />

                    <Text className="text-sm font-semibold text-primary">
                        Trang chủ
                    </Text>
                </Pressable>

                <View className="mt-[60px] h-[78px] w-[78px] self-center items-center justify-center">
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
                    Đăng nhập để tiếp
                    tục sử dụng Ocean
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
                            onChangeText={
                                setEmail
                            }
                            placeholder="Nhập email"
                            placeholderTextColor="#98A2B3"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="emailAddress"
                            returnKeyType="next"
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
                            onChangeText={
                                setPassword
                            }
                            placeholder="Nhập mật khẩu"
                            placeholderTextColor="#98A2B3"
                            secureTextEntry={
                                !showPassword
                            }
                            autoCapitalize="none"
                            autoCorrect={false}
                            textContentType="password"
                            returnKeyType="done"
                            onSubmitEditing={() => {
                                if (
                                    canSubmit &&
                                    !isLoggingIn
                                ) {
                                    void handleLogin();
                                }
                            }}
                            className="h-full flex-1 text-[15px] text-text"
                        />

                        <Pressable
                            hitSlop={8}
                            className="active:opacity-60"
                            onPress={() =>
                                setShowPassword(
                                    (
                                        current,
                                    ) =>
                                        !current,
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
                            color={
                                colors.teal
                            }
                        />

                        <Text className="text-[13px] text-slate-600">
                            Vị trí sẽ được
                            lấy khi đăng nhập
                        </Text>
                    </View>

                    <Pressable
                        disabled={
                            !canSubmit ||
                            isLoggingIn
                        }
                        className={`mt-[18px] min-h-[54px] items-center justify-center rounded-2xl ${canSubmit &&
                            !isLoggingIn
                            ? "bg-primary active:opacity-80"
                            : "bg-slate-300"
                            }`}
                        onPress={() => {
                            void handleLogin();
                        }}
                    >
                        <Text className="text-[15px] font-extrabold text-white">
                            {isLoggingIn
                                ? "Đang đăng nhập..."
                                : "Đăng nhập"}
                        </Text>
                    </Pressable>

                    <View className="mt-6 flex-row items-center justify-center gap-1.5">
                        <Text className="text-sm text-text-secondary">
                            Chưa có tài
                            khoản?
                        </Text>

                        <Pressable
                            className="active:opacity-70"
                            onPress={() =>
                                navigation.navigate(
                                    "Register",
                                )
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
