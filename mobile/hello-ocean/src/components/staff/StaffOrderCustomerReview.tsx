import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import { useEffect, useState } from "react";

import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

import { MessageSquareReply, Star, X } from "lucide-react-native";

import {
    getCustomerReviewOfBooking,
    type ReviewResponse,
} from "../../api/ReviewApi";

import { API_BASE_URL } from "../../constants/env";

type Props = {
    bookingId: number;
};

/**
 * Staff xem đánh giá khách để lại cho đơn đã hoàn thành.
 * Giống khối "Đánh giá của khách hàng" ở web StaffOrders.jsx.
 */
export default function StaffOrderCustomerReview({ bookingId }: Props) {
    const [review, setReview] = useState<ReviewResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [previewUri, setPreviewUri] = useState<string | null>(null);

    useEffect(() => {
        const controller = new AbortController();

        setLoading(true);
        setError(null);

        getCustomerReviewOfBooking(bookingId, controller.signal)
            .then(data => setReview(data))
            .catch((err: any) => {
                if (controller.signal.aborted) return;
                console.error("STAFF ORDER REVIEW ERROR:", err);
                setError("Không tải được đánh giá của khách.");
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [bookingId]);

    const images = (review?.imageUrls ?? []).map(resolveImageUrl).filter(Boolean);
    const rating = Math.max(0, Math.min(5, Math.round(Number(review?.rating) || 0)));

    return (
        <View className="mt-5 px-5">
            <Text className="mb-2.5 text-[14px] font-bold text-[#1E293B]">
                Đánh giá của khách hàng
            </Text>

            <View className="rounded-2xl border border-[#DDE5EC] bg-white p-4">
                {loading ? (
                    <View className="items-center py-3">
                        <ActivityIndicator size="small" color="#2F416D" />
                    </View>
                ) : error ? (
                    <Text className="text-center text-[11px] text-rose-600">{error}</Text>
                ) : !review ? (
                    <View className="items-center py-3">
                        <Star size={20} color="#CBD5E1" />
                        <Text className="mt-2 text-[11px] font-semibold text-[#587C8D]">
                            Khách chưa đánh giá đơn này
                        </Text>
                    </View>
                ) : (
                    <>
                        <View className="flex-row items-center">
                            {[1, 2, 3, 4, 5].map(i => (
                                <Star
                                    key={i}
                                    size={16}
                                    color="#D97706"
                                    fill={i <= rating ? "#F59E0B" : "transparent"}
                                />
                            ))}
                            <Text className="ml-2 text-[12px] font-bold text-amber-700">
                                {review.rating}/5
                            </Text>
                            <Text className="ml-auto text-[9px] text-slate-400">
                                {formatDate(review.createdAt)}
                            </Text>
                        </View>

                        {!!review.comment && (
                            <Text className="mt-3 text-[12px] leading-5 text-slate-700">
                                {review.comment}
                            </Text>
                        )}

                        {images.length > 0 && (
                            <View className="mt-3 flex-row flex-wrap gap-2">
                                {images.map((uri, index) => (
                                    <Pressable key={`${uri}-${index}`} onPress={() => setPreviewUri(uri)}>
                                        <Image
                                            source={{ uri }}
                                            className="h-16 w-16 rounded-lg bg-slate-100"
                                            style={{ width: 64, height: 64, borderRadius: 8 }}
                                            resizeMode="cover"
                                        />
                                    </Pressable>
                                ))}
                            </View>
                        )}

                        {!!review.reply && (
                            <View
                                className="mt-3 rounded-xl p-3"
                                style={{ backgroundColor: "#F5F7FA", borderRadius: 12 }}
                            >
                                <View className="flex-row items-center">
                                    <MessageSquareReply size={13} color="#587C8D" />
                                    <Text className="ml-1.5 text-[10px] font-semibold text-[#587C8D]">
                                        Phản hồi của cửa hàng
                                    </Text>
                                </View>
                                <Text className="mt-1.5 text-[11px] leading-5 text-slate-600">
                                    {review.reply}
                                </Text>
                            </View>
                        )}
                    </>
                )}
            </View>

            <Modal
                visible={!!previewUri}
                transparent
                animationType="fade"
                onRequestClose={() => setPreviewUri(null)}
            >
                <Pressable
                    onPress={() => setPreviewUri(null)}
                    className="flex-1 items-center justify-center"
                    style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)" }}
                >
                    {!!previewUri && (
                        <Image
                            source={{ uri: previewUri }}
                            style={{ width: "92%", height: "70%" }}
                            resizeMode="contain"
                        />
                    )}
                    <View
                        className="absolute right-5 top-12 h-9 w-9 items-center justify-center rounded-full"
                        style={{ backgroundColor: "rgba(255,255,255,0.2)" }}
                    >
                        <X size={18} color="#FFFFFF" />
                    </View>
                </Pressable>
            </Modal>
        </View>
    );
}

function resolveImageUrl(path?: string | null) {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

function formatDate(value?: string | null) {
    if (!value) return "";
    const date = apiDate(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE,  day: "2-digit", month: "2-digit", year: "numeric" });
}
