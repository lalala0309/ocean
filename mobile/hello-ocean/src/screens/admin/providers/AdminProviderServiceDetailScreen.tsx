import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ArrowLeft,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminSection from "../../../components/admin/AdminSection";
import AdminServiceDescription from "../../../components/admin/providers/service-detail/AdminServiceDescription";
import AdminServiceDetailTabs, {
    type AdminServiceDetailTab,
} from "../../../components/admin/providers/service-detail/AdminServiceDetailTabs";
import AdminServiceGallery from "../../../components/admin/providers/service-detail/AdminServiceGallery";
import AdminServiceOverview from "../../../components/admin/providers/service-detail/AdminServiceOverview";
import AdminServicePackageList from "../../../components/admin/providers/service-detail/AdminServicePackageList";
import AdminServiceReviews from "../../../components/admin/providers/service-detail/AdminServiceReviews";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    AdminProviderServiceDetail,
} from "../../../types/admin/providerServiceDetail";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminProviderServiceDetail"
    >;

const mockServices: AdminProviderServiceDetail[] = [
    {
        serviceId: 1001,
        providerId: 201,

        name:
            "Vệ sinh nhà theo giờ",

        categoryName:
            "Vệ sinh nhà",

        status: "ACTIVE",

        images: [
            {
                imageId: 1,
                imageUrl:
                    "https://picsum.photos/seed/detail-service-1001-1/900/700",
            },
            {
                imageId: 2,
                imageUrl:
                    "https://picsum.photos/seed/detail-service-1001-2/900/700",
            },
            {
                imageId: 3,
                imageUrl:
                    "https://picsum.photos/seed/detail-service-1001-3/900/700",
            },
        ],

        ratingAvg: 4.9,
        ratingCount: 52,
        bookingCount: 86,

        location:
            "Phường An Khánh, Cần Thơ",

        description:
            "Dịch vụ vệ sinh nhà theo giờ dành cho căn hộ và nhà ở. Nhân viên thực hiện dọn dẹp phòng khách, phòng ngủ, khu vực bếp và không gian sinh hoạt.",

        steps:
            "1. Khảo sát khu vực cần vệ sinh.\n2. Chuẩn bị dụng cụ.\n3. Làm sạch từng khu vực.\n4. Kiểm tra và bàn giao.",

        condition:
            "Khách hàng cung cấp nguồn điện và nước trong quá trình thực hiện.",

        policy:
            "Hỗ trợ kiểm tra lại trong vòng 24 giờ nếu chất lượng chưa đạt yêu cầu.",

        notes:
            "Giá có thể thay đổi theo diện tích thực tế và mức độ vệ sinh.",

        packages: [
            {
                packageId: 1,
                name:
                    "Gói 2 giờ",
                description:
                    "Phù hợp căn hộ nhỏ hoặc vệ sinh cơ bản.",
                basePrice: 180000,
                discountedPrice: 150000,
                durationMinutes: 120,
                ratingAvg: 4.9,
                ratingCount: 32,
                bookingCount: 54,
                hasDiscount: true,
            },
            {
                packageId: 2,
                name:
                    "Gói 3 giờ",
                description:
                    "Phù hợp căn hộ từ 50 đến 80m².",
                basePrice: 250000,
                discountedPrice: null,
                durationMinutes: 180,
                ratingAvg: 4.8,
                ratingCount: 20,
                bookingCount: 32,
                hasDiscount: false,
            },
        ],

        reviews: [
            {
                reviewId: 1,
                displayName:
                    "Nguyễn Minh Thư",
                rating: 5,
                comment:
                    "Nhân viên đến đúng giờ, vệ sinh sạch sẽ và làm việc rất cẩn thận.",
                variant:
                    "Gói 2 giờ",
                createdAt:
                    "2026-08-05T09:30:00",
                imageUrls: [
                    "https://picsum.photos/seed/review-1001-1/500/500",
                ],
                helpfulCount: 12,
                helpfulByCurrentUser:
                    false,
                reply:
                    "Cảm ơn bạn đã sử dụng dịch vụ của Minh Anh Home Care.",
                replyAt:
                    "2026-08-05T10:00:00",
            },
            {
                reviewId: 2,
                displayName:
                    "Trần Hoàng Nam",
                rating: 4,
                comment:
                    "Dịch vụ khá tốt, nhân viên thân thiện nhưng đến chậm khoảng 10 phút.",
                variant:
                    "Gói 3 giờ",
                createdAt:
                    "2026-08-03T14:20:00",
                imageUrls: [],
                helpfulCount: 4,
                helpfulByCurrentUser:
                    true,
                reply:
                    "Nhà cung cấp xin ghi nhận góp ý và sẽ cải thiện thời gian di chuyển.",
                replyAt:
                    "2026-08-03T15:10:00",
            },
            {
                reviewId: 3,
                displayName:
                    "Lê Thu Trang",
                rating: 5,
                comment:
                    "Nhà sạch hơn mong đợi, dụng cụ đầy đủ và nhân viên rất lịch sự.",
                variant:
                    "Gói 2 giờ",
                createdAt:
                    "2026-07-30T08:15:00",
                imageUrls: [],
                helpfulCount: 7,
                helpfulByCurrentUser:
                    false,
                reply: null,
                replyAt: null,
            },
        ],

        provider: {
            providerId: 201,
            providerName:
                "Minh Anh Home Care",
            avatarUrl:
                "https://picsum.photos/seed/provider-avatar-201/500/500",
            rating: 4.8,
            responseRate: 98,
            joinedAt:
                "04/08/2026",
            location:
                "Phường An Khánh, Cần Thơ",
        },
    },
];

export default function AdminProviderServiceDetailScreen({
    navigation,
    route,
}: Props) {
    const service =
        useMemo(() => {
            return (
                mockServices.find(
                    (item) =>
                        item.serviceId ===
                        route.params.serviceId,
                ) ??
                mockServices[0]
            );
        }, [
            route.params.serviceId,
        ]);

    const [
        activeTab,
        setActiveTab,
    ] =
        useState<AdminServiceDetailTab>(
            "INFORMATION",
        );

    const [
        reviews,
        setReviews,
    ] = useState(
        service.reviews,
    );

    const toggleHelpful = (
        reviewId: number,
    ) => {
        setReviews((current) =>
            current.map((review) => {
                if (
                    review.reviewId !==
                    reviewId
                ) {
                    return review;
                }

                const helpful =
                    !review.helpfulByCurrentUser;

                return {
                    ...review,
                    helpfulByCurrentUser:
                        helpful,
                    helpfulCount:
                        review.helpfulCount +
                        (helpful ? 1 : -1),
                };
            }),
        );
    };

    return (
        <AdminLayout>
            <View className="bg-primary px-5 py-3">
                <View className="flex-row items-center gap-3">
                    <Pressable
                        onPress={() => {
                            navigation.goBack();
                        }}
                        hitSlop={8}
                        className="h-12 w-12 items-center justify-center rounded-2xl bg-white/15 active:bg-white/25"
                    >
                        <ArrowLeft
                            size={23}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text
                        numberOfLines={1}
                        className="flex-1 text-xl font-black text-white"
                    >
                        Chi tiết dịch vụ
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="pb-10"
                showsVerticalScrollIndicator={
                    false
                }
            >
                <AdminServiceGallery
                    images={service.images}
                />

                <AdminServiceOverview
                    service={service}
                />

                <AdminServiceDetailTabs
                    activeTab={activeTab}
                    packageCount={
                        service.packages
                            .length
                    }
                    reviewCount={
                        reviews.length
                    }
                    onChangeTab={
                        setActiveTab
                    }
                />

                <View className="px-4 pt-4">
                    {activeTab ===
                        "INFORMATION" && (
                            <AdminSection
                                title="Thông tin chi tiết"
                                description="Mô tả, quy trình và chính sách"
                            >
                                <AdminServiceDescription
                                    service={
                                        service
                                    }
                                />
                            </AdminSection>
                        )}

                    {activeTab ===
                        "PACKAGES" && (
                            <AdminSection
                                title="Gói dịch vụ"
                                description={`${service.packages.length} gói đang được cấu hình`}
                            >
                                <AdminServicePackageList
                                    packages={
                                        service.packages
                                    }
                                />
                            </AdminSection>
                        )}

                    {activeTab ===
                        "REVIEWS" && (
                            <AdminSection
                                title="Đánh giá"
                                description={`${reviews.length} đánh giá của khách hàng`}
                            >
                                <AdminServiceReviews
                                    ratingAvg={
                                        service.ratingAvg
                                    }
                                    ratingCount={
                                        service.ratingCount
                                    }
                                    reviews={
                                        reviews
                                    }
                                    onToggleHelpful={
                                        toggleHelpful
                                    }
                                />
                            </AdminSection>
                        )}
                </View>
            </ScrollView>
        </AdminLayout>
    );
}
