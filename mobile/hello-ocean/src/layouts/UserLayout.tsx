import type {
    ReactNode,
} from "react";

import {
    KeyboardAvoidingView,
    Platform,
    StatusBar,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

type UserLayoutProps = {
    children: ReactNode;

    backgroundColor?: string;

    keyboardAvoiding?: boolean;
};

export default function UserLayout({
    children,
    backgroundColor = "#F8FAFC",
    keyboardAvoiding = true,
}: UserLayoutProps) {
    const content = (
        <View
            className="flex-1"
            style={{
                backgroundColor,
            }}
        >
            {children}
        </View>
    );

    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1"
            style={{
                backgroundColor,
            }}
        >
            <StatusBar
                barStyle="dark-content"
                backgroundColor={
                    backgroundColor
                }
            />

            {keyboardAvoiding ? (
                <KeyboardAvoidingView
                    className="flex-1"
                    behavior={
                        Platform.OS ===
                        "ios"
                            ? "padding"
                            : undefined
                    }
                >
                    {content}
                </KeyboardAvoidingView>
            ) : (
                content
            )}
        </SafeAreaView>
    );
}