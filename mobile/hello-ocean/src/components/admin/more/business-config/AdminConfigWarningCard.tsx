import {
    Text,
    View,
} from "react-native";

type Props = {
    title: string;
    description: string;
};

export default function AdminConfigWarningCard({
    title,
    description,
}: Props) {
    return (
        <View className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <Text className="text-sm font-medium text-amber-800">
                {title}
            </Text>

            <Text className="mt-1.5 text-[10px] leading-5 text-amber-700">
                {description}
            </Text>
        </View>
    );
}
