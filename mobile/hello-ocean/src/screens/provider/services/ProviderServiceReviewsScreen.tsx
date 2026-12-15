import {
    ArrowLeft,
    Star,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    Text,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    useFocusEffect,
} from "@react-navigation/native";

import ProviderLayout from "../../../layouts/ProviderLayout";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import {
    getReviewsByServiceId,
    replyReview,
    type ReviewResponse,
} from "../../../api/ReviewApi";

import ProviderReviewCard from "../../../components/provider/services/ProviderReviewCard";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServiceReviews"
    >;

type ReplyFilter =
    | "all"
    | "unreplied"
    | "replied";

const PAGE_SIZE = 10;

const FILTERS: {
    key: ReplyFilter;
    label: string;
}[] = [
        {
            key: "all",
            label: "Tất cả",
        },
        {
            key: "unreplied",
            label: "Chưa trả lời",
        },
        {
            key: "replied",
            label: "Đã trả lời",
        },
    ];

export default function ProviderServiceReviewsScreen({
    navigation,
    route,
}: Props) {
    const {
        serviceId,
        serviceName,
        providerId,
    } = route.params;

    const [reviews, setReviews] =
        useState<ReviewResponse[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [filter, setFilter] =
        useState<ReplyFilter>("all");

    const [visibleCount, setVisibleCount] =
        useState(PAGE_SIZE);

    const loadReviews =
        useCallback(
            async (
                isRefresh = false,
            ) => {
                try {
                    if (isRefresh) {
                        setRefreshing(true);
                    } else {
                        setLoading(true);
                    }

                    setError(null);

                    const data =
                        await getReviewsByServiceId(
                            serviceId,
                        );

                    setReviews(
                        Array.isArray(data)
                            ? (data as ReviewResponse[])
                            : [],
                    );

                    setVisibleCount(
                        PAGE_SIZE,
                    );
                } catch (loadError) {
                    console.error(
                        "LOAD SERVICE REVIEWS ERROR:",
                        loadError,
                    );

                    setError(
                        "Không thể tải đánh giá.",
                    );
                } finally {
                    setLoading(false);
                    setRefreshing(false);
                }
            },
            [serviceId],
        );

    useFocusEffect(
        useCallback(() => {
            void loadReviews();
        }, [loadReviews]),
    );

    // Đổi bộ lọc thì quay về 10 mục đầu
    useEffect(() => {
        setVisibleCount(PAGE_SIZE);
    }, [filter]);

    const average =
        useMemo(() => {
            if (reviews.length === 0) {
                return 0;
            }

            const total =
                reviews.reduce(
                    (sum, item) =>
                        sum +
                        Number(
                            item.rating ?? 0,
                        ),
                    0,
                );

            return total /
                reviews.length;
        }, [reviews]);

    const unrepliedCount =
        useMemo(
            () =>
                reviews.filter(
                    (item) =>
                        !item.reply,
                ).length,
            [reviews],
        );

    const filtered =
        useMemo(
            () =>
                reviews.filter(
                    (item) => {
                        if (
                            filter ===
                            "unreplied"
                        ) {
                            return !item.reply;
                        }

                        if (
                            filter ===
                            "replied"
                        ) {
                            return !!item.reply;
                        }

                        return true;
                    },
                ),
            [reviews, filter],
        );

    const visibleItems =
        useMemo(
            () =>
                filtered.slice(
                    0,
                    visibleCount,
                ),
            [
                filtered,
                visibleCount,
            ],
        );

    const hasMore =
        visibleCount <
        filtered.length;

    const handleLoadMore = () => {
        if (hasMore) {
            setVisibleCount(
                (current) =>
                    current + PAGE_SIZE,
            );
        }
    };

    const handleReply =
        useCallback(
            async (
                reviewId: number,
                content: string,
            ): Promise<boolean> => {
                if (!providerId) {
                    Alert.alert(
                        "Thiếu thông tin",
                        "Không xác định được nhà cung cấp của dịch vụ.",
                    );
                    return false;
                }

                try {
                    const updated =
                        (await replyReview(
                            reviewId,
                            {
                                providerId,
                                replyContent:
                                    content,
                            },
                        )) as ReviewResponse;

                    setReviews(
                        (current) =>
                            current.map(
                                (item) =>
                                    item.reviewId ===
                                        reviewId
                                        ? {
                                            ...item,
                                            reply:
                                                updated?.reply ??
                                                content,
                                            replyAt:
                                                updated?.replyAt ??
                                                item.replyAt,
                                        }
                                        : item,
                            ),
                    );

                    return true;
                } catch (replyError: any) {
                    console.error(
                        "REPLY REVIEW ERROR:",
                        replyError,
                    );

                    Alert.alert(
                        "Không thể gửi",
                        replyError?.response
                            ?.data?.message ??
                        "Không gửi được phản hồi. Nội dung có thể chưa phù hợp, hãy chỉnh lại.",
                    );

                    return false;
                }
            },
            [providerId],
        );

    const renderItem =
        useCallback(
            ({
                item,
            }: {
                item: ReviewResponse;
            }) => (
                <ProviderReviewCard
                    review={item}
                    onReply={handleReply}
                />
            ),
            [handleReply],
        );

    // Tổng quan đánh giá và bộ lọc phản hồi.
    const header = (
        <View className="px-4 pb-3">
            <View className="flex-row items-center rounded-xl border border-[#D9E6F2] bg-white p-3">
                <View className="h-11 w-11 items-center justify-center rounded-xl bg-amber-50">
                    <Star size={23} color="#F59E0B" fill="#F59E0B" />
                </View>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] text-[#64748B]">
                        Điểm đánh giá trung bình
                    </Text>
                    <Text className="mt-0.5 text-[20px] font-bold text-[#2F416D]">
                        {average.toFixed(1)}
                        <Text className="text-[12px] font-medium text-[#64748B]"> / 5</Text>
                    </Text>
                    <Text className="mt-0.5 text-[11px] text-[#64748B]">
                        {reviews.length} đánh giá · {unrepliedCount} chưa trả lời
                    </Text>
                </View>
            </View>

            <View className="mt-3 flex-row gap-1 rounded-xl border border-[#D9E6F2] bg-white p-1">
                {FILTERS.map((item) => {
                    const active = filter === item.key;
                    const count = item.key === "all"
                        ? reviews.length
                        : item.key === "unreplied"
                            ? unrepliedCount
                            : reviews.length - unrepliedCount;

                    return (
                        <Pressable
                            key={item.key}
                            onPress={() => setFilter(item.key)}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            className={`flex-1 items-center justify-center gap-1 rounded-lg border px-1 py-2 ${active
                                    ? "border-[#D9E6F2] bg-[#EAF2FA]"
                                    : "border-transparent bg-white"
                                }`}
                        >
                            <Text className={`text-center text-[11px] ${active ? "font-semibold text-[#2F416D]" : "text-[#64748B]"}`}>
                                {item.label}
                            </Text>
                            <View className={`rounded-md px-2 py-0.5 ${active ? "bg-[#D9E6F2]" : "bg-slate-100"}`}>
                                <Text className="text-[10px] font-semibold text-[#2F416D]">{count}</Text>
                            </View>
                        </Pressable>
                    );
                })}
            </View>

            {error ? (
                <Text className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3 text-[11px] text-red-600">
                    {error}
                </Text>
            ) : undefined}
        </View>
    );

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-2.5">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="h-9 w-9 items-center justify-center rounded-lg bg-white/10"
                >
                    <ArrowLeft
                        size={19}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                        Đánh giá
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-0.5 text-[17px] font-bold text-white"
                    >
                        {serviceName ??
                            `Dịch vụ #${serviceId}`}
                    </Text>
                </View>
            </View>

            <View className="flex-1 bg-[#F5EFEB]" style={{ backgroundColor: "#F5EFEB" }}>
                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />
                    </View>
                ) : (
                    <FlatList
                        data={visibleItems}
                        keyExtractor={(item) =>
                            String(
                                item.reviewId,
                            )
                        }
                        renderItem={renderItem}
                        onEndReached={
                            handleLoadMore
                        }
                        onEndReachedThreshold={
                            0.4
                        }
                        refreshing={refreshing}
                        onRefresh={() =>
                            void loadReviews(true)
                        }
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            paddingTop: 12,
                            paddingBottom: 32,
                        }}
                        ListHeaderComponent={
                            header
                        }
                        ListEmptyComponent={
                            error ? undefined : (
                                <View className="mx-4 items-center rounded-xl border border-dashed border-[#D9E6F2] bg-white px-4 py-7">
                                    <Star
                                        size={25}
                                        color="#94A3B8"
                                    />
                                    <Text className="mt-2 text-[12px] font-medium text-[#64748B]">
                                        Chưa có đánh giá phù hợp
                                    </Text>
                                </View>
                            )
                        }
                        ListFooterComponent={
                            hasMore ? (
                                <ActivityIndicator
                                    color="#2F416D"
                                    className="py-3"
                                />
                            ) : undefined
                        }
                    />
                )}
            </View>
        </ProviderLayout>
    );
}
