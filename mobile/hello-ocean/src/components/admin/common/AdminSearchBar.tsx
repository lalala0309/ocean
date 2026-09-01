import {
    Search,
    X,
} from "lucide-react-native";
import {
    Pressable,
    TextInput,
    View,
} from "react-native";

type Props = {
    value: string;
    placeholder?: string;
    onChangeText: (text: string) => void;
    onClear?: () => void;
};

export default function AdminSearchBar({
    value,
    placeholder = "Tìm kiếm...",
    onChangeText,
    onClear,
}: Props) {
    return (
        <View className="mb-5 flex-row items-center rounded-xl border border-border bg-white px-4 py-3">

            <Search
                size={20}
                color="#64748B"
            />

            <TextInput
                className="ml-3 flex-1 text-[15px] text-text"
                placeholder={placeholder}
                placeholderTextColor="#94A3B8"
                value={value}
                onChangeText={onChangeText}
            />

            {value.length > 0 && (
                <Pressable
                    onPress={onClear}
                    hitSlop={8}
                >
                    <X
                        size={18}
                        color="#64748B"
                    />
                </Pressable>
            )}
        </View>
    );
}
