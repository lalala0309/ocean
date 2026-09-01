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
    AdminServiceReview,
} from "../../../../types/admin/providerServiceDetail";

type Props = {
    review: AdminServiceReview;
    onToggleHelpful?: (
        reviewId: number,
    ) => void;
};

export default function AdminServiceReviewItem({
    review,
    onToggleHelpful,
}: Props) {
    return (
        <View className="border-b border-border py-4 last:border-b-0">
            <View className="flex-row gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-sky">
                    <UserRound
                        size={19}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm font-black text-text"
                        >
                            {review.displayName}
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
                                    size={13}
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
                    </View>

                    {!!review.variant && (
                        <Text className="mt-2 text-[11px] text-text-secondary">
                            Phân loại:{" "}
                            <Text className="font-semibold text-text">
                                {
                                    review.variant
                                }
                            </Text>
                        </Text>
                    )}

                    <Text className="mt-2 text-sm leading-4 text-text">
                        {review.comment}
                    </Text>

                    {review.imageUrls.length >
                        0 && (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={
                                    false
                                }
                                className="mt-3"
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
                                            className="h-20 w-20 rounded-lg bg-background"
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
                        className="mt-3 flex-row items-center gap-1.5 self-start"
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

            {!!review.reply && (
                <View className="ml-13 mt-3 rounded-r-xl border-l-2 border-primary bg-background p-3">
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
                        {review.reply}
                    </Text>

                    {!!review.replyAt && (
                        <Text className="mt-2 text-[10px] text-text-secondary">
                            {formatDate(
                                review.replyAt,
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
    ).toLocaleDateString("vi-VN");
}
