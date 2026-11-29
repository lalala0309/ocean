import { View } from "react-native";

export default function HelpSkeleton({ article = false }: { article?: boolean }) {
    return (
        <View className="gap-3 rounded-lg bg-white p-4" accessibilityLabel="Đang tải tài liệu">
            {Array.from({ length: article ? 12 : 7 }, (_, index) => (
                <View key={index} className="flex-row items-center gap-3 py-2">
                    {!article && <View className="h-10 w-10 rounded-lg bg-[#E8EFF4]" />}
                    <View className="flex-1 gap-2">
                        <View className="h-3 rounded bg-[#CBD9E6]" style={{ width: index % 2 ? "65%" : "90%" }} />
                        <View className="h-2 rounded bg-[#E8EFF4]" style={{ width: "78%" }} />
                    </View>
                </View>
            ))}
        </View>
    );
}
