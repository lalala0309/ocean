import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminSection from "../../../components/admin/AdminSection";
import ProviderCategoryList from "../../../components/admin/providers/detail/ProviderCategoryList";
import ProviderDiscountServices from "../../../components/admin/providers/detail/ProviderDiscountServices";
import ProviderInformation from "../../../components/admin/providers/detail/ProviderInformation";
import ProviderOwnerNavigation from "../../../components/admin/providers/detail/ProviderOwnerNavigation";
import ProviderServiceGrid from "../../../components/admin/providers/detail/ProviderServiceGrid";
import ProviderStoreHeader from "../../../components/admin/providers/detail/ProviderStoreHeader";
import ProviderStoreTabs, {
    type ProviderStoreTab,
} from "../../../components/admin/providers/detail/ProviderStoreTabs";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    AdminProviderDetail,
} from "../../../types/admin/providerDetail";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminProviderDetail"
    >;

const mockProviders: AdminProviderDetail[] = [
    {
        providerId: 201,

        providerName:
            "Minh Anh Home Care",

        providerType:
            "INDIVIDUAL",

        status:
            "ACTIVE",

        avatarUrl:
            "https://picsum.photos/seed/provider-avatar-201/500/500",

        coverImageUrl:
            "https://picsum.photos/seed/provider-cover-201/1200/600",

        description:
            "Dịch vụ vệ sinh nhà ở, căn hộ, máy lạnh, sofa và nệm tại Cần Thơ. Cam kết phục vụ đúng giờ, minh bạch giá và bảo đảm chất lượng.",

        phone:
            "0912345678",

        email:
            "minhanh.homecare@gmail.com",

        address:
            "123 Nguyễn Văn Cừ, phường An Khánh, Cần Thơ",

        province:
            "Cần Thơ",

        ward:
            "An Khánh",

        joinedAt:
            "04/08/2026",

        rating:
            4.8,

        reviewCount:
            86,

        bookingCount:
            124,

        staffCount:
            0,

        owner: {
            ownerAuthId:
                7,

            fullName:
                "Trần Minh Anh",

            email:
                "minhanh@gmail.com",

            phone:
                "0912345678",

            avatarUrl:
                "https://picsum.photos/seed/owner-201/500/500",
        },

        categories: [
            {
                categoryId:
                    1,
                categoryName:
                    "Vệ sinh nhà",
            },
            {
                categoryId:
                    2,
                categoryName:
                    "Máy lạnh",
            },
            {
                categoryId:
                    3,
                categoryName:
                    "Sofa và nệm",
            },
            {
                categoryId:
                    4,
                categoryName:
                    "Tổng vệ sinh",
            },
        ],

        services: [
            {
                serviceId:
                    1001,
                categoryId:
                    1,

                serviceName:
                    "Vệ sinh nhà theo giờ",

                description:
                    "Vệ sinh phòng khách, phòng ngủ, bếp và các khu vực sinh hoạt.",

                imageUrl:
                    "https://picsum.photos/seed/service-1001/700/700",

                price:
                    150000,

                originalPrice:
                    180000,

                rating:
                    4.9,

                reviewCount:
                    52,

                bookingCount:
                    86,

                estimatedDuration:
                    "2 - 3 giờ",

                status:
                    "ACTIVE",
            },
            {
                serviceId:
                    1002,
                categoryId:
                    1,

                serviceName:
                    "Vệ sinh căn hộ",

                description:
                    "Vệ sinh căn hộ diện tích từ 40 đến 80m².",

                imageUrl:
                    "https://picsum.photos/seed/service-1002/700/700",

                price:
                    350000,

                originalPrice:
                    null,

                rating:
                    4.8,

                reviewCount:
                    34,

                bookingCount:
                    61,

                estimatedDuration:
                    "3 - 4 giờ",

                status:
                    "ACTIVE",
            },
            {
                serviceId:
                    1003,
                categoryId:
                    2,

                serviceName:
                    "Vệ sinh máy lạnh",

                description:
                    "Làm sạch dàn lạnh, lưới lọc và kiểm tra hoạt động của máy.",

                imageUrl:
                    "https://picsum.photos/seed/service-1003/700/700",

                price:
                    120000,

                originalPrice:
                    150000,

                rating:
                    4.7,

                reviewCount:
                    28,

                bookingCount:
                    49,

                estimatedDuration:
                    "45 - 60 phút",

                status:
                    "ACTIVE",
            },
            {
                serviceId:
                    1004,
                categoryId:
                    3,

                serviceName:
                    "Giặt sofa tại nhà",

                description:
                    "Giặt sofa vải, khử mùi và làm sạch bụi bẩn.",

                imageUrl:
                    "https://picsum.photos/seed/service-1004/700/700",

                price:
                    300000,

                originalPrice:
                    350000,

                rating:
                    4.6,

                reviewCount:
                    19,

                bookingCount:
                    37,

                estimatedDuration:
                    "2 giờ",

                status:
                    "ACTIVE",
            },
            {
                serviceId:
                    1005,
                categoryId:
                    3,

                serviceName:
                    "Vệ sinh nệm",

                description:
                    "Hút bụi, giặt và khử khuẩn nệm tại nhà.",

                imageUrl:
                    "https://picsum.photos/seed/service-1005/700/700",

                price:
                    250000,

                originalPrice:
                    null,

                rating:
                    4.5,

                reviewCount:
                    15,

                bookingCount:
                    26,

                estimatedDuration:
                    "1 - 2 giờ",

                status:
                    "ACTIVE",
            },
            {
                serviceId:
                    1006,
                categoryId:
                    4,

                serviceName:
                    "Tổng vệ sinh sau xây dựng",

                description:
                    "Vệ sinh chuyên sâu sau khi xây dựng hoặc sửa chữa.",

                imageUrl:
                    "https://picsum.photos/seed/service-1006/700/700",

                price:
                    1200000,

                originalPrice:
                    1350000,

                rating:
                    4.9,

                reviewCount:
                    16,

                bookingCount:
                    22,

                estimatedDuration:
                    "6 - 8 giờ",

                status:
                    "PENDING",
            },
        ],
    },
];

export default function AdminProviderDetailScreen({
    navigation,
    route,
}: Props) {
    const provider =
        useMemo(() => {
            return (
                mockProviders.find(
                    (item) =>
                        item.providerId ===
                        route.params
                            .providerId,
                ) ??
                mockProviders[0]
            );
        }, [
            route.params.providerId,
        ]);

    const [
        activeTab,
        setActiveTab,
    ] =
        useState<ProviderStoreTab>(
            "INFORMATION",
        );

    const openServiceDetail = (
        serviceId: number,
    ) => {
        navigation.navigate(
            "AdminProviderServiceDetail",
            {
                providerId:
                    provider.providerId,
                serviceId,
            },
        );
    };

    return (
        <AdminLayout>
            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="pb-12"
                showsVerticalScrollIndicator={
                    false
                }
            >
                <ProviderStoreHeader
                    provider={provider}
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <ProviderStoreTabs
                    activeTab={activeTab}
                    onChangeTab={
                        setActiveTab
                    }
                />

                <View className="px-4 pt-4">
                    {activeTab ===
                        "INFORMATION" && (
                            <ProviderInformationTab
                                provider={
                                    provider
                                }
                                onPressOwner={() => {
                                    navigation.navigate(
                                        "AdminUserDetail",
                                        {
                                            userId:
                                                provider.owner
                                                    .ownerAuthId,
                                        },
                                    );
                                }}
                            />
                        )}

                    {activeTab ===
                        "SERVICES" && (
                            <ProviderServicesTab
                                provider={
                                    provider
                                }
                                onPressService={
                                    openServiceDetail
                                }
                            />
                        )}

                    {activeTab ===
                        "CATEGORIES" && (
                            <ProviderCategoriesTab
                                provider={provider}
                                onPressCategory={(
                                    categoryId,
                                    categoryName,
                                ) => {
                                    navigation.navigate(
                                        "AdminProviderCategoryServices",
                                        {
                                            providerId:
                                                provider.providerId,

                                            categoryId,

                                            categoryName,
                                        },
                                    );
                                }}
                            />
                        )}
                </View>
            </ScrollView>
        </AdminLayout>
    );
}

type ProviderInformationTabProps = {
    provider: AdminProviderDetail;
    onPressOwner: () => void;
};

function ProviderInformationTab({
    provider,
    onPressOwner,
}: ProviderInformationTabProps) {
    return (
        <>
            <AdminSection
                title="Thông tin nhà cung cấp"
                description="Thông tin liên hệ và khu vực hoạt động"
            >
                <ProviderInformation
                    provider={provider}
                />
            </AdminSection>

            <AdminSection
                title="Chủ sở hữu"
                description="Tài khoản đang quản lý nhà cung cấp"
            >
                <ProviderOwnerNavigation
                    owner={provider.owner}
                    onPress={onPressOwner}
                />
            </AdminSection>

            <AdminSection
                title="Giới thiệu"
                description="Mô tả hoạt động của nhà cung cấp"
            >
                <View className="rounded-2xl border border-border bg-white p-4">
                    <Text className="text-sm leading-6 text-text">
                        {
                            provider.description
                        }
                    </Text>
                </View>
            </AdminSection>
        </>
    );
}

type ProviderServicesTabProps = {
    provider: AdminProviderDetail;

    onPressService: (
        serviceId: number,
    ) => void;
};

function ProviderServicesTab({
    provider,
    onPressService,
}: ProviderServicesTabProps) {
    return (
        <>
            <View className="mb-6">
                <ProviderDiscountServices
                    services={
                        provider.services
                    }
                    onPressService={(
                        service,
                    ) => {
                        onPressService(
                            service.serviceId,
                        );
                    }}
                />
            </View>

            <AdminSection
                title="Tất cả dịch vụ"
                description={`${provider.services.length} dịch vụ của nhà cung cấp`}
            >
                <ProviderServiceGrid
                    services={
                        provider.services
                    }
                    onPressService={(
                        service,
                    ) => {
                        onPressService(
                            service.serviceId,
                        );
                    }}
                />
            </AdminSection>
        </>
    );
}
type ProviderCategoriesTabProps = {
    provider: AdminProviderDetail;

    onPressCategory: (
        categoryId: number,
        categoryName: string,
    ) => void;
};

function ProviderCategoriesTab({
    provider,
    onPressCategory,
}: ProviderCategoriesTabProps) {
    return (
        <AdminSection
            title="Danh mục"
            description={`${provider.categories.length} loại dịch vụ`}
        >
            <ProviderCategoryList
                categories={
                    provider.categories
                }
                services={
                    provider.services
                }
                onPressCategory={(
                    category,
                ) => {
                    onPressCategory(
                        category.categoryId,
                        category.categoryName,
                    );
                }}
            />
        </AdminSection>
    );
}
