import {
    AlertTriangle,
    ChevronRight,
    EyeOff,
    Flag,
    Star,
    UserRound,
} from "lucide-react-native";

import {
    Pressable,
    Text,
    View,
} from "react-native";

export type AdminReviewStatus =
    | "VISIBLE"
    | "REPORTED"
    | "REVIEWING"
    | "HIDDEN";

export type AdminReviewListItemData = {
    id: string;

    rating: number;

    reviewerName: string;

    preview: string;

    status: AdminReviewStatus;

    createdAt: string;
};

type Props = {
    review: AdminReviewListItemData;

    onPress?: () => void;
};

export default function AdminReviewListItem({
    review,
    onPress,
}: Props) {
    return (
        <Pressable
            onPress={onPress}
            className="mb-3 rounded-2xl border border-border bg-white p-4 active:bg-cream"
        >
            <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-sky">
                    <Star
                        size={20}
                        color="#2F416D"
                        strokeWidth={2}
                    />
                </View>

                <View className="flex-1">
                    <View className="flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-[15px] font-black text-text">
                                {review.id}
                            </Text>

                            <View className="mt-1 flex-row items-center gap-1">
                                <Star
                                    size={13}
                                    color="#D97706"
                                    fill="#D97706"
                                />

                                <Text className="text-xs font-black text-amber-700">
                                    {review.rating}/5
                                </Text>
                            </View>
                        </View>

                        <ReviewStatusBadge
                            status={
                                review.status
                            }
                        />
                    </View>

                    <View className="mt-3 flex-row items-center gap-2">
                        <UserRound
                            size={14}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-xs font-semibold text-text-secondary"
                        >
                            {
                                review.reviewerName
                            }
                        </Text>
                    </View>
                </View>
            </View>

            <View className="mt-4 rounded-xl bg-background px-3 py-3">
                <Text
                    numberOfLines={2}
                    className="text-sm leading-5 text-text"
                >
                    {review.preview}
                </Text>
            </View>

            <View className="mt-4 flex-row items-center border-t border-border pt-3">
                <Text className="flex-1 text-[11px] text-text-secondary">
                    {
                        review.createdAt
                    }
                </Text>

                <ChevronRight
                    size={18}
                    color="#64748B"
                />
            </View>
        </Pressable>
    );
}

function ReviewStatusBadge({
    status,
}: {
    status: AdminReviewStatus;
}) {
    if (status === "REPORTED") {
        return (
            <View className="flex-row items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1">
                <Flag
                    size={11}
                    color="#DC2626"
                />

                <Text className="text-[10px] font-black text-danger">
                    BÁO CÁO
                </Text>
            </View>
        );
    }

    if (status === "REVIEWING") {
        return (
            <View className="flex-row items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1">
                <AlertTriangle
                    size={11}
                    color="#D97706"
                />

                <Text className="text-[10px] font-black text-amber-700">
                    CẦN XEM
                </Text>
            </View>
        );
    }

    if (status === "HIDDEN") {
        return (
            <View className="flex-row items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
                <EyeOff
                    size={11}
                    color="#64748B"
                />

                <Text className="text-[10px] font-black text-slate-600">
                    ĐÃ ẨN
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
            <Text className="text-[10px] font-black text-success">
                HIỂN THỊ
            </Text>
        </View>
    );
}
