import React, { useEffect, useRef, useState, } from "react";
import { Animated, Modal, Pressable, ScrollView, Text, View, } from "react-native";
import { AlertCircle, Check, FileText, ShieldCheck, X, } from "lucide-react-native";
import { SafeAreaView, } from "react-native-safe-area-context";
import type { BookingTerms, } from "../../api/BookingTermsApi";
// =====================================================
// TYPES
// =====================================================
type Props = {
    open: boolean;
    terms?: BookingTerms | null;
    loading?: boolean;
    error?: string | null;
    accepted?: boolean;
    onClose: () => void;
    onAgree: () => void;
    onRetry?: () => void;
};
// =====================================================
// SKELETON LOADING
// =====================================================
function TermsSkeleton() {
    const opacity = useRef(new Animated.Value(0.45)).current;
    useEffect(() => {
        const animation = Animated.loop(Animated.sequence([
            Animated.timing(opacity, {
                toValue: 1,
                duration: 700,
                useNativeDriver: true,
            }),
            Animated.timing(opacity, {
                toValue: 0.45,
                duration: 700,
                useNativeDriver: true,
            }),
        ]));
        animation.start();
        return () => {
            animation.stop();
        };
    }, [opacity]);
    return (<Animated.View style={{ opacity }}>
            {Array.from({ length: 5 }).map((_, index) => (<View key={index} className="mb-5">
                        <View className="mb-3 h-3 w-[45%] rounded bg-slate-200"/>

                        <View className="mb-2 h-2.5 w-full rounded bg-slate-200"/>

                        <View className="mb-2 h-2.5 w-full rounded bg-slate-200"/>

                        <View className="mb-2 h-2.5 w-[90%] rounded bg-slate-200"/>

                        <View className="h-2.5 w-[65%] rounded bg-slate-200"/>
                    </View>))}
        </Animated.View>);
}
// =====================================================
// BOOKING TERMS MODAL
// =====================================================
export default function BookingTermsModal(props: Props) {
    if (!props.open)
        return null;
    return <TermsModalContent
        key={JSON.stringify([props.terms?.type, props.terms?.version, props.terms?.content, props.loading, props.error])}
        {...props}
    />;
}
function TermsModalContent({ open, terms = null, loading = false, error = null, accepted = false, onClose, onAgree, onRetry, }: Props) {
    const [readToEnd, setReadToEnd] = useState(false);
    const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
    const viewport = useRef(0);
    const contentHeight = useRef(0);
    const ready = open && !loading && !error && !!terms?.content;
    const checkEnd = (offset = 0) => {
        if (ready && viewport.current > 0 && contentHeight.current > 0 && offset + viewport.current >= contentHeight.current - 12)
            setReadToEnd(true);
    };
    const hasValidTerms = terms?.type === "BOOKING_NOW" &&
        Boolean(terms?.version?.trim()) &&
        Boolean(terms?.content?.trim());
    const canAgree = !loading &&
        !error &&
        hasValidTerms && readToEnd;
    const handleAgree = () => {
        if (!canAgree)
            return;
        if (accepted)
            onClose();
        else
            onAgree();
    };
    return (<Modal
            visible={open}
            transparent
            animationType="slide"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <View className="flex-1 justify-end bg-black/40">

                {/* BACKDROP */}

                <Pressable
                className="absolute inset-0"
                onPress={onClose}
                accessibilityLabel="Đóng điều khoản"
            />

                {/* MODAL */}

                <SafeAreaView
                    edges={["bottom"]}
                    className="h-[86%] overflow-hidden rounded-t-2xl bg-white"
                >

                    {/* HANDLE */}

                    <View className="items-center pb-1 pt-2.5">
                        <View className="h-1 w-9 rounded-full bg-slate-300"/>
                    </View>

                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-[#E6EDF3] px-4 py-3">
                        <View className="h-9 w-9 items-center justify-center rounded-lg bg-[#F1F5F9]">
                            <FileText size={19} color="#587C8D" strokeWidth={1.7}/>
                        </View>

                        <View className="ml-2.5 flex-1">
                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                Điều khoản đặt dịch vụ
                            </Text>

                            {!!terms?.version && (<Text className="mt-0.5 text-[11px] font-normal text-[#8292AB]">
                                    Phiên bản {terms.version}
                                </Text>)}
                        </View>

                        <Pressable
                            onPress={onClose}
                            hitSlop={10}
                            accessibilityRole="button"
                            accessibilityLabel="Đóng"
                            className="h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9]"
                        >
                            <X size={17} color="#64748B" strokeWidth={1.8}/>
                        </Pressable>
                    </View>

                    {/* CONTENT */}

                    <ScrollView
                        ref={scroller}
                        scrollEventThrottle={32}
                        onLayout={e => { viewport.current = e.nativeEvent.layout.height; checkEnd(); }}
                        onContentSizeChange={(_, height) => { contentHeight.current = height; checkEnd(); }}
                        onScroll={e => checkEnd(e.nativeEvent.contentOffset.y)}
                        className="flex-1"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 16,
            paddingBottom: 20,
        }}
                    >

                        {/* LOADING */}

                        {loading && (<TermsSkeleton />)}

                        {/* ERROR */}

                        {!loading && !!error && (<View className="items-center py-12">
                                <AlertCircle size={32} color="#DC2626" strokeWidth={1.5}/>

                                <Text className="mt-3 text-center text-[13px] font-normal text-[#2F416D]">
                                    Không tải được điều khoản
                                </Text>

                                <Text className="mt-2 text-center text-[12px] leading-5 text-[#64748B]">
                                    {error}
                                </Text>

                                {!!onRetry && (<Pressable
                                onPress={onRetry}
                                className="mt-4 rounded-lg border border-[#CBD9E6] px-5 py-2.5"
                            >
                                        <Text className="text-[12px] font-normal text-[#2F416D]">
                                            Thử lại
                                        </Text>
                                    </Pressable>)}
                            </View>)}

                        {/* INVALID TERMS */}

                        {!loading &&
            !error &&
            !hasValidTerms && (<View className="items-center py-12">
                                    <FileText size={32} color="#94A3B8" strokeWidth={1.5}/>

                                    <Text className="mt-3 text-center text-[13px] text-[#64748B]">
                                        Chưa có điều khoản hợp lệ.
                                    </Text>

                                    {!!onRetry && (<Pressable
                                onPress={onRetry}
                                className="mt-4 rounded-lg border border-[#CBD9E6] px-5 py-2.5"
                            >
                                            <Text className="text-[12px] text-[#2F416D]">
                                                Tải lại
                                            </Text>
                                        </Pressable>)}
                                </View>)}

                        {/* TERMS CONTENT */}

                        {!loading &&
            !error &&
            hasValidTerms && (<View>
                                    {!!terms?.title && (<Text className="mb-3 text-[14px] font-semibold leading-6 text-[#2F416D]">
                                            {terms.title}
                                        </Text>)}

                                    <TermsContent content={terms?.content || ""}/>
                                </View>)}
                    </ScrollView>

                    {/* FOOTER */}

                    <View className="border-t border-[#E6EDF3] bg-white px-4 pb-3 pt-3">

                        <View className="mb-3 flex-row items-start">
                            <ShieldCheck size={15} color="#587C8D" strokeWidth={1.7}/>

                            <Text className="ml-2 flex-1 text-[11px] font-normal leading-[17px] text-[#64748B]">
                                {accepted && canAgree
            ? "Bạn đã đồng ý với phiên bản điều khoản hiện tại."
            : !readToEnd && hasValidTerms && !loading && !error ? "Cuộn xuống cuối nội dung để xác nhận đồng ý." : "Vui lòng đọc kỹ điều khoản trước khi xác nhận đặt dịch vụ."}
                            </Text>
                        </View>

                        <Pressable
                            disabled={!canAgree}
                            onPress={handleAgree}
                            accessibilityRole="button"
                            accessibilityState={{
            disabled: !canAgree,
        }}
                            className={`h-11 flex-row items-center justify-center rounded-lg ${canAgree
            ? "bg-[#2F416D]"
            : "bg-slate-200"}`}
                        >
                            {canAgree && (<Check size={16} color="#FFFFFF" strokeWidth={1.8}/>)}

                            <Text className={`ml-2 text-[13px] font-semibold ${canAgree
            ? "text-white"
            : "text-slate-400"}`}>
                                {accepted && canAgree
            ? "Đóng"
            : "Tôi đã đọc và đồng ý"}
                            </Text>
                        </Pressable>
                    </View>
                </SafeAreaView>
            </View>
        </Modal>);
}
function TermsContent({ content }: {
    content: string;
}) {
    return <View>
        {content.split(/\r?\n/).map((line, i) => {
            const value = line.trim();
            if (!value)
                return <View key={i} className="h-2"/>;
            if (value === "---")
                return <View key={i} className="my-3 h-px bg-slate-200"/>;
            const heading = /^#{1,3}\s+/.test(value);
            const text = value.replace(/^#{1,3}\s+/, "");
            return <Text
                key={i}
                className={heading ? "mb-1 mt-2 text-[14px] font-bold leading-6 text-[#2F416D]" : "text-[13px] leading-[23px] text-[#475569]"}
            >
            {text.split(/(\*\*[^*]+\*\*)/g).map((part, j) => part.startsWith("**") && part.endsWith("**") ? <Text key={j} className="font-semibold text-[#2F416D]">{part.slice(2, -2)}</Text> : part)}
        </Text>;
        })}
    </View>;
}
