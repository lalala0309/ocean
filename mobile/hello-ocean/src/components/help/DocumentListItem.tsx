import { Pressable, Text, View } from "react-native";
import { ChevronRight } from "lucide-react-native";
import type {
    DocumentSummary,
} from "../../api/DocumentApi";

import {
    getDocumentIcon,
    TEAL,
} from "../../utils/helpDocumentUtils";

interface Props {
    document: DocumentSummary;
    onPress: () => void;
    last?: boolean;
}

export default function DocumentListItem({ document, onPress, last }: Props) {
    const Icon = getDocumentIcon(document.slug);
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            className={`flex-row items-center gap-3 px-3 py-3.5 active:bg-[#EDF2F6] ${last ? "" : "border-b border-slate-100"}`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-lg bg-[#EDF2F6]">
                <Icon size={21} color={TEAL} />
            </View>
            <View className="min-w-0 flex-1">
                <Text className="text-[14px] font-semibold text-[#2F416D]">
                    {document.title}
                </Text>
                <Text className="mt-1 text-[12px] leading-[18px] text-[#64748B]">
                    {document.description}
                </Text>
            </View>
            <ChevronRight size={16} color={TEAL} />
        </Pressable>
    );
}
