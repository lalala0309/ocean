import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, ChevronRight, X } from "lucide-react-native";
import { TEAL, type HelpSection } from "../../utils/helpDocumentUtils";

interface Props {
    visible: boolean;
    title: string;
    sections: HelpSection[];
    activeId?: string;
    onClose: () => void;
    onSelect: (id: string) => void;
}

export default function DocumentTocSheet({ visible, title, sections, activeId, onClose, onSelect }: Props) {
    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <View className="flex-1 justify-end bg-black/40">
                <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Đóng mục lục" />
                <SafeAreaView edges={["bottom"]} className="max-h-[75%] rounded-t-2xl bg-white">
                    <View className="items-center pt-2">
                        <View className="h-1 w-9 rounded-full bg-[#CBD9E6]" />
                    </View>
                    <View className="flex-row items-center border-b border-slate-100 px-4 py-3">
                        <View className="flex-1">
                            <Text className="text-[18px] font-semibold text-[#2F416D]">Mục lục</Text>
                            <Text className="mt-1 text-[12px] text-[#587C8D]">{title}</Text>
                        </View>
                        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Đóng">
                            <X size={22} color={TEAL} />
                        </Pressable>
                    </View>
                    <ScrollView contentContainerStyle={{ padding: 12 }}>
                        {sections.map((section) => (
                            <Pressable
                                key={section.id}
                                onPress={() => onSelect(section.id)}
                                className={`mb-1 flex-row items-center gap-2 rounded-lg px-3 py-3 ${activeId === section.id ? "bg-[#E8EFF4]" : "bg-white"}`}
                            >
                                <Text className="flex-1 text-[14px] leading-5 text-[#2F416D]">{section.title}</Text>
                                {activeId === section.id ? <Check size={17} color={TEAL} /> : <ChevronRight size={15} color={TEAL} />}
                            </Pressable>
                        ))}
                    </ScrollView>
                </SafeAreaView>
            </View>
        </Modal>
    );
}
