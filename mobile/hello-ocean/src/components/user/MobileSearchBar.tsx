import {
    MapPin,
    Search,
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

type Props = {
    value: string;

    onChangeText: (
        value: string,
    ) => void;

    onSearch: () => void;

    onOpenFilter?: () => void;
};

export default function MobileSearchBar({
    value,
    onChangeText,
    onSearch,
    onOpenFilter,
}: Props) {
    return (
        <View className="bg-[#2F416D] px-4 pb-4 pt-3">
            <View className="flex-row items-center">
                <View className="h-12 flex-1 flex-row items-center rounded-2xl bg-white px-3">
                    <Search
                        size={18}
                        color="#64748B"
                    />

                    <TextInput
                        value={value}
                        onChangeText={
                            onChangeText
                        }
                        onSubmitEditing={
                            onSearch
                        }
                        placeholder="Tìm dịch vụ..."
                        placeholderTextColor="#94A3B8"
                        returnKeyType="search"
                        className="ml-2 flex-1 text-[14px] text-[#172033]"
                    />
                </View>

                <Pressable
                    onPress={
                        onOpenFilter
                    }
                    className="ml-2 h-12 w-12 items-center justify-center rounded-2xl bg-white/15"
                >
                    <SlidersHorizontal
                        size={20}
                        color="#FFFFFF"
                    />
                </Pressable>
            </View>

            <View className="mt-2 flex-row items-center">
                <MapPin
                    size={12}
                    color="#CBD9E6"
                />

                <Text className="ml-1 text-[10px] text-white/70">
                    Có thể lọc theo
                    khu vực, danh mục
                    và mức giá
                </Text>
            </View>
        </View>
    );
}