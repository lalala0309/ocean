import type {
    ReactNode,
} from "react";
import {
    RefreshControl,
    ScrollView,
    View,
} from "react-native";

type AdminScreenContainerProps = {
    children: ReactNode;
    refreshing?: boolean;
    onRefresh?: () => void;
};

export default function AdminScreenContainer({
    children,
    refreshing = false,
    onRefresh,
}: AdminScreenContainerProps) {
    return (
        <ScrollView
            className="flex-1 bg-background"
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
                paddingBottom: 32,
            }}
            refreshControl={
                onRefresh ? (
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor="#2F416D"
                    />
                ) : undefined
            }
        >
            <View className="px-4 py-3">
                {children}
            </View>
        </ScrollView>
    );
}
