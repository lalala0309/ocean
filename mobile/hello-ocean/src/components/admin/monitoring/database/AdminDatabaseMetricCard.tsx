import {
    Text,
    View,
} from "react-native";

type Props = {
    title: string;
    value: string;
    note?: string;
    valueClassName?: string;
};

export default function AdminDatabaseMetricCard({
    title,
    value,
    note,
    valueClassName = "text-text",
}: Props) {
    return (
        <View className="flex-1 rounded-lg border border-border bg-white p-3.5">
            <Text className="text-[9px] font-medium uppercase tracking-wide text-text-secondary">
                {title}
            </Text>

            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className={`mt-2 text-lg font-semibold ${valueClassName}`}
            >
                {value}
            </Text>

            {note && (
                <Text className="mt-1 text-[9px] text-text-secondary">
                    {note}
                </Text>
            )}
        </View>
    );
}
