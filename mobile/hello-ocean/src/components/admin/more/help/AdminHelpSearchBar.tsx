import {
    Search,
} from "lucide-react-native";

import {
    TextInput,
    View,
} from "react-native";

type Props = {
    value: string;

    onChangeText: (
        value: string,
    ) => void;
};

export default function AdminHelpSearchBar({
    value,
    onChangeText,
}: Props) {
    return (
        <View className="flex-row items-center rounded-xl border border-border bg-white px-3">
            <Search
                size={17}
                color="#64748B"
            />

            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder="Tìm hướng dẫn..."
                placeholderTextColor="#94A3B8"
                className="h-11 flex-1 px-3 text-sm text-text"
            />
        </View>
    );
}
