import {
    Text,
    View,
} from "react-native";

type Props = {
    index: number;

    title: string;

    description: string;
};

export default function AdminHelpStepItem({
    index,
    title,
    description,
}: Props) {
    return (
        <View className="flex-row gap-3 py-3">
            <View className="h-7 w-7 items-center justify-center rounded-full bg-sky">
                <Text className="text-[10px] font-semibold text-primary">
                    {index}
                </Text>
            </View>

            <View className="flex-1">
                <Text className="text-sm font-medium text-text">
                    {title}
                </Text>

                <Text className="mt-1 text-[10px] leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </View>
    );
}
