import {
    Search,
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminReviewSummary from "../../../components/admin/reviews/AdminReviewSummary";

import AdminReviewListItem, {
    type AdminReviewListItemData,
    type AdminReviewStatus,
} from "../../../components/admin/reviews/AdminReviewListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type ReviewFilter =
    | "ALL"
    | AdminReviewStatus;

const FILTERS: {
    label: string;
    value: ReviewFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Hiển thị",
            value: "VISIBLE",
        },
        {
            label: "Bị báo cáo",
            value: "REPORTED",
        },
        {
            label: "Cần xem",
            value: "REVIEWING",
        },
        {
            label: "Đã ẩn",
            value: "HIDDEN",
        },
    ];

const MOCK_REVIEWS: AdminReviewListItemData[] =
    [
        {
            id: "RV-0248",

            rating: 1,

            reviewerName:
                "Nguyễn Minh Thư",

            preview:
                "Nhà cung cấp yêu cầu tôi liên hệ riêng và thanh toán ngoài Ocean.",

            status:
                "REPORTED",

            createdAt:
                "08/08/2026 · 20:42",
        },

        {
            id: "RV-0247",

            rating: 5,

            reviewerName:
                "Trần Quốc Huy",

            preview:
                "Dịch vụ rất tốt, nhân viên đến đúng giờ và xử lý nhanh.",

            status:
                "VISIBLE",

            createdAt:
                "08/08/2026 · 19:16",
        },

        {
            id: "RV-0246",

            rating: 1,

            reviewerName:
                "Lê Văn Nam",

            preview:
                "Spam spam spam spam, mọi người đừng đặt dịch vụ này.",

            status:
                "REVIEWING",

            createdAt:
                "08/08/2026 · 18:40",
        },

        {
            id: "RV-0245",

            rating: 2,

            reviewerName:
                "Nguyễn Hoàng",

            preview:
                "Nội dung đánh giá đã được quản trị viên ẩn sau khi xác nhận vi phạm.",

            status:
                "HIDDEN",

            createdAt:
                "08/08/2026 · 17:22",
        },

        {
            id: "RV-0244",

            rating: 4,

            reviewerName:
                "Phạm Thanh An",

            preview:
                "Dịch vụ ổn, thời gian chờ hơi lâu nhưng nhân viên hỗ trợ tốt.",

            status:
                "VISIBLE",

            createdAt:
                "08/08/2026 · 16:08",
        },
    ];

export default function AdminReviewsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedFilter,
        setSelectedFilter,
    ] =
        useState<ReviewFilter>(
            "ALL",
        );

    const filteredReviews =
        selectedFilter === "ALL"
            ? MOCK_REVIEWS
            : MOCK_REVIEWS.filter(
                (review) =>
                    review.status ===
                    selectedFilter,
            );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Quản lý đánh giá"
                subtitle="Theo dõi đánh giá và nội dung vi phạm"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Title */}
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Đánh giá
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Quản lý đánh giá
                        dịch vụ, nội dung
                        bị báo cáo, spam
                        hoặc có dấu hiệu
                        vi phạm.
                    </Text>
                </View>

                {/* Summary */}
                <View className="mb-6">
                    <AdminReviewSummary />
                </View>

                {/* Search */}
                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm đánh giá",
                            );
                        }}
                        className="flex-1 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <Search
                            size={19}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm text-text-secondary"
                        >
                            Tìm Review ID,
                            người dùng,
                            nhà cung cấp...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Mở bộ lọc nâng cao",
                            );
                        }}
                        className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-white active:bg-cream"
                    >
                        <SlidersHorizontal
                            size={20}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>

                {/* Filters */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-5"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {FILTERS.map(
                        (filter) => {
                            const active =
                                selectedFilter ===
                                filter.value;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        setSelectedFilter(
                                            filter.value,
                                        );
                                    }}
                                    className={`rounded-xl border px-4 py-2 ${active
                                        ? "border-primary bg-primary"
                                        : "border-border bg-white"
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-bold ${active
                                            ? "text-white"
                                            : "text-text-secondary"
                                            }`}
                                    >
                                        {
                                            filter.label
                                        }
                                    </Text>
                                </Pressable>
                            );
                        },
                    )}
                </ScrollView>

                {/* Result */}
                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-black text-text">
                        {
                            filteredReviews.length
                        }{" "}
                        đánh giá
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Mới nhất trước
                    </Text>
                </View>

                {/* List */}
                {filteredReviews.map(
                    (review) => (
                        <AdminReviewListItem
                            key={
                                review.id
                            }
                            review={
                                review
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminReviewDetail",
                                    {
                                        reviewId:
                                            review.id,
                                    },
                                );
                            }}
                        />
                    ),
                )}

                {/* Empty */}
                {filteredReviews.length ===
                    0 && (
                        <View className="mb-5 items-center rounded-2xl border border-border bg-white px-5 py-10">
                            <Text className="text-sm font-black text-text">
                                Không có đánh giá
                            </Text>

                            <Text className="mt-1 text-center text-xs leading-5 text-text-secondary">
                                Không có đánh
                                giá nào thuộc
                                trạng thái đang
                                chọn.
                            </Text>
                        </View>
                    )}

                {/* More */}
                <Pressable
                    onPress={() => {
                        console.log(
                            "Xem thêm đánh giá",
                        );
                    }}
                    className="mb-5 mt-1 items-center justify-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <Text className="text-sm font-bold text-primary">
                        Xem thêm đánh giá
                    </Text>
                </Pressable>
            </AdminScreenContainer>
        </AdminLayout>
    );
}
