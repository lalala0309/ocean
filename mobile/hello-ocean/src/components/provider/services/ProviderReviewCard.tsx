import {
    vnFormat,
    apiDate,
} from "../../../utils/dateTime";

import {
    MessageSquareReply,
    Send,
    Star,
} from "lucide-react-native";

import {
    memo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    ReviewResponse,
} from "../../../api/ReviewApi";

import {
    formatDateVN,
    getServiceImageUrl,
} from "../../../utils/serviceFormat";

type Props = {
    review: ReviewResponse;
    // Trả về true nếu gửi thành công
    onReply: (
        reviewId: number,
        content: string,
    ) => Promise<boolean>;
};

function ProviderReviewCard({
    review,
    onReply,
}: Props) {
    const [editing, setEditing] =
        useState(false);

    const [text, setText] =
        useState("");

    const [sending, setSending] =
        useState(false);

    const customerName =
        review.displayName ||
        review.customerName ||
        `Khách hàng #${review.userId ?? ""}`;

    const packageName =
        review.variant ||
        review.packageName ||
        "";

    const images = (
        review.imageUrls ?? []
    )
        .map((url) =>
            getServiceImageUrl(url),
        )
        .filter(
            (url): url is string =>
                !!url,
        )
        .slice(0, 4);

    const startEdit = () => {
        setText(review.reply ?? "");
        setEditing(true);
    };

    const handleSend =
        async () => {
            const content =
                text.trim();

            if (!content || sending) {
                return;
            }

            setSending(true);

            const ok =
                await onReply(
                    review.reviewId,
                    content,
                );

            setSending(false);

            if (ok) {
                setEditing(false);
                setText("");
            }
        };

    return (
        <View className="mx-5 mb-3 rounded-2xl border border-border bg-white p-4">
            {/* ĐẦU THẺ */}
            <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                    <Text
                        numberOfLines={1}
                        className="text-[12px] font-bold text-text"
                    >
                        {customerName}
                    </Text>

                    <View className="mt-1 flex-row items-center">
                        {[1, 2, 3, 4, 5].map(
                            (star) => (
                                <Star
                                    key={star}
                                    size={12}
                                    color={
                                        star <=
                                        review.rating
                                            ? "#F59E0B"
                                            : "#CBD5E1"
                                    }
                                    fill={
                                        star <=
                                        review.rating
                                            ? "#F59E0B"
                                            : "transparent"
                                    }
                                />
                            ),
                        )}

                        {packageName ? (
                            <Text
                                numberOfLines={1}
                                className="ml-2 flex-1 text-[9px] text-text-secondary"
                            >
                                {packageName}
                            </Text>
                        ) : undefined}
                    </View>
                </View>

                <Text className="text-[9px] text-text-secondary">
                    {vnFormat(apiDate(review.createdAt), "date", "vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}
                </Text>
            </View>

            {/* NỘI DUNG */}
            {review.comment?.trim() ? (
                <Text className="mt-2 text-[11px] leading-5 text-text">
                    {review.comment}
                </Text>
            ) : (
                <Text className="mt-2 text-[10px] italic text-text-secondary">
                    Khách không để lại nội dung.
                </Text>
            )}

            {/* ẢNH */}
            {images.length > 0 ? (
                <View className="mt-2 flex-row gap-2">
                    {images.map(
                        (url) => (
                            <Image
                                key={url}
                                source={{
                                    uri: url,
                                }}
                                className="h-16 w-16 rounded-lg bg-slate-100"
                                resizeMode="cover"
                            />
                        ),
                    )}
                </View>
            ) : undefined}

            {/* CÂU TRẢ LỜI ĐÃ CÓ */}
            {review.reply && !editing ? (
                <View className="mt-3 rounded-xl bg-[#EEF2F7] p-3">
                    <View className="flex-row items-center justify-between">
                        <Text className="text-[10px] font-bold text-primary">
                            Phản hồi của bạn
                        </Text>

                        <Pressable
                            onPress={startEdit}
                            hitSlop={8}
                        >
                            <Text className="text-[10px] font-bold text-primary">
                                Sửa
                            </Text>
                        </Pressable>
                    </View>

                    <Text className="mt-1 text-[11px] leading-5 text-text">
                        {review.reply}
                    </Text>
                </View>
            ) : undefined}

            {/* NÚT MỞ Ô TRẢ LỜI */}
            {!review.reply && !editing ? (
                <Pressable
                    onPress={startEdit}
                    className="mt-3 flex-row items-center self-start rounded-xl bg-[#EEF2F7] px-3 py-2"
                >
                    <MessageSquareReply
                        size={14}
                        color="#2F416D"
                    />
                    <Text className="ml-1.5 text-[10px] font-bold text-primary">
                        Trả lời
                    </Text>
                </Pressable>
            ) : undefined}

            {/* Ô NHẬP */}
            {editing ? (
                <View className="mt-3">
                    <TextInput
                        value={text}
                        onChangeText={setText}
                        placeholder="Nhập phản hồi cho khách..."
                        placeholderTextColor="#94A3B8"
                        multiline
                        maxLength={1000}
                        className="min-h-[70px] rounded-xl border border-border bg-white px-3 py-2 text-[12px] text-text"
                        style={{
                            textAlignVertical:
                                "top",
                        }}
                    />

                    <View className="mt-2 flex-row justify-end gap-2">
                        <Pressable
                            onPress={() =>
                                setEditing(false)
                            }
                            disabled={sending}
                            className="rounded-xl border border-border px-4 py-2"
                        >
                            <Text className="text-[11px] font-bold text-text-secondary">
                                Hủy
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() =>
                                void handleSend()
                            }
                            disabled={
                                sending ||
                                !text.trim()
                            }
                            className={`flex-row items-center rounded-xl px-4 py-2 ${
                                sending ||
                                !text.trim()
                                    ? "bg-slate-300"
                                    : "bg-primary"
                            }`}
                        >
                            {sending ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#FFFFFF"
                                />
                            ) : (
                                <Send
                                    size={13}
                                    color="#FFFFFF"
                                />
                            )}
                            <Text className="ml-1.5 text-[11px] font-bold text-white">
                                Gửi
                            </Text>
                        </Pressable>
                    </View>
                </View>
            ) : undefined}
        </View>
    );
}

export default memo(ProviderReviewCard);
