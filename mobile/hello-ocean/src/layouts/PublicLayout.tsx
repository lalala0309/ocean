import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import React, { type ReactNode } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import PublicFooter from "../components/public/PublicFooter";
import PublicHeader from "../components/public/PublicHeader";
import type { PublicStackParamList } from "../navigation/types";

type PublicLayoutProps = {
    navigation: NativeStackNavigationProp<PublicStackParamList>;
    children: ReactNode;

    scroll?: boolean;
    showHeader?: boolean;
    showFooter?: boolean;
    keyboardAvoiding?: boolean;

    className?: string;
    contentContainerClassName?: string;

    onTermsPress?: () => void;
    onPrivacyPress?: () => void;
};

export default function PublicLayout({
    navigation,
    children,

    scroll = true,
    showHeader = true,
    showFooter = true,
    keyboardAvoiding = false,

    className = "",
    contentContainerClassName = "",

    onTermsPress,
    onPrivacyPress,
}: PublicLayoutProps) {
    const footer = showFooter ? (
        <PublicFooter
            onTermsPress={onTermsPress}
            onPrivacyPress={onPrivacyPress}
        />
    ) : null;

    const content = scroll ? (
        <ScrollView
            className={`flex-1 bg-white ${className}`}
            contentContainerClassName={
                contentContainerClassName
            }
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentInsetAdjustmentBehavior="never"
        >
            {children}
            {footer}
        </ScrollView>
    ) : (
        <View className={`flex-1 bg-white ${className}`}>
            <View className="flex-1">
                {children}
            </View>

            {footer}
        </View>
    );

    return (
        <SafeAreaView
            className="flex-1 bg-white"
            edges={["left", "right", "bottom"]}
        >
            {showHeader ? (
                <PublicHeader navigation={navigation} />
            ) : null}

            {keyboardAvoiding ? (
                <KeyboardAvoidingView
                    className="flex-1"
                    behavior={
                        Platform.OS === "ios"
                            ? "padding"
                            : undefined
                    }
                    keyboardVerticalOffset={0}
                >
                    {content}
                </KeyboardAvoidingView>
            ) : (
                content
            )}
        </SafeAreaView>
    );
}
