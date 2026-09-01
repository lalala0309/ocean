import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ArrowLeft,
} from "lucide-react-native";
import {
    useMemo,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import ProviderServiceGrid from "../../../components/admin/providers/detail/ProviderServiceGrid";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    ProviderService,
} from "../../../types/admin/providerDetail";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminProviderCategoryServices"
    >;

const mockServices: ProviderService[] = [
    {
        serviceId: 1001,
        categoryId: 1,
        serviceName: "Vệ sinh nhà theo giờ",
        description:
            "Vệ sinh phòng khách, phòng ngủ, bếp và khu vực sinh hoạt.",
        imageUrl:
            "https://picsum.photos/seed/service-1001/700/700",
        price: 150000,
        originalPrice: 180000,
        rating: 4.9,
        reviewCount: 52,
        bookingCount: 86,
        estimatedDuration: "2 - 3 giờ",
        status: "ACTIVE",
    },
    {
        serviceId: 1002,
        categoryId: 1,
        serviceName: "Vệ sinh căn hộ",
        description:
            "Vệ sinh căn hộ diện tích từ 40 đến 80m².",
        imageUrl:
            "https://picsum.photos/seed/service-1002/700/700",
        price: 350000,
        originalPrice: null,
        rating: 4.8,
        reviewCount: 34,
        bookingCount: 61,
        estimatedDuration: "3 - 4 giờ",
        status: "ACTIVE",
    },
    {
        serviceId: 1003,
        categoryId: 2,
        serviceName: "Vệ sinh máy lạnh",
        description:
            "Làm sạch dàn lạnh, lưới lọc và kiểm tra máy.",
        imageUrl:
            "https://picsum.photos/seed/service-1003/700/700",
        price: 120000,
        originalPrice: 150000,
        rating: 4.7,
        reviewCount: 28,
        bookingCount: 49,
        estimatedDuration: "45 - 60 phút",
        status: "ACTIVE",
    },
    {
        serviceId: 1004,
        categoryId: 3,
        serviceName: "Giặt sofa tại nhà",
        description:
            "Giặt sofa vải, khử mùi và làm sạch bụi bẩn.",
        imageUrl:
            "https://picsum.photos/seed/service-1004/700/700",
        price: 300000,
        originalPrice: 350000,
        rating: 4.6,
        reviewCount: 19,
        bookingCount: 37,
        estimatedDuration: "2 giờ",
        status: "ACTIVE",
    },
    {
        serviceId: 1005,
        categoryId: 3,
        serviceName: "Vệ sinh nệm",
        description:
            "Hút bụi, giặt và khử khuẩn nệm tại nhà.",
        imageUrl:
            "https://picsum.photos/seed/service-1005/700/700",
        price: 250000,
        originalPrice: null,
        rating: 4.5,
        reviewCount: 15,
        bookingCount: 26,
        estimatedDuration: "1 - 2 giờ",
        status: "ACTIVE",
    },
    {
        serviceId: 1006,
        categoryId: 4,
        serviceName:
            "Tổng vệ sinh sau xây dựng",
        description:
            "Vệ sinh chuyên sâu sau khi xây dựng hoặc sửa chữa.",
        imageUrl:
            "https://picsum.photos/seed/service-1006/700/700",
        price: 1200000,
        originalPrice: 1350000,
        rating: 4.9,
        reviewCount: 16,
        bookingCount: 22,
        estimatedDuration: "6 - 8 giờ",
        status: "PENDING",
    },
];

export default function AdminProviderCategoryServicesScreen({
    navigation,
    route,
}: Props) {
    const services =
        useMemo(() => {
            return mockServices.filter(
                (service) =>
                    service.categoryId ===
                    route.params.categoryId,
            );
        }, [
            route.params.categoryId,
        ]);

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
                            strokeWidth={2.3}
                        />
                    </Pressable>

                    <Text
                        numberOfLines={1}
                        className="flex-1 text-xl font-black text-white"
                    >
                        {
                            route.params.categoryName
                        }
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-4 pb-8 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
            >
                <View className="mb-3">
                    <Text className="text-lg font-black text-text">
                        Tất cả dịch vụ
                    </Text>

                    <Text className="mt-1 text-sm text-text-secondary">
                        {services.length} dịch vụ thuộc danh mục{" "}
                        {route.params.categoryName}
                    </Text>
                </View>

                {services.length === 0 ? (
                    <AdminEmptyState
                        title="Chưa có dịch vụ"
                        description="Nhà cung cấp chưa tạo dịch vụ nào trong danh mục này."
                        compact
                    />
                ) : (
                    <ProviderServiceGrid
                        services={services}
                        onPressService={(service) => {
                            navigation.navigate(
                                "AdminProviderServiceDetail",
                                {
                                    providerId:
                                        route.params.providerId,
                                    serviceId:
                                        service.serviceId,
                                },
                            );
                        }}
                    />
                )}
            </ScrollView>
        </AdminLayout>
    );
}
