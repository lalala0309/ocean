import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, List, RefreshCw } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import UserLayout from "../../layouts/UserLayout";
import type { UserStackParamList } from "../../navigation/types";
import { getHelpDocument, getHelpDocuments, type DocumentDetail, type DocumentSummary } from "../../api/DocumentApi";
import { NAVY, TEAL, parseHelpDocument, parseHelpLink } from "../../utils/helpDocumentUtils";
import MarkdownContent from "../../components/help/MarkdownContent";
import DocumentTocSheet from "../../components/help/DocumentTocSheet";
import HelpSkeleton from "../../components/help/HelpSkeleton";

type Props = NativeStackScreenProps<UserStackParamList, "UserHelpDocument">;

export default function UserHelpDocumentScreen({ navigation, route }: Props) {
    const { slug, sectionId } = route.params;
    const [document, setDocument] = useState<DocumentDetail | null>(null);
    const [catalog, setCatalog] = useState<DocumentSummary[]>([]);
    const [error, setError] = useState("");
    const [revision, setRevision] = useState(0);
    const [sheet, setSheet] = useState(false);
    const [tocOpen, setTocOpen] = useState(true);
    const [activeId, setActiveId] = useState<string>();
    const scroll = useRef<ScrollView>(null);
    const offsets = useRef<Record<string, number>>({});
    const pending = useRef<string | undefined>(sectionId);
    const frame = useRef<number | undefined>(undefined);
    const current = document?.slug === slug ? document : null;
    const parsed = useMemo(() => parseHelpDocument(current?.content ?? ""), [current]);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        getHelpDocuments(controller.signal).then((data) => {
            if (active) setCatalog(data);
        }).catch(() => { /* Article remains usable without catalog. */ });
        return () => { active = false; controller.abort(); };
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;
        setDocument(null);
        setError("");
        setSheet(false);
        setTocOpen(true);
        offsets.current = {};
        setActiveId(undefined);
        scroll.current?.scrollTo({ y: 0, animated: false });
        getHelpDocument(slug, controller.signal, revision > 0)
            .then((data) => { if (active) setDocument(data); })
            .catch((cause: unknown) => {
                if (active) setError(cause instanceof Error ? cause.message : "Không thể tải tài liệu.");
            });
        return () => { active = false; controller.abort(); };
    }, [slug, revision]);

    const jump = useCallback((id: string) => {
        pending.current = id;
        const y = offsets.current[id];
        if (y === undefined) return;
        if (frame.current !== undefined) cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            scroll.current?.scrollTo({ y: Math.max(0, offsets.current[id] - 10), animated: false });
            pending.current = undefined;
            setActiveId(id);
        });
    }, []);

    useEffect(() => {
        pending.current = sectionId;
        if (sectionId) jump(sectionId);
        else scroll.current?.scrollTo({ y: 0, animated: false });
        return () => {
            if (frame.current !== undefined) cancelAnimationFrame(frame.current);
        };
    }, [slug, sectionId, revision, jump]);

    function openDocument(nextSlug: string, nextSection?: string) {
        if (nextSlug === slug) {
            if (nextSection) jump(nextSection);
            else scroll.current?.scrollTo({ y: 0, animated: false });
            return;
        }
        navigation.push("UserHelpDocument", { slug: nextSlug, sectionId: nextSection });
    }

    function onLinkPress(url: string) {
        const link = parseHelpLink(url, slug);
        if (link) {
            openDocument(link.slug, link.sectionId);
            return;
        }
        if (url === "/user/profile?section=complaint") navigation.navigate("UserComplaints");
        else if (url === "/user/profile?section=refund") navigation.navigate("UserRefunds");
        else if (url === "/user/profile?section=settings") navigation.navigate("UserSettings");
        else if (/^https?:\/\//i.test(url)) {
            Linking.openURL(url).catch(() => Alert.alert("Thông báo", "Không thể mở liên kết."));
        } else Alert.alert("Thông báo", "Liên kết này chưa được hỗ trợ trên ứng dụng.");
    }

    const index = catalog.findIndex((item) => item.slug === slug);
    const previous = index > 0 ? catalog[index - 1] : undefined;
    const next = index >= 0 ? catalog[index + 1] : undefined;

    return (
        <UserLayout backgroundColor="#FFFFFF" keyboardAvoiding={false}>
            <View className="h-14 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3">
                <Pressable onPress={() => navigation.goBack()} hitSlop={10} accessibilityLabel="Quay lại">
                    <ArrowLeft size={22} color={NAVY} />
                </Pressable>
                <Text className="flex-1 text-[17px] font-semibold text-[#2F416D]">Chi tiết tài liệu</Text>
                <Pressable onPress={() => setRevision((v) => v + 1)} hitSlop={8} accessibilityLabel="Tải lại">
                    <RefreshCw size={19} color={TEAL} />
                </Pressable>
                <Pressable disabled={!parsed.sections.length} onPress={() => setSheet(true)} hitSlop={8} accessibilityLabel="Mở mục lục">
                    <List size={23} color={TEAL} />
                </Pressable>
            </View>
            <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 32 }}>
                {!current ? (
                    error ? (
                        <View className="gap-3 p-4">
                            <Text className="text-[#2F416D]">{error}</Text>
                            <Pressable onPress={() => setRevision((v) => v + 1)} className="items-center rounded-lg bg-[#587C8D] p-3">
                                <Text className="font-semibold text-white">Thử lại</Text>
                            </Pressable>
                        </View>
                    ) : <HelpSkeleton article />
                ) : (
                    <>
                        <View className="px-4 pb-3 pt-5">
                            <Text className="text-[12px] font-medium text-[#587C8D]">Tài liệu Ocean</Text>
                            <Text className="mt-2 text-[24px] font-bold leading-8 text-[#2F416D]">{current.title}</Text>
                            <Text className="mt-2 text-[13px] leading-5 text-[#587C8D]">{current.description}</Text>
                            {!!current.version && <Text className="mb-4 mt-2 text-[11px] text-[#64748B]">Phiên bản {current.version}</Text>}
                            <View className="mb-4 border-t border-slate-200" />
                            <MarkdownContent content={parsed.introduction} onLinkPress={onLinkPress} />
                            {!!parsed.sections.length && (
                                <View className="mt-3 rounded-lg bg-[#F5EFEB] p-3">
                                    <Pressable onPress={() => setTocOpen((v) => !v)} className="flex-row items-center gap-2" accessibilityState={{ expanded: tocOpen }}>
                                        <List size={18} color={TEAL} />
                                        <Text className="flex-1 text-[14px] font-semibold text-[#2F416D]">Mục lục</Text>
                                        <ChevronDown size={17} color={TEAL} style={{ transform: [{ rotate: tocOpen ? "180deg" : "0deg" }] }} />
                                    </Pressable>
                                    {tocOpen && parsed.sections.map((section) => (
                                        <Pressable key={section.id} onPress={() => jump(section.id)} className="mt-2 flex-row items-center gap-1 py-1">
                                            <ChevronRight size={13} color={TEAL} />
                                            <Text className="flex-1 text-[13px] leading-5 text-[#587C8D]">{section.title}</Text>
                                        </Pressable>
                                    ))}
                                </View>
                            )}
                        </View>
                        {parsed.sections.map((section) => (
                            <View
                                key={`${slug}-${section.id}`}
                                className="px-4 py-3"
                                onLayout={(event) => {
                                    offsets.current[section.id] = event.nativeEvent.layout.y;
                                    if (pending.current === section.id) jump(section.id);
                                }}
                            >
                                <Text className="mb-3 text-[18px] font-semibold leading-7 text-[#2F416D]">{section.title}</Text>
                                <MarkdownContent content={section.content} onLinkPress={onLinkPress} />
                            </View>
                        ))}
                        <View className="mx-4 mt-4 flex-row gap-2 border-t border-slate-200 pt-4">
                            {previous && (
                                <Pressable onPress={() => openDocument(previous.slug)} className="flex-1 flex-row items-center gap-1 rounded-lg border border-[#CBD9E6] p-3">
                                    <ChevronLeft size={17} color={TEAL} />
                                    <View className="flex-1">
                                        <Text className="text-[11px] text-[#587C8D]">Tài liệu trước</Text>
                                        <Text className="mt-1 text-[13px] font-semibold text-[#2F416D]">{previous.title}</Text>
                                    </View>
                                </Pressable>
                            )}
                            {next && (
                                <Pressable onPress={() => openDocument(next.slug)} className="flex-1 flex-row items-center gap-1 rounded-lg border border-[#CBD9E6] p-3">
                                    <View className="flex-1">
                                        <Text className="text-right text-[11px] text-[#587C8D]">Tiếp theo</Text>
                                        <Text className="mt-1 text-right text-[13px] font-semibold text-[#2F416D]">{next.title}</Text>
                                    </View>
                                    <ChevronRight size={17} color={TEAL} />
                                </Pressable>
                            )}
                        </View>
                    </>
                )}
            </ScrollView>
            <DocumentTocSheet
                visible={sheet}
                title={current?.title ?? ""}
                sections={parsed.sections}
                activeId={activeId}
                onClose={() => setSheet(false)}
                onSelect={(id) => { setSheet(false); jump(id); }}
            />
        </UserLayout>
    );
}
