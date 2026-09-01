import {
    ActivityIndicator,
    Text,
    View,
} from "react-native";

type AdminLoadingProps = {
    message?: string;
    compact?: boolean;
    fullScreen?: boolean;
};

export default function AdminLoading({
    message = "Đang tải dữ liệu...",
    compact = false,
    fullScreen = false,
}: AdminLoadingProps) {
    return (
        <View
            className={`items-center justify-center ${fullScreen
                ? "flex-1 bg-background"
                : compact
                    ? "py-6"
                    : "rounded-2xl border border-border bg-white px-6 py-10"
                }`}
        >
            <ActivityIndicator
                size={
                    compact
                        ? "small"
                        : "large"
                }
                color="#2F416D"
            />

            <Text
                className={`text-center font-semibold text-text-secondary ${compact
                    ? "mt-3 text-xs"
                    : "mt-4 text-sm"
                    }`}
            >
                {message}
            </Text>
        </View>
    );
}
