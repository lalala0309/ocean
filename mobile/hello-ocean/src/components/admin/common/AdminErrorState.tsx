import {
    AlertCircle,
    RefreshCcw,
} from "lucide-react-native";
import {
    Pressable,
    Text,
    View,
} from "react-native";

type AdminErrorStateProps = {
    title?: string;
    description?: string;
    actionLabel?: string;
    onRetry?: () => void;
    compact?: boolean;
};

export default function AdminErrorState({
    title = "Không thể tải dữ liệu",
    description = "Đã xảy ra lỗi trong quá trình tải dữ liệu. Vui lòng thử lại.",
    actionLabel = "Thử lại",
    onRetry,
    compact = false,
}: AdminErrorStateProps) {
    return (
        <View
            className={`items-center justify-center rounded-2xl border border-danger/20 bg-danger/5 px-6 ${compact
                ? "py-6"
                : "py-10"
                }`}
        >
            <View
                className={`items-center justify-center rounded-2xl bg-danger/10 ${compact
                    ? "h-12 w-12"
                    : "h-16 w-16"
                    }`}
            >
                <AlertCircle
                    size={
                        compact
                            ? 23
                            : 30
                    }
                    color="#DC2626"
                    strokeWidth={2}
                />
            </View>

            <Text
                className={`mt-4 text-center font-black text-text ${compact
                    ? "text-base"
                    : "text-lg"
                    }`}
            >
                {title}
            </Text>

            <Text
                className={`mt-2 max-w-[290px] text-center leading-5 text-text-secondary ${compact
                    ? "text-xs"
                    : "text-sm"
                    }`}
            >
                {description}
            </Text>

            {onRetry && (
                <Pressable
                    onPress={onRetry}
                    className="mt-5 flex-row items-center gap-2 rounded-xl bg-primary px-5 py-3 active:opacity-80"
                >
                    <RefreshCcw
                        size={17}
                        color="#FFFFFF"
                    />

                    <Text className="text-sm font-bold text-white">
                        {actionLabel}
                    </Text>
                </Pressable>
            )}
        </View>
    );
}
