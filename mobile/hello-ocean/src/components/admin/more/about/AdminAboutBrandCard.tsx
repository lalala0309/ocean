import {
    Image,
    Text,
    View,
} from "react-native";

type Props = {
    version: string;
};

export default function AdminAboutBrandCard({
    version,
}: Props) {
    return (
        <View className="items-center rounded-2xl border border-border bg-white px-4 py-6">
            <Image
                source={require(
                    "../../../../assets/images/logo.png",
                )}
                className="h-20 w-20"
                resizeMode="contain"
            />

            <Text className="mt-3 text-xl font-semibold text-primary">
                OCEAN
            </Text>

            <Text className="mt-1 text-xs text-text-secondary">
                Sàn cung cấp dịch vụ trực tuyến
            </Text>

            <View className="mt-3 rounded-full bg-sky px-3 py-1.5">
                <Text className="text-[10px] font-medium text-primary">
                    Version {version}
                </Text>
            </View>
        </View>
    );
}
