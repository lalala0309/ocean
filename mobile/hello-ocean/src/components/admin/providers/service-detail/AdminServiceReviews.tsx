import {
    Star,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminServiceReview,
} from "../../../../types/admin/providerServiceDetail";
import AdminServiceReviewItem from "./AdminServiceReviewItem";

type Props = {
    ratingAvg: number;
    ratingCount: number;
    reviews: AdminServiceReview[];

    onToggleHelpful?: (
        reviewId: number,
    ) => void;
};

export default function AdminServiceReviews({
    ratingAvg,
    ratingCount,
    reviews,
    onToggleHelpful,
}: Props) {
    const ratingCounts = {
        5: reviews.filter(
            (item) => item.rating === 5,
        ).length,
        4: reviews.filter(
            (item) => item.rating === 4,
        ).length,
        3: reviews.filter(
            (item) => item.rating === 3,
        ).length,
        2: reviews.filter(
            (item) => item.rating === 2,
        ).length,
        1: reviews.filter(
            (item) => item.rating === 1,
        ).length,
    };

    return (
        <View>
            <View className="rounded-xl border border-border bg-white p-4">
                <View className="flex-row items-center gap-4">
                    <View className="items-center">
                        <Text className="text-3xl font-black text-danger">
                            {ratingAvg.toFixed(
                                1,
                            )}
                        </Text>

                        <Text className="text-xs text-text-secondary">
                            trên 5
                        </Text>

                        <View className="mt-2 flex-row">
                            {[1, 2, 3, 4, 5].map(
                                (star) => (
                                    <Star
                                        key={star}
                                        size={14}
                                        color="#F59E0B"
                                        fill={
                                            star <=
                                                Math.round(
                                                    ratingAvg,
                                                )
                                                ? "#F59E0B"
                                                : "transparent"
                                        }
                                    />
                                ),
                            )}
                        </View>
                    </View>

                    <View className="h-20 w-px bg-border" />

                    <View className="flex-1 gap-1.5">
                        {[5, 4, 3, 2, 1].map(
                            (star) => (
                                <View
                                    key={star}
                                    className="flex-row items-center gap-1"
                                >
                                    <Text className="w-10 text-[11px] text-text-secondary">
                                        {star} sao
                                    </Text>

                                    <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
                                        <View
                                            style={{
                                                width:
                                                    reviews.length >
                                                        0
                                                        ? `${(ratingCounts[
                                                            star as keyof typeof ratingCounts
                                                        ] /
                                                            reviews.length) *
                                                        100
                                                        }%`
                                                        : "0%",
                                            }}
                                            className="h-full rounded-full bg-primary"
                                        />
                                    </View>

                                    <Text className="w-5 text-right text-[10px] text-text-secondary">
                                        {
                                            ratingCounts[
                                            star as keyof typeof ratingCounts
                                            ]
                                        }
                                    </Text>
                                </View>
                            ),
                        )}
                    </View>
                </View>

                <Text className="mt-4 text-center text-xs text-text-secondary">
                    {ratingCount} đánh giá
                </Text>
            </View>

            <View className="mt-2 overflow-hidden rounded-xl border border-border bg-white px-4">
                {reviews.length === 0 ? (
                    <View className="items-center py-10">
                        <Text className="font-black text-text">
                            Chưa có đánh giá
                        </Text>

                        <Text className="mt-1 text-sm text-text-secondary">
                            Dịch vụ này chưa nhận được đánh giá nào.
                        </Text>
                    </View>
                ) : (
                    reviews.map((review) => (
                        <AdminServiceReviewItem
                            key={
                                review.reviewId
                            }
                            review={review}
                            onToggleHelpful={
                                onToggleHelpful
                            }
                        />
                    ))
                )}
            </View>
        </View>
    );
}
