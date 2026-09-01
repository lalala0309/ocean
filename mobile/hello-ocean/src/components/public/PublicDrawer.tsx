import { Ionicons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React from "react";
import {
    Image,
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type {
    PublicRouteName,
    PublicStackParamList,
} from "../../navigation/types";
import { colors } from "../../theme/colors";
import PublicMenuItem from "./PublicMenuItem";

type PublicDrawerProps = {
    visible: boolean;
    navigation: NativeStackNavigationProp<PublicStackParamList>;
    onClose: () => void;
};

export default function PublicDrawer({
    visible,
    navigation,
    onClose,
}: PublicDrawerProps) {
    const insets = useSafeAreaInsets();

    const navigateTo = (screen: PublicRouteName) => {
        onClose();
        navigation.navigate(screen);
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 items-end bg-slate-950/45">
                <Pressable
                    className="absolute inset-0"
                    onPress={onClose}
                />

                <View
                    className="h-full w-[84%] max-w-[360px] bg-white"
                    style={{
                        paddingTop: insets.top,
                        paddingBottom: Math.max(
                            insets.bottom,
                            18,
                        ),
                    }}
                >
                    <View className="flex-1 bg-white px-5 pt-2.5">
                        <View className="min-h-[60px] flex-row items-center justify-between border-b border-slate-200 pb-[14px]">
                            <Pressable
                                className="flex-row items-center gap-2 active:opacity-70"
                                onPress={() =>
                                    navigateTo("Home")
                                }
                            >
                                <Image
                                    source={require("../../assets/images/logo.png")}
                                    className="h-10 w-10"
                                    resizeMode="contain"
                                />

                                <Text className="text-[21px] font-black text-primary">
                                    Ocean
                                </Text>
                            </Pressable>

                            <Pressable
                                className="h-10 w-10 items-center justify-center rounded-xl bg-slate-100 active:opacity-70"
                                onPress={onClose}
                                hitSlop={8}
                            >
                                <Ionicons
                                    name="close"
                                    size={24}
                                    color={colors.primary}
                                />
                            </Pressable>
                        </View>

                        <View className="mt-[22px] gap-2">
                            <PublicMenuItem
                                icon="home-outline"
                                label="Trang chủ"
                                onPress={() =>
                                    navigateTo("Home")
                                }
                            />

                            <PublicMenuItem
                                icon="search-outline"
                                label="Tìm kiếm dịch vụ"
                                onPress={() =>
                                    navigateTo("Search")
                                }
                            />

                            <PublicMenuItem
                                icon="grid-outline"
                                label="Danh mục dịch vụ"
                                onPress={() =>
                                    navigateTo(
                                        "ServiceCatalog",
                                    )
                                }
                            />

                            <PublicMenuItem
                                icon="briefcase-outline"
                                label="Đăng ký kinh doanh"
                                onPress={() =>
                                    navigateTo(
                                        "ServiceRegistration",
                                    )
                                }
                            />
                        </View>

                        <View className="mt-auto gap-[11px] pt-6">
                            <Pressable
                                className="min-h-[51px] items-center justify-center rounded-[15px] border-[1.5px] border-primary bg-white active:opacity-70"
                                onPress={() =>
                                    navigateTo("Login")
                                }
                            >
                                <Text className="text-[15px] font-extrabold text-primary">
                                    Đăng nhập
                                </Text>
                            </Pressable>

                            <Pressable
                                className="min-h-[51px] items-center justify-center rounded-[15px] bg-primary active:opacity-70"
                                onPress={() =>
                                    navigateTo("Register")
                                }
                            >
                                <Text className="text-[15px] font-extrabold text-white">
                                    Tạo tài khoản
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </View>
        </Modal>
    );
}
