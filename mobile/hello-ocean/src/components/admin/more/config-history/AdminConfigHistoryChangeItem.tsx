import {
    Text,
    View,
} from "react-native";

type Props = {
    field: string;

    before?: string;

    after?: string;

    showDivider?: boolean;
};

export default function AdminConfigHistoryChangeItem({
    field,
    before,
    after,
    showDivider = true,
}: Props) {
    return (
        <View
            className={`px-4 py-3.5 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-medium text-text">
                {field}
            </Text>

            <View className="mt-2 gap-2">
                {before !==
                    undefined ? (
                    <View className="flex-row gap-2">
                        <Text className="w-[50px] text-[10px] text-text-secondary">
                            Trước
                        </Text>

                        <Text className="flex-1 text-[10px] text-danger">
                            {before}
                        </Text>
                    </View>
                ) : null}

                {after !==
                    undefined ? (
                    <View className="flex-row gap-2">
                        <Text className="w-[50px] text-[10px] text-text-secondary">
                            Sau
                        </Text>

                        <Text className="flex-1 text-[10px] text-success">
                            {after}
                        </Text>
                    </View>
                ) : null}
            </View>
        </View>
    );
}
