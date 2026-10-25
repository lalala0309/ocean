import type { ReactNode } from "react";

import {
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

type ProviderLayoutProps = {
    children: ReactNode;
};

export default function ProviderLayout({
    children,
}: ProviderLayoutProps) {
    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1 bg-background"
            style={{
                backgroundColor: "#2F416D",
            }}
        >
            <StatusBar barStyle="light-content" />

            <KeyboardAvoidingView
                className="flex-1"
                behavior={
                    Platform.OS === "ios"
                        ? "padding"
                        : undefined
                }
            >
                <View className="flex-1 bg-[#F5EFEB]">
                    {children}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
