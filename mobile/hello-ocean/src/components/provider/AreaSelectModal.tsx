import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    Check,
    Search,
    X,
} from "lucide-react-native";

// =====================================================
// HỘP CHỌN TỈNH / XÃ (dùng chung)
// - Chọn một (multiple = false): bấm là chọn rồi đóng.
// - Chọn nhiều (multiple = true): bấm để bật/tắt, bấm "Xong" để đóng.
// =====================================================

export type AreaOption = {
    code: string | number;
    name: string;
};

type Props = {
    visible: boolean;
    title: string;
    options: AreaOption[];
    loading?: boolean;
    multiple?: boolean;
    selectedCodes: string[];
    onSelect: (code: string) => void;
    onClose: () => void;
};

export default function AreaSelectModal({
    visible,
    title,
    options,
    loading = false,
    multiple = false,
    selectedCodes,
    onSelect,
    onClose,
}: Props) {
    const [keyword, setKeyword] = useState("");

    // Mở lại hộp thì xóa ô tìm.
    useEffect(() => {
        if (visible) setKeyword("");
    }, [visible]);

    const filtered = useMemo(() => {
        const text = keyword.trim().toLocaleLowerCase("vi");

        if (!text) return options;

        return options.filter((item) =>
            (item.name || "").toLocaleLowerCase("vi").includes(text),
        );
    }, [options, keyword]);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end bg-black/40">
                <View
                    className="rounded-t-3xl bg-white"
                    style={{ height: "75%" }}
                >
                    {/* ĐẦU HỘP */}
                    <View className="flex-row items-center border-b border-[#EDF2F5] px-4 py-3">
                        <Text className="flex-1 text-[15px] font-bold text-[#2F416D]">
                            {title}
                        </Text>

                        {multiple && (
                            <Text className="mr-3 text-[11px] text-[#587C8D]">
                                Đã chọn {selectedCodes.length}
                            </Text>
                        )}

                        <Pressable
                            onPress={onClose}
                            className="h-9 w-9 items-center justify-center rounded-xl bg-[#F1F5F9]"
                            accessibilityLabel="Đóng"
                        >
                            <X size={18} color="#587C8D" />
                        </Pressable>
                    </View>

                    {/* Ô TÌM */}
                    <View className="mx-4 my-3 flex-row items-center rounded-xl border border-[#D9E6F2] px-3">
                        <Search size={16} color="#8196A0" />

                        <TextInput
                            value={keyword}
                            onChangeText={setKeyword}
                            placeholder="Tìm theo tên..."
                            placeholderTextColor="#94A3B8"
                            className="ml-2 h-10 flex-1 text-[13px] text-[#2F416D]"
                        />
                    </View>

                    {loading ? (
                        <View className="flex-1 items-center justify-center">
                            <ActivityIndicator size="small" color="#2F416D" />

                            <Text className="mt-2 text-[11px] text-[#587C8D]">
                                Đang tải danh sách...
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            data={filtered}
                            keyExtractor={(item) => String(item.code)}
                            keyboardShouldPersistTaps="handled"
                            initialNumToRender={30}
                            ListEmptyComponent={
                                <Text className="p-6 text-center text-[12px] text-[#8196A0]">
                                    Không tìm thấy kết quả.
                                </Text>
                            }
                            renderItem={({ item }) => {
                                const code = String(item.code);
                                const selected = selectedCodes.includes(code);

                                return (
                                    <Pressable
                                        onPress={() => onSelect(code)}
                                        className="flex-row items-center border-b border-[#F1F5F9] px-4 py-3 active:bg-slate-50"
                                    >
                                        <Text
                                            className="flex-1 text-[13px]"
                                            style={{
                                                color: selected ? "#2F416D" : "#475569",
                                                fontWeight: selected ? "700" : "400",
                                            }}
                                        >
                                            {item.name}
                                        </Text>

                                        {multiple ? (
                                            <View
                                                className="h-5 w-5 items-center justify-center rounded-md border"
                                                style={{
                                                    borderColor: selected ? "#2F416D" : "#CBD5E1",
                                                    backgroundColor: selected ? "#2F416D" : "#FFFFFF",
                                                }}
                                            >
                                                {selected && <Check size={13} color="#FFFFFF" />}
                                            </View>
                                        ) : (
                                            selected && <Check size={17} color="#2F416D" />
                                        )}
                                    </Pressable>
                                );
                            }}
                        />
                    )}

                    {multiple && (
                        <View className="border-t border-[#EDF2F5] px-4 pb-6 pt-3">
                            <Pressable
                                onPress={onClose}
                                className="h-11 items-center justify-center rounded-xl bg-[#2F416D]"
                            >
                                <Text className="text-[13px] font-bold text-white">
                                    Xong
                                </Text>
                            </Pressable>
                        </View>
                    )}
                </View>
            </View>
        </Modal>
    );
}
