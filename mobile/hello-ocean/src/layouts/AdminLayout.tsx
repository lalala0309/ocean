import type { ReactNode } from "react";

import {
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";

type AdminLayoutProps = {
    children: ReactNode;
};

export default function AdminLayout({
    children,
}: AdminLayoutProps) {
    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1 bg-background"
            style={{
                backgroundColor: "#F8FAFC",
            }}
        >
            <StatusBar barStyle="dark-content" />

            <KeyboardAvoidingView
                className="flex-1"
                behavior={
                    Platform.OS === "ios"
                        ? "padding"
                        : undefined
                }
            >
                <View className="-mt-2 flex-1 bg-background">
                    {children}
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
