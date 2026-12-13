import { useEffect, useState } from "react";
import {
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from "react-native";
import { ArrowLeft, BookOpen, RefreshCw } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import UserLayout from "../../layouts/UserLayout";
import type { UserStackParamList } from "../../navigation/types";
import { getHelpDocuments, type DocumentSummary } from "../../api/DocumentApi";
import DocumentListItem from "../../components/help/DocumentListItem";
import HelpSkeleton from "../../components/help/HelpSkeleton";
import { NAVY, TEAL } from "../../utils/helpDocumentUtils";

type Props = NativeStackScreenProps<UserStackParamList, "UserSupport">;

export function sortHelpCatalog(data: DocumentSummary[]): DocumentSummary[] {
    if (!Array.isArray(data)) {
        throw new Error("Danh mục tài liệu không hợp lệ.");
    }
    const orderOf = (item: DocumentSummary) => {
        const value = (item as DocumentSummary & { order?: number }).order;
        return value != null && Number.isFinite(Number(value))
            ? Number(value)
            : Number.MAX_SAFE_INTEGER;
    };
    return [...data].sort((a, b) => orderOf(a) - orderOf(b));
}

export default function UserSupportScreen({ navigation }: Props) {
    const [documents, setDocuments] = useState<DocumentSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [revision, setRevision] = useState(0);
    const reload = () => setRevision(v => v + 1);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        setLoading(true);
        setError("");
        getHelpDocuments(controller.signal, revision > 0)
            .then(data => {
                if (active) setDocuments(sortHelpCatalog(data));
            })
            .catch((cause: unknown) => {
                if (active) setError(cause instanceof Error ? cause.message : "Không thể tải danh mục tài liệu.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
            controller.abort();
        };
    }, [revision]);

    return (
        <UserLayout backgroundColor="#F2F4F7" keyboardAvoiding={false}>
            <View className="h-14 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3">
                <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityLabel="Quay lại">
                    <ArrowLeft size={22} color={NAVY} />
                </Pressable>
                <Text className="flex-1 text-[18px] font-semibold text-[#2F416D]">Trung tâm trợ giúp</Text>
                <Pressable disabled={loading} onPress={reload} hitSlop={10} accessibilityLabel="Tải lại">
                    <RefreshCw size={19} color={TEAL} />
                </Pressable>
            </View>
            <ScrollView
                contentContainerStyle={{ padding: 8, paddingBottom: 24, gap: 8 }}
                refreshControl={
                    <RefreshControl refreshing={loading && documents.length > 0} onRefresh={reload} tintColor={TEAL} />
                }
            >
                <View className="flex-row items-center gap-3 rounded-xl bg-[#CBD9E6] p-4">
                    <View className="flex-1">
                        <Text className="text-[21px] font-bold text-[#2F416D]">Ocean Help</Text>
                        <Text className="mt-1 text-[13px] leading-5 text-[#2F416D]">Mọi thông tin bạn cần khi sử dụng Ocean.</Text>
                    </View>
                    <View className="h-14 w-14 items-center justify-center rounded-xl bg-white">
                        <BookOpen size={30} color={TEAL} />
                    </View>
                </View>
                <Text className="px-1 py-1 text-[12px] font-semibold text-[#587C8D]">DANH MỤC TÀI LIỆU</Text>
                {!!error && (
                    <View className="gap-2 rounded-lg bg-white p-4">
                        <Text className="text-[13px] text-[#2F416D]">{error}</Text>
                        <Pressable onPress={reload}>
                            <Text className="font-semibold text-[#587C8D]">Thử lại</Text>
                        </Pressable>
                    </View>
                )}
                {loading && !documents.length ? <HelpSkeleton /> : (
                    <View className="overflow-hidden rounded-lg border border-[#DCE5F1] bg-white">
                        {documents.map((document, index) => (
                            <DocumentListItem
                                key={document.slug}
                                document={document}
                                last={index === documents.length - 1}
                                onPress={() => navigation.navigate("UserHelpDocument", { slug: document.slug })}
                            />
                        ))}
                        {!loading && !error && !documents.length && (
                            <Text className="p-4 text-[#587C8D]">Chưa có tài liệu.</Text>
                        )}
                    </View>
                )}
            </ScrollView>
        </UserLayout>
    );
}
