import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    Pressable,
    Text,
    View,
} from "react-native";

import { colors } from "../../theme/colors";

type PublicMenuItemProps = {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
};

export default function PublicMenuItem({
    icon,
    label,
    onPress,
}: PublicMenuItemProps) {
    return (
        <Pressable
            className="min-h-[58px] flex-row items-center gap-3 rounded-[15px] px-3 active:bg-slate-100"
            onPress={onPress}
        >
            <View className="h-[38px] w-[38px] items-center justify-center rounded-xl bg-[#EEF4F7]">
                <Ionicons
                    name={icon}
                    size={20}
                    color={colors.primary}
                />
            </View>

            <Text className="flex-1 text-[15px] font-bold text-slate-700">
                {label}
            </Text>

            <Ionicons
                name="chevron-forward"
                size={18}
                color="#94A3B8"
            />
        </Pressable>
    );
}
