import {
    ActivityIndicator,
    Image as RNImage,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    CalendarDays,
    ChevronDown,
    ChevronUp,
    Image as ImageIcon,
    MessageSquare,
    PackageCheck,
    RefreshCcw,
    ShieldAlert,
    Star,
    Store,
} from "lucide-react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import StaffHeader from "../../components/staff/StaffHeader";

import {
    getStaffReviews,
    type StaffReview,
} from "../../api/ReviewApi";

import {
    AuthContext,
} from "../../contexts/AuthContext";

type StarFilter =
    | "all"
    | "5"
    | "4"
    | "3"
    | "2"
    | "1";

type StatusFilter =
    | "all"
    | "replied"
    | "unreplied";

const STAR_FILTERS: {
    key: StarFilter;
    label: string;
}[] = [
    {
        key: "all",
        label: "Tất cả",
    },
    {
        key: "5",
        label: "5",
    },
    {
        key: "4",
        label: "4",
    },
    {
        key: "3",
        label: "3",
    },
    {
        key: "2",
        label: "2",
    },
    {
        key: "1",
        label: "1",
    },
];

const STATUS_FILTERS: {
    key: StatusFilter;
    label: string;
}[] = [
    {
        key: "all",
        label: "Tất cả",
    },
    {
        key: "replied",
        label: "Đã phản hồi",
    },
    {
        key: "unreplied",
        label: "Chưa phản hồi",
    },
];

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.7:8080";

export default function StaffReviewsScreen() {
    const auth =
        useContext(AuthContext);

    const user =
        auth?.user ?? null;

    const [
        reviews,
        setReviews,
    ] = useState<StaffReview[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        selectedStars,
        setSelectedStars,
    ] = useState<StarFilter>("all");

    const [
        selectedStatus,
        setSelectedStatus,
    ] = useState<StatusFilter>("all");

    const loadReviews =
        async () => {
            try {
                if (!user?.authId) {
                    console.warn(
                        "STAFF REVIEWS: Không tìm thấy authId",
                    );

                    setReviews([]);
                    return;
                }

                setLoading(true);

                const data =
                    await getStaffReviews(
                        user.authId,
                    );

                console.log(
                    "STAFF REVIEWS DATA:",
                    data,
                );

                setReviews(
                    data ?? [],
                );
            } catch (error) {
                console.error(
                    "LOAD STAFF REVIEWS ERROR:",
                    error,
                );

                setReviews([]);
            } finally {
                setLoading(false);
            }
        };

    useEffect(() => {
        if (user?.authId) {
            void loadReviews();
        } else {
            setLoading(false);
        }
    }, [user?.authId]);

    const averageRating =
        useMemo(() => {
            if (
                reviews.length === 0
            ) {
                return "0.0";
            }

            const total =
                reviews.reduce(
                    (
                        sum,
                        review,
                    ) =>
                        sum +
                        Number(
                            review.rating ??
                                0,
                        ),
                    0,
                );

            return (
                total /
                reviews.length
            ).toFixed(1);
        }, [reviews]);

    const filteredReviews =
        useMemo(() => {
            return reviews.filter(
                (review) => {
                    const matchesStars =
                        selectedStars ===
                            "all" ||
                        String(
                            review.rating,
                        ) ===
                            selectedStars;

                    const hasReply =
                        Boolean(
                            review.reply?.trim(),
                        );

                    const matchesStatus =
                        selectedStatus ===
                            "all" ||
                        (selectedStatus ===
                            "replied" &&
                            hasReply) ||
                        (selectedStatus ===
                            "unreplied" &&
                            !hasReply);

                    return (
                        matchesStars &&
                        matchesStatus
                    );
                },
            );
        }, [
            reviews,
            selectedStars,
            selectedStatus,
        ]);

    return (
        <SafeAreaView
            edges={[
                "top",
                "left",
                "right",
            ]}
            className="flex-1 bg-[#F5EFEB]"
        >
            <StaffHeader />

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 40,
                }}
            >
                {/* HEADER */}
                <View className="px-5 pb-4 pt-6">
                    <View className="flex-row items-start justify-between">
                        <View className="flex-1 pr-3">
                            <Text className="text-[24px] font-black text-[#2F416D]">
                                Đánh giá phục vụ
                            </Text>

                            <Text className="mt-1.5 text-[12px] leading-5 text-[#587C8D]">
                                Xem nhận xét thực tế từ khách hàng về các dịch vụ bạn đã thực hiện.
                            </Text>
                        </View>

                        <Pressable
                            disabled={loading}
                            onPress={() =>
                                void loadReviews()
                            }
                            className="h-10 w-10 items-center justify-center rounded-xl border border-[#DDE5EC] bg-white active:bg-slate-50 disabled:opacity-50"
                        >
                            {loading ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#2F416D"
                                />
                            ) : (
                                <RefreshCcw
                                    size={18}
                                    color="#2F416D"
                                />
                            )}
                        </Pressable>
                    </View>
                </View>

                {/* SUMMARY */}
                <View className="px-5">
                    <View className="flex-row items-center rounded-2xl border border-[#DDE5EC] bg-white p-4">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF8E7]">
                            <Star
                                size={23}
                                color="#D59A22"
                                fill="#D59A22"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[10px] font-semibold uppercase tracking-wide text-[#587C8D]">
                                Điểm trung bình
                            </Text>

                            <View className="mt-0.5 flex-row items-end">
                                <Text className="text-[22px] font-black text-[#2F416D]">
                                    {averageRating}
                                </Text>

                                <Text className="mb-1 ml-1 text-[11px] font-semibold text-[#94A3B8]">
                                    / 5.0
                                </Text>
                            </View>
                        </View>

                        <View className="items-end">
                            <Text className="text-[18px] font-bold text-[#2F416D]">
                                {reviews.length}
                            </Text>

                            <Text className="text-[9px] text-[#587C8D]">
                                lượt đánh giá
                            </Text>
                        </View>
                    </View>
                </View>

                {/* NOTICE */}
                <View className="px-5 pt-3">
                    <View className="flex-row rounded-2xl border border-[#CBD9E6] bg-[#EAF0F6] p-3.5">
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-white/70">
                            <ShieldAlert
                                size={18}
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[11px] font-bold text-[#2F416D]">
                                Quyền phản hồi
                            </Text>

                            <Text className="mt-1 text-[10px] leading-[16px] text-[#587C8D]">
                                Chỉ quản lý nhà cung cấp có thể phản hồi chính thức tới khách hàng. Bạn có thể xem đánh giá để cải thiện chất lượng phục vụ.
                            </Text>
                        </View>
                    </View>
                </View>

                {/* STAR FILTER */}
                <View className="pt-5">
                    <View className="mb-2 flex-row items-center px-5">
                        <Star
                            size={13}
                            color="#D59A22"
                            fill="#D59A22"
                        />

                        <Text className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-[#587C8D]">
                            Lọc theo số sao
                        </Text>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal: 20,
                            gap: 8,
                        }}
                    >
                        {STAR_FILTERS.map(
                            (item) => {
                                const selected =
                                    selectedStars ===
                                    item.key;

                                return (
                                    <Pressable
                                        key={
                                            item.key
                                        }
                                        onPress={() =>
                                            setSelectedStars(
                                                item.key,
                                            )
                                        }
                                        className={`flex-row items-center rounded-full border px-3.5 py-2 ${
                                            selected
                                                ? "border-[#2F416D] bg-[#2F416D]"
                                                : "border-[#DDE5EC] bg-white"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[11px] font-bold ${
                                                selected
                                                    ? "text-white"
                                                    : "text-[#587C8D]"
                                            }`}
                                        >
                                            {
                                                item.label
                                            }
                                        </Text>

                                        {item.key !==
                                            "all" && (
                                            <Star
                                                size={
                                                    10
                                                }
                                                color={
                                                    selected
                                                        ? "#FACC15"
                                                        : "#94A3B8"
                                                }
                                                fill={
                                                    selected
                                                        ? "#FACC15"
                                                        : "transparent"
                                                }
                                                style={{
                                                    marginLeft: 4,
                                                }}
                                            />
                                        )}
                                    </Pressable>
                                );
                            },
                        )}
                    </ScrollView>
                </View>

                {/* STATUS FILTER */}
                <View className="pt-4">
                    <View className="mb-2 flex-row items-center px-5">
                        <MessageSquare
                            size={13}
                            color="#587C8D"
                        />

                        <Text className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-[#587C8D]">
                            Trạng thái phản hồi
                        </Text>
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{
                            paddingHorizontal: 20,
                            gap: 8,
                        }}
                    >
                        {STATUS_FILTERS.map(
                            (item) => {
                                const selected =
                                    selectedStatus ===
                                    item.key;

                                return (
                                    <Pressable
                                        key={
                                            item.key
                                        }
                                        onPress={() =>
                                            setSelectedStatus(
                                                item.key,
                                            )
                                        }
                                        className={`rounded-full border px-3.5 py-2 ${
                                            selected
                                                ? "border-[#2F416D] bg-[#2F416D]"
                                                : "border-[#DDE5EC] bg-white"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[11px] font-bold ${
                                                selected
                                                    ? "text-white"
                                                    : "text-[#587C8D]"
                                            }`}
                                        >
                                            {
                                                item.label
                                            }
                                        </Text>
                                    </Pressable>
                                );
                            },
                        )}
                    </ScrollView>
                </View>

                {/* LOADING */}
                {loading && (
                    <View className="items-center px-5 py-12">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-[12px] text-[#587C8D]">
                            Đang tải đánh giá...
                        </Text>
                    </View>
                )}

                {/* EMPTY */}
                {!loading &&
                    filteredReviews.length ===
                        0 && (
                        <View className="mx-5 mt-6 items-center rounded-2xl border border-[#DDE5EC] bg-white px-5 py-10">
                            <View className="h-12 w-12 items-center justify-center rounded-full bg-[#FFF8E7]">
                                <Star
                                    size={23}
                                    color="#D59A22"
                                />
                            </View>

                            <Text className="mt-3 text-[13px] font-bold text-[#1E293B]">
                                Không có đánh giá
                            </Text>

                            <Text className="mt-1 text-center text-[11px] leading-5 text-[#587C8D]">
                                Không tìm thấy đánh giá phù hợp với bộ lọc hiện tại.
                            </Text>
                        </View>
                    )}

                {/* REVIEW LIST */}
                {!loading &&
                    filteredReviews.length >
                        0 && (
                        <View className="mt-6 gap-3 px-5">
                            {filteredReviews.map(
                                (review) => (
                                    <ReviewCard
                                        key={
                                            review.reviewId
                                        }
                                        review={
                                            review
                                        }
                                    />
                                ),
                            )}
                        </View>
                    )}
            </ScrollView>
        </SafeAreaView>
    );
}

function ReviewCard({
    review,
}: {
    review: StaffReview;
}) {
    const [
        expanded,
        setExpanded,
    ] = useState(false);

    const hasReply =
        Boolean(
            review.reply?.trim(),
        );

    return (
        <Pressable
            onPress={() =>
                setExpanded(
                    (previous) =>
                        !previous,
                )
            }
            className="overflow-hidden rounded-2xl border border-[#DDE5EC] bg-white active:opacity-90"
        >
            {/* =====================================================
             * SUMMARY
             * =================================================== */}
            <View className="px-4 py-4">
                <View className="flex-row items-center">
                    {/* AVATAR */}
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-[#2F416D]">
                        <Text className="text-[14px] font-black text-white">
                            {getInitial(
                                review.customerName,
                            )}
                        </Text>
                    </View>

                    {/* CUSTOMER */}
                    <View className="ml-3 flex-1">
                        <Text
                            numberOfLines={1}
                            className="text-[13px] font-bold text-[#2F416D]"
                        >
                            {review.customerName ??
                                "Khách hàng"}
                        </Text>

                        <Text className="mt-0.5 text-[9px] font-semibold text-[#94A3B8]">
                            Mã đơn #SO
                            {review.bookingId}
                        </Text>
                    </View>

                    {/* RATING */}
                    <View className="flex-row items-center rounded-full bg-[#FFF8E7] px-2.5 py-1.5">
                        <Star
                            size={12}
                            color="#D59A22"
                            fill="#D59A22"
                        />

                        <Text className="ml-1 text-[11px] font-black text-[#B7791F]">
                            {Number(
                                review.rating,
                            ).toFixed(1)}
                        </Text>
                    </View>
                </View>

                {/* COMMENT PREVIEW */}
                <Text
                    numberOfLines={
                        expanded
                            ? undefined
                            : 1
                    }
                    className="mt-3 text-[11px] leading-5 text-[#587C8D]"
                >
                    {review.comment?.trim() ||
                        "Khách hàng không để lại nhận xét."}
                </Text>

                {/* FOOTER */}
                <View className="mt-3 flex-row items-center justify-between">
                    <View
                        className={`rounded-full px-2.5 py-1 ${
                            hasReply
                                ? "bg-[#EEF7F2]"
                                : "bg-[#F8FAFC]"
                        }`}
                    >
                        <Text
                            className={`text-[9px] font-bold ${
                                hasReply
                                    ? "text-[#48836B]"
                                    : "text-[#94A3B8]"
                            }`}
                        >
                            {hasReply
                                ? "Đã phản hồi"
                                : "Chưa phản hồi"}
                        </Text>
                    </View>

                    <View className="flex-row items-center">
                        <Text className="mr-1.5 text-[9px] font-bold text-[#587C8D]">
                            {expanded
                                ? "Thu gọn"
                                : "Xem chi tiết"}
                        </Text>

                        {expanded ? (
                            <ChevronUp
                                size={15}
                                color="#587C8D"
                            />
                        ) : (
                            <ChevronDown
                                size={15}
                                color="#587C8D"
                            />
                        )}
                    </View>
                </View>
            </View>

            {/* =====================================================
             * EXPANDED DETAIL
             * =================================================== */}
            {expanded && (
                <View className="border-t border-[#EDF1F4]">
                    {/* SERVICE PACKAGE */}
                    <View className="px-4 pt-4">
                        <View className="mb-2 flex-row items-center">
                            <PackageCheck
                                size={13}
                                color="#587C8D"
                            />

                            <Text className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-[#587C8D]">
                                Gói dịch vụ đã đặt
                            </Text>
                        </View>

                        <View className="flex-row items-center rounded-xl border border-[#E3E9EE] bg-[#FAFBFC] p-2.5">
                            <ServiceImage
                                uri={
                                    review.serviceImage
                                }
                            />

                            <View className="ml-3 flex-1">
                                <Text
                                    numberOfLines={2}
                                    className="text-[12px] font-bold leading-5 text-[#2F416D]"
                                >
                                    {review.serviceName ??
                                        "Dịch vụ"}
                                </Text>

                                <Text
                                    numberOfLines={2}
                                    className="mt-0.5 text-[10px] leading-4 text-[#587C8D]"
                                >
                                    {review.packageName ??
                                        "Gói dịch vụ"}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* REVIEW IMAGES */}
                    <View className="px-4 pt-4">
                        <View className="mb-2 flex-row items-center">
                            <ImageIcon
                                size={13}
                                color="#587C8D"
                            />

                            <Text className="ml-1.5 text-[10px] font-bold uppercase tracking-wide text-[#587C8D]">
                                Ảnh nghiệm thu của khách
                            </Text>
                        </View>

                        {review.reviewImages &&
                        review.reviewImages.length >
                            0 ? (
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                            >
                                {review.reviewImages.map(
                                    (
                                        image,
                                        index,
                                    ) => (
                                        <RNImage
                                            key={`${review.reviewId}-${index}`}
                                            source={{
                                                uri: resolveImageUrl(
                                                    image,
                                                ),
                                            }}
                                            resizeMode="cover"
                                            className="mr-2 h-20 w-20 rounded-xl bg-[#F1F5F9]"
                                        />
                                    ),
                                )}
                            </ScrollView>
                        ) : (
                            <View className="items-center rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] py-4">
                                <ImageIcon
                                    size={18}
                                    color="#94A3B8"
                                />

                                <Text className="mt-1.5 text-[9px] font-semibold text-[#94A3B8]">
                                    Khách hàng không đính kèm hình ảnh
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* PROVIDER REPLY */}
                    <View className="px-4 pt-4">
                        {hasReply ? (
                            <View className="rounded-xl border border-[#CBD9E6] bg-[#EAF0F6] p-3">
                                <View className="flex-row items-center">
                                    <Store
                                        size={14}
                                        color="#2F416D"
                                    />

                                    <Text className="ml-1.5 text-[10px] font-bold text-[#2F416D]">
                                        Phản hồi từ nhà cung cấp
                                    </Text>
                                </View>

                                <Text className="mt-2 text-[11px] leading-5 text-[#475569]">
                                    {review.reply}
                                </Text>
                            </View>
                        ) : (
                            <View className="flex-row items-center rounded-xl border border-dashed border-[#DDE5EC] bg-[#FAFAFA] p-3">
                                <Store
                                    size={14}
                                    color="#94A3B8"
                                />

                                <Text className="ml-2 flex-1 text-[10px] leading-4 text-[#94A3B8]">
                                    Đang chờ phản hồi chính thức từ nhà cung cấp.
                                </Text>
                            </View>
                        )}
                    </View>

                    {/* DATE */}
                    <View className="mx-4 mt-4 flex-row items-center border-t border-[#EDF1F4] py-3">
                        <CalendarDays
                            size={12}
                            color="#94A3B8"
                        />

                        <Text className="ml-1.5 text-[9px] text-[#94A3B8]">
                            {formatDate(
                                review.createdAt,
                            )}
                        </Text>
                    </View>
                </View>
            )}
        </Pressable>
    );
}

function ServiceImage({
    uri,
}: {
    uri?: string | null;
}) {
    if (!uri) {
        return (
            <View className="h-16 w-16 items-center justify-center rounded-xl bg-[#EEF2F7]">
                <PackageCheck
                    size={20}
                    color="#94A3B8"
                />
            </View>
        );
    }

    return (
        <RNImage
            source={{
                uri: resolveImageUrl(
                    uri,
                ),
            }}
            resizeMode="cover"
            className="h-16 w-16 rounded-xl bg-[#EEF2F7]"
        />
    );
}

function resolveImageUrl(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    if (
        value.startsWith(
            "http://",
        ) ||
        value.startsWith(
            "https://",
        )
    ) {
        return value;
    }

    const normalizedPath =
        value.startsWith("/")
            ? value
            : `/${value}`;

    return `${API_BASE_URL}${normalizedPath}`;
}

function getInitial(
    name?: string | null,
) {
    const value =
        name?.trim();

    if (!value) {
        return "K";
    }

    return value
        .charAt(0)
        .toUpperCase();
}

function formatDate(
    value?: string | null,
) {
    if (!value) {
        return "Chưa có thời gian";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có thời gian";
    }

    return date.toLocaleDateString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}