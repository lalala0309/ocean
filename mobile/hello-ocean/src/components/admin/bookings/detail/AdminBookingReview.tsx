import {
    CornerDownRight,
    Star,
    ThumbsUp,
    UserRound,
} from "lucide-react-native";
import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    AdminBookingReview as BookingReview,
} from "../../../../types/admin/bookingDetail";

type Props = {
    review?: BookingReview | null;
    onToggleHelpful?: (
        reviewId: number,
    ) => void;
};

export default function AdminBookingReview({
    review,
    onToggleHelpful,
}: Props) {
    if (!review) {
        return (
            <View className="items-center rounded-2xl border border-border bg-white px-4 py-8">
                <Star
                    size={27}
                    color="#64748B"
                />

                <Text className="mt-3 text-base font-black text-text">
                    Chưa có đánh giá
                </Text>

                <Text className="mt-1 text-center text-sm text-text-secondary">
                    Khách hàng chưa gửi đánh giá cho Booking này.
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-2xl border border-border bg-white p-4">
            <View className="flex-row items-start gap-2">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-sky">
                    <UserRound
                        size={19}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start gap-2">
                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm font-black text-text"
                        >
                            {
                                review.customerName
                            }
                        </Text>

                        <Text className="text-[10px] text-text-secondary">
                            {formatDate(
                                review.createdAt,
                            )}
                        </Text>
                    </View>

                    <View className="mt-1 flex-row items-center gap-1">
                        {[1, 2, 3, 4, 5].map(
                            (star) => (
                                <Star
                                    key={star}
                                    size={14}
                                    color={
                                        star <=
                                            review.rating
                                            ? "#F59E0B"
                                            : "#CBD9E6"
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

                        <Text className="ml-1 text-xs font-black text-text">
                            {review.rating.toFixed(
                                1,
                            )}
                        </Text>
                    </View>

                    <Text className="mt-2 text-sm leading-6 text-text">
                        {review.comment}
                    </Text>

                    {review.imageUrls.length >
                        0 && (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={
                                    false
                                }
                                className="mt-2"
                                contentContainerStyle={{
                                    gap: 8,
                                }}
                            >
                                {review.imageUrls.map(
                                    (
                                        imageUrl,
                                        index,
                                    ) => (
                                        <Image
                                            key={`${review.reviewId}-${index}`}
                                            source={{
                                                uri: imageUrl,
                                            }}
                                            className="h-20 w-20 rounded-xl bg-background"
                                            resizeMode="cover"
                                        />
                                    ),
                                )}
                            </ScrollView>
                        )}

                    <Pressable
                        onPress={() => {
                            onToggleHelpful?.(
                                review.reviewId,
                            );
                        }}
                        className="mt-2 flex-row items-center gap-1 self-start"
                    >
                        <ThumbsUp
                            size={15}
                            color={
                                review.helpfulByCurrentUser
                                    ? "#2F416D"
                                    : "#64748B"
                            }
                            fill={
                                review.helpfulByCurrentUser
                                    ? "#2F416D"
                                    : "transparent"
                            }
                        />

                        <Text
                            className={`text-[11px] font-semibold ${review.helpfulByCurrentUser
                                ? "text-primary"
                                : "text-text-secondary"
                                }`}
                        >
                            Hữu ích (
                            {
                                review.helpfulCount
                            }
                            )
                        </Text>
                    </Pressable>
                </View>
            </View>

            {!!review.providerReply && (
                <View className="ml-12 mt-3 rounded-r-xl border-l-2 border-primary bg-background p-3">
                    <View className="flex-row items-center gap-2">
                        <CornerDownRight
                            size={15}
                            color="#2F416D"
                        />

                        <Text className="text-xs font-black text-primary">
                            Phản hồi của nhà cung cấp
                        </Text>
                    </View>

                    <Text className="mt-2 text-xs leading-5 text-text-secondary">
                        {
                            review.providerReply
                        }
                    </Text>

                    {!!review.providerReplyAt && (
                        <Text className="mt-2 text-[10px] text-text-secondary">
                            {formatDate(
                                review.providerReplyAt,
                            )}
                        </Text>
                    )}
                </View>
            )}
        </View>
    );
}

function formatDate(
    value: string,
) {
    return new Date(
        value,
    ).toLocaleDateString(
        "vi-VN",
    );
}
