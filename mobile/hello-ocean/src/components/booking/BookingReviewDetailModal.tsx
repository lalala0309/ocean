import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import { useMemo, useRef, useState } from 'react';
import { Animated, Image, Modal, PanResponder, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, MessageSquare, Star, X } from 'lucide-react-native';
import type { ReviewResponse } from '../../api/ReviewApi';
import { resolveComplaintAssetUrl } from '../../api/ComplaintApi';

type ReviewProps = {
    data: ReviewResponse;
    providerName?: string | null;
    compact?: boolean;
};

const LABELS = ['', 'Rất không hài lòng', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];

// Định dạng ngày và phản hồi từ dữ liệu đánh giá hiện có.
function formatDate(value?: string | null) {
    if (!value) return '';
    const date = apiDate(value.replace(' ', 'T'));
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('vi-VN', { timeZone: DISPLAY_TIME_ZONE });
}

function getReply(value: unknown): string {
    if (typeof value === 'string') return value.trim();
    if (!value || typeof value !== 'object') return '';
    const reply = value as { content?: string; comment?: string };
    return String(reply.content ?? reply.comment ?? '').trim();
}

// Nội dung dùng chung cho card lịch sử và modal chi tiết.
export function BookingReviewContent({ data, providerName, compact = false }: ReviewProps) {
    // Chỉ thu gọn phản hồi trên card lịch sử; nhận xét và ảnh luôn hiển thị.
    const [expanded, setExpanded] = useState(false);
    const [replyExpanded, setReplyExpanded] = useState(false);
    const [commentOverflow, setCommentOverflow] = useState(false);
    const [index, setIndex] = useState<number | null>(null);
    const rating = Number(data.rating);
    const comment = data.comment?.trim() || '';
    const reply = getReply(data.reply);
    const images = (Array.isArray(data.imageUrls) ? data.imageUrls : [])
        .map(path => resolveComplaintAssetUrl(path))
        .filter((url): url is string => Boolean(url));
    const preview = compact ? images.slice(0, 4) : images;

    return (
        <View className={compact ? 'gap-1.5' : 'gap-4'}>
            <View className={compact ? "" : "rounded-xl border border-[#F1E5CE] bg-[#FFFBF3] p-3"}>
                <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-1">
                        {[1, 2, 3, 4, 5].map(n => (
                            <Star
                                key={n}
                                size={compact ? 14 : 24}
                                color={n <= rating ? '#FBBF24' : '#CBD5E1'}
                                fill={n <= rating ? '#FBBF24' : 'transparent'}
                            />
                        ))}
                        <Text className={compact ? "ml-0.5 text-[11px] font-semibold text-[#2F416D]" : "ml-1 text-[13px] font-bold text-[#2F416D]"}>{rating}/5</Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                        <Text className="text-[10px] text-slate-500">
                            {formatDate(data.createdAt)}
                        </Text>
                    </View>
                </View>
                {!compact && (
                    <Text className="mt-1 text-[12px] font-semibold text-[#B77912]">{LABELS[rating] || ''}</Text>
                )}
            </View>

            {/* Bản tóm tắt lịch sử chỉ hiển thị nhận xét khi có nội dung. */}
            {(!compact || !!comment) && (
                <View className={compact ? "gap-0.5" : "gap-1.5"}>
                    {!compact && (
                        <Text className="text-[12px] font-semibold text-[#2F416D]">Nội dung đánh giá</Text>
                    )}
                    {compact && !expanded && (
                        <Text
                            accessible={false}
                            importantForAccessibility="no-hide-descendants"
                            className="absolute left-0 right-0 top-0 text-[11px] leading-[16px] opacity-0"
                            onTextLayout={event => setCommentOverflow(event.nativeEvent.lines.length > 2)}
                        >
                            {comment}
                        </Text>
                    )}
                    <Text
                        numberOfLines={compact && !expanded ? 2 : undefined}
                        className={compact ? "text-[11px] leading-[16px] text-[#475569]" : "text-[13px] leading-5 text-[#475569]"}
                    >
                        {comment || 'Không có nội dung nhận xét.'}
                    </Text>
                    {compact && (commentOverflow || expanded) && (
                        <Pressable onPress={() => setExpanded(value => !value)}>
                            <Text className="text-[10px] font-semibold text-[#587C8D]">{expanded ? 'Thu gọn' : 'Xem thêm'}</Text>
                        </Pressable>
                    )}
                </View>
            )}

            {images.length > 0 && (
                <View className={compact ? "gap-1" : "gap-2"}>
                    <View className="flex-row items-center justify-between">
                        <Text className={compact ? "text-[10px] text-slate-500" : "text-[12px] font-semibold text-[#2F416D]"}>Hình ảnh đánh giá</Text>
                        <Text className="text-[11px] text-slate-500">{images.length} ảnh</Text>
                    </View>
                    <View className={compact ? "flex-row flex-wrap gap-1.5" : "flex-row flex-wrap gap-2"}>
                        {preview.map((url, i) => (
                            <Pressable
                                key={`${url}-${i}`}
                                onPress={() => setIndex(i)}
                                accessibilityLabel={`Xem ảnh ${i + 1}`}
                                className={compact ? 'h-10 w-10 overflow-hidden rounded-md bg-slate-100' : 'h-20 w-20 overflow-hidden rounded-lg bg-slate-100'}
                            >
                                <Image source={{ uri: url }} resizeMode="cover" className="h-full w-full" />
                                {compact && i === 3 && images.length > 4 && (
                                    <View className="absolute inset-0 items-center justify-center bg-black/50">
                                        <Text className="font-bold text-white">+{images.length - 4}</Text>
                                    </View>
                                )}
                            </Pressable>
                        ))}
                    </View>
                </View>
            )}

            {!!reply && (
                <View className={compact ? "gap-0.5 rounded-r-md border-l-2 border-[#CBD5E1] bg-[#F5F8FC] px-2 py-1.5" : "gap-2 rounded-xl border border-[#DCE5F1] bg-[#F5F8FC] p-3"}>
                    {compact ? (
                        <Pressable
                            onPress={() => setReplyExpanded(value => !value)}
                            accessibilityRole="button"
                            accessibilityState={{ expanded: replyExpanded }}
                            accessibilityLabel={replyExpanded ? 'Thu gọn phản hồi' : 'Xem phản hồi nhà cung cấp'}
                            className="flex-row items-center gap-1.5 py-1"
                        >
                            <MessageSquare size={12} color="#587C8D" />
                            <Text className="flex-1 text-[11px] font-semibold text-[#2F416D]">
                                Phản hồi nhà cung cấp
                            </Text>
                            <Text className="text-[10px] font-semibold text-[#587C8D]">
                                {replyExpanded ? 'Thu gọn' : 'Xem phản hồi'}
                            </Text>
                            {replyExpanded ? (
                                <ChevronUp size={12} color="#587C8D" />
                            ) : (
                                <ChevronDown size={12} color="#587C8D" />
                            )}
                        </Pressable>
                    ) : (
                        <View className="flex-row items-center gap-1.5">
                            <MessageSquare size={15} color="#587C8D" />
                            <Text className="flex-1 text-[12px] font-semibold text-[#2F416D]">
                                Phản hồi nhà cung cấp
                            </Text>
                        </View>
                    )}
                    {(!compact || replyExpanded) && (
                        <>
                            {!compact && !!providerName && (
                                <Text className="text-[12px] font-medium text-[#334155]">
                                    {providerName}
                                </Text>
                            )}
                            <Text className={compact ? "text-[11px] leading-[16px] text-[#475569]" : "text-[12px] leading-5 text-[#475569]"}>
                                {reply}
                            </Text>
                            {!!data.replyAt && (
                                <Text className="text-[10px] text-slate-500">
                                    {formatDate(data.replyAt)}
                                </Text>
                            )}
                        </>
                    )}
                </View>
            )}

            {index !== null && images[index] && (
                <ReviewImageViewer
                    images={images}
                    initialIndex={index}
                    onClose={() => setIndex(null)}
                />
            )}
        </View>
    );
}

// Trình xem ảnh toàn màn hình, giữ nguyên bố cục của trang đơn dịch vụ.
function ReviewImageViewer({
    images,
    initialIndex,
    onClose,
}: {
    images: string[];
    initialIndex: number;
    onClose: () => void;
}) {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const indexRef = useRef(initialIndex);
    const closeRef = useRef(onClose);
    const dragY = useRef(new Animated.Value(0)).current;
    const direction = useRef<'horizontal' | 'vertical' | null>(null);
    closeRef.current = onClose;

    // Không dùng FlatList để tránh tranh chấp thao tác vuốt ngang và dọc.
    const moveTo = (next: number) => {
        if (next < 0 || next >= images.length) return;
        indexRef.current = next;
        setCurrentIndex(next);
    };

    const gesture = useMemo(() => PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
            dragY.stopAnimation();
            dragY.setValue(0);
            direction.current = null;
        },
        onPanResponderMove: (_, { dx, dy }) => {
            if (!direction.current && Math.max(Math.abs(dx), Math.abs(dy)) > 10) {
                direction.current = Math.abs(dx) > Math.abs(dy)
                    ? 'horizontal'
                    : 'vertical';
            }
            if (direction.current === 'vertical') {
                dragY.setValue(Math.max(0, dy));
            }
        },
        onPanResponderRelease: (_, { dx, dy, vx, vy }) => {
            const axis = direction.current ?? (
                Math.abs(dx) > Math.abs(dy) ? 'horizontal' : 'vertical'
            );
            direction.current = null;

            if (axis === 'vertical' && (dy > 85 || (dy > 30 && vy > 0.5))) {
                closeRef.current();
                return;
            }

            if (axis === 'horizontal' && (Math.abs(dx) > 45 || (Math.abs(dx) > 20 && Math.abs(vx) > 0.5))) {
                const next = indexRef.current + (dx < 0 ? 1 : -1);
                if (next >= 0 && next < images.length) {
                    indexRef.current = next;
                    setCurrentIndex(next);
                }
            }

            Animated.spring(dragY, {
                toValue: 0,
                useNativeDriver: true,
            }).start();
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: () => {
            direction.current = null;
            dragY.setValue(0);
        },
    }), [dragY, images.length]);

    return (
        <Modal
            visible
            animationType="fade"
            presentationStyle="fullScreen"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <SafeAreaView
                edges={['top', 'bottom']}
                style={{ flex: 1, backgroundColor: '#09090B' }}
            >
                <View className="flex-row items-center justify-between px-4 py-3">
                    <Text className="text-[13px] font-medium text-white">
                        {currentIndex + 1} / {images.length}
                    </Text>
                    <Pressable
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel="Đóng ảnh"
                        className="h-10 w-10 items-center justify-center rounded-full bg-white/10"
                    >
                        <X size={23} color="white" />
                    </Pressable>
                </View>

                <View style={{ flex: 1 }}>
                    <View
                        style={{ flex: 1 }}
                        {...gesture.panHandlers}
                    >
                        <Animated.View
                            pointerEvents="none"
                            style={{
                                flex: 1,
                                transform: [{ translateY: dragY }],
                            }}
                        >
                            <Image
                                source={{ uri: images[currentIndex] }}
                                resizeMode="contain"
                                style={{ width: '100%', height: '100%' }}
                            />
                        </Animated.View>
                    </View>

                    {images.length > 1 && (
                        <View
                            pointerEvents="box-none"
                            className="absolute inset-0 flex-row items-center justify-between px-2"
                        >
                            <Pressable
                                disabled={currentIndex === 0}
                                onPress={() => moveTo(currentIndex - 1)}
                                accessibilityLabel="Ảnh trước"
                                className={`h-10 w-10 items-center justify-center rounded-full bg-black/50 ${currentIndex === 0 ? 'opacity-0' : ''}`}
                            >
                                <ChevronLeft size={24} color="white" />
                            </Pressable>
                            <Pressable
                                disabled={currentIndex === images.length - 1}
                                onPress={() => moveTo(currentIndex + 1)}
                                accessibilityLabel="Ảnh tiếp theo"
                                className={`h-10 w-10 items-center justify-center rounded-full bg-black/50 ${currentIndex === images.length - 1 ? 'opacity-0' : ''}`}
                            >
                                <ChevronRight size={24} color="white" />
                            </Pressable>
                        </View>
                    )}
                </View>

                <View className="items-center px-4 py-4">
                    <Text className="text-[11px] text-white/60">
                        {images.length > 1 ? 'Vuốt ngang để chuyển ảnh · Vuốt xuống để đóng' : 'Vuốt xuống để đóng'}
                    </Text>
                </View>
            </SafeAreaView>
        </Modal>
    );
}

// Modal chỉ đọc, không gọi thêm API hoặc thay đổi đánh giá.
export default function BookingReviewDetailModal({ data, providerName, onClose }: ReviewProps & { onClose: () => void }) {
    return (
        <Modal visible transparent animationType="slide" onRequestClose={onClose}>
            <SafeAreaView edges={['top', 'bottom']} className="flex-1 justify-end bg-black/40">
                <Pressable className="flex-1" onPress={onClose} accessibilityLabel="Đóng chi tiết đánh giá" />
                <View className="max-h-[90%] rounded-t-[24px] bg-white" style={{ flexShrink: 1 }}>
                    <View className="flex-row items-center justify-between border-b border-slate-100 px-4 py-3">
                        <View className="flex-1 gap-0.5">
                            <Text className="text-[16px] font-bold text-[#2F416D]">Chi tiết đánh giá</Text>
                            <Text className="text-[11px] text-slate-500">Đơn dịch vụ #{data.bookingId}</Text>
                        </View>
                        <Pressable onPress={onClose} accessibilityLabel="Đóng" hitSlop={8} className="rounded-lg bg-slate-100 p-2">
                            <X size={20} color="#64748B" />
                        </Pressable>
                    </View>
                    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ flexShrink: 1, flexGrow: 0 }} showsVerticalScrollIndicator={false}>
                        <BookingReviewContent key={data.reviewId} data={data} providerName={providerName} />
                    </ScrollView>
                    <View className="border-t border-slate-100 px-4 py-3">
                        <Pressable onPress={onClose} className="h-11 items-center justify-center rounded-xl bg-[#2F416D]">
                            <Text className="text-[13px] font-semibold text-white">Đóng</Text>
                        </Pressable>
                    </View>
                </View>
            </SafeAreaView>
        </Modal>
    );
}
