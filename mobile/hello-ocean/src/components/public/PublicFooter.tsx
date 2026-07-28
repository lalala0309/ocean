import React from "react";
import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

type PublicFooterProps = {
    onTermsPress?: () => void;
    onPrivacyPress?: () => void;
};

export default function PublicFooter({
    onTermsPress,
    onPrivacyPress,
}: PublicFooterProps) {
    return (
        <View className="items-center border-t border-sky/40 bg-cream/60 px-5 pb-10 pt-8">
            <View className="flex-row items-center gap-2">
                <Image
                    source={require("../../assets/images/logo.png")}
                    className="h-[42px] w-[42px]"
                    resizeMode="contain"
                />

                <Text className="text-xl font-extrabold text-primary">
                    Ocean
                </Text>
            </View>

            <Text className="mt-4 text-center text-xs leading-[18px] text-text-secondary">
                © 2026 Ocean. Tất cả quyền được bảo lưu.
            </Text>

            <View className="mt-[15px] flex-row items-center gap-[14px]">
                <Pressable
                    onPress={onTermsPress}
                    disabled={!onTermsPress}
                    hitSlop={8}
                    className="active:opacity-70"
                >
                    <Text className="text-[13px] font-semibold text-slate-400">
                        Điều khoản
                    </Text>
                </Pressable>

                <View className="h-1 w-1 rounded-full bg-slate-300" />

                <Pressable
                    onPress={onPrivacyPress}
                    disabled={!onPrivacyPress}
                    hitSlop={8}
                    className="active:opacity-70"
                >
                    <Text className="text-[13px] font-semibold text-slate-400">
                        Bảo mật
                    </Text>
                </Pressable>
            </View>
        </View>
    );
}
