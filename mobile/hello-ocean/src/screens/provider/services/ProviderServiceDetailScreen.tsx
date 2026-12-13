import {
    ArrowLeft,
    BadgePercent,
    ChevronDown,
    ChevronRight,
    Clock3,
    Edit3,
    Package,
    Plus,
    Star,
    Trash2,
} from "lucide-react-native";

import {
    useCallback,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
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
    deletePackage,
    deleteService,
    getPackagesByService,
    getServiceById,
} from "../../../api/ServiceApi";

import {
    getServiceImageUrl,
} from "../../../utils/serviceFormat";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServiceDetail"
    >;

type ServiceDetail = {
    serviceId: number;
    providerId: number;

    categoryId: number;
    categoryName: string;

    parentCategoryId?: number | null;
    parentCategoryName?: string | null;

    name: string;
    shortDescription?: string | null;
    description?: string | null;

    imageUrl?: string | null;
    images?: unknown[] | null;

    isActive: boolean;

    condition?: string | null;
    notes?: string | null;
    policy?: string | null;
    steps?: string | null;

    ratingAvg?: number | null;
    ratingCount?: number | null;
    bookingCount?: number | null;

    hasDiscount?: boolean;

    discountScope?: string | null;
    discountType?: string | null;
    discountValue?: number | null;

    originalMinPrice?: number | null;
    discountedMinPrice?: number | null;

    createdAt?: string;
    updatedAt?: string;
};

type ServicePackage = {
    packageId: number;
    serviceId: number;
    serviceName?: string;

    name: string;
    description?: string | null;

    basePrice: number;
    originalPrice?: number | null;
    discountedPrice?: number | null;

    durationMinutes: number;
    unit?: string | null;

    isActive: boolean;

    hasDiscount?: boolean;
    discountAmount?: number | null;
    discountType?: string | null;
    discountValue?: number | null;

    ratingAvg?: number | null;
    ratingCount?: number | null;
    bookingCount?: number | null;
};



function formatCurrency(
    value?: number | null,
) {
    return new Intl.NumberFormat(
        "vi-VN",
    ).format(value ?? 0) + "đ";
}

function formatDuration(
    minutes?: number | null,
) {
    if (!minutes) {
        return "Chưa thiết lập";
    }

    if (
        minutes >= 1440 &&
        minutes % 1440 === 0
    ) {
        const days =
            minutes / 1440;

        return `${days} ngày`;
    }

    if (
        minutes >= 60 &&
        minutes % 60 === 0
    ) {
        const hours =
            minutes / 60;

        return `${hours} giờ`;
    }

    if (minutes > 60) {
        const hours =
            Math.floor(minutes / 60);

        const remainingMinutes =
            minutes % 60;

        return `${hours} giờ ${remainingMinutes} phút`;
    }

    return `${minutes} phút`;
}

function displayText(
    value?: string | null,
) {
    const text =
        value?.trim();

    return text || "Chưa cập nhật";
}

export default function ProviderServiceDetailScreen({
    navigation,
    route,
}: Props) {
    const {
        serviceId,
    } = route.params;

    const [
        showServiceInfo,
        setShowServiceInfo,
    ] = useState(false);

    const [
        service,
        setService,
    ] =
        useState<ServiceDetail | null>(
            null,
        );

    const [
        packages,
        setPackages,
    ] =
        useState<ServicePackage[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] =
        useState<string | null>(null);
    
        const [
        deletingService,
        setDeletingService,
    ] = useState(false);

    const loadDetail =
        useCallback(async () => {
            try {
                setLoading(true);
                setError(null);

                const [
                    serviceData,
                    packageData,
                ] = await Promise.all([
                    getServiceById(serviceId),
                    getPackagesByService(serviceId),
                ]);

                const typedService =
                    serviceData as ServiceDetail;

                const typedPackages =
                    packageData as ServicePackage[];

                console.log(
                    "SERVICE DETAIL DATA:",
                    typedService,
                );

                console.log(
                    "SERVICE DETAIL PACKAGES:",
                    typedPackages,
                );

                setService(typedService);

                setPackages(
                    Array.isArray(typedPackages)
                        ? typedPackages
                        : [],
                );
            } catch (loadError) {
                console.error(
                    "LOAD SERVICE DETAIL ERROR:",
                    loadError,
                );

                setError(
                    "Không thể tải thông tin dịch vụ.",
                );
            } finally {
                setLoading(false);
            }
        }, [serviceId]);

    const handleDeletePackage = (
        packageId: number,
        packageName: string,
    ) => {
        Alert.alert(
            "Xóa gói dịch vụ",
            `Bạn có chắc muốn xóa "${packageName}" không?`,
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xóa",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deletePackage(
                                packageId,
                            );

                            Alert.alert(
                                "Thành công",
                                "Đã xóa gói dịch vụ.",
                            );

                            await loadDetail();
                        } catch (deleteError: any) {
                            console.error(
                                "DELETE PACKAGE ERROR:",
                                deleteError,
                            );

                            Alert.alert(
                                "Không thể xóa",
                                deleteError?.response
                                    ?.data?.message ??
                                    "Không thể xóa gói dịch vụ. Vui lòng thử lại.",
                            );
                        }
                    },
                },
            ],
        );
    };

    const handleDeleteService = () => {
        if (!service || deletingService) {
            return;
        }

        Alert.alert(
            "Xóa dịch vụ",
            `Xóa "${service.name}"? Các gói bên trong cũng sẽ bị gỡ.`,
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xóa",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            setDeletingService(true);

                            await deleteService(service.serviceId);

                            Alert.alert("Thành công", "Đã xóa dịch vụ.");

                            navigation.goBack();
                        } catch (deleteError: any) {
                            console.error("DELETE SERVICE ERROR:", deleteError);

                            Alert.alert(
                                "Không thể xóa",
                                deleteError?.response?.data?.message ??
                                    "Dịch vụ có thể đang gắn với đơn hoặc dữ liệu khác. Hãy chuyển sang Tạm dừng thay vì xóa.",
                            );

                            setDeletingService(false);
                        }
                    },
                },
            ],
        );
    };

    /*
     * Khi quay lại từ màn chỉnh sửa,
     * tự tải lại dữ liệu mới.
     */
    useFocusEffect(
        useCallback(() => {
            void loadDetail();
        }, [loadDetail]),
    );

    if (loading && !service) {
        return (
            <ProviderLayout>
                <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                    <Pressable
                        onPress={() =>
                            navigation.goBack()
                        }
                        className="h-9 w-9 items-center justify-center rounded-xl bg-white/10"
                    >
                        <ArrowLeft
                            size={18}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-semibold text-white">
                        Chi tiết dịch vụ
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[11px] text-[#475569]">
                        Đang tải dịch vụ...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    if (!service) {
        return (
            <ProviderLayout>
                <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                    <Pressable
                        onPress={() =>
                            navigation.goBack()
                        }
                        className="h-9 w-9 items-center justify-center rounded-xl bg-white/10"
                    >
                        <ArrowLeft
                            size={18}
                            color="#FFFFFF"
                        />
                    </Pressable>

                    <Text className="ml-3 text-[17px] font-semibold text-white">
                        Chi tiết dịch vụ
                    </Text>
                </View>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB] px-6">
                    <Text className="text-center text-[12px] font-semibold text-red-700">
                        {error ??
                            "Không tìm thấy dịch vụ."}
                    </Text>

                    <Pressable
                        onPress={() =>
                            void loadDetail()
                        }
                        className="mt-4 rounded-xl bg-[#2F416D] px-4 py-3"
                    >
                        <Text className="text-[11px] font-semibold text-white">
                            Thử lại
                        </Text>
                    </Pressable>
                </View>
            </ProviderLayout>
        );
    }

    const imageUrl =
        getServiceImageUrl(
            service.imageUrl,
        );

    const rating =
        Number(
            service.ratingAvg ?? 0,
        );

    const reviewCount =
        Number(
            service.ratingCount ?? 0,
        );

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                        active:bg-white/20
                    "
                >
                    <ArrowLeft
                        size={18}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                        Chi tiết dịch vụ
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-0.5 text-[17px] font-semibold text-white"
                    >
                        {service.name}
                    </Text>
                </View>

                <View
                    className={`
                        rounded-full
                        px-3
                        py-1.5
                        ${
                            service.isActive
                                ? "bg-emerald-50"
                                : "bg-slate-100"
                        }
                    `}
                >
                    <Text
                        className={`
                            text-[10px]
                            font-semibold
                            ${
                                service.isActive
                                    ? "text-emerald-700"
                                    : "text-slate-600"
                            }
                        `}
                    >
                        {service.isActive
                            ? "Hoạt động"
                            : "Tạm dừng"}
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingBottom: 32,
                }}
            >
                {/* HERO */}
                <View className="px-4 pt-4">
                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        {imageUrl ? (
                            <Image
                                source={{
                                    uri: imageUrl,
                                }}
                                className="h-[160px] w-full bg-slate-100"
                                resizeMode="cover"
                            />
                        ) : (
                            <View className="h-[160px] w-full items-center justify-center bg-slate-100">
                                <Package
                                    size={30}
                                    color="#94A3B8"
                                />

                                <Text className="mt-2 text-[10px] text-slate-600">
                                    Chưa có ảnh dịch vụ
                                </Text>
                            </View>
                        )}

                        <View className="p-3.5">
                            <View className="flex-row items-start justify-between">
                                <View className="flex-1 pr-3">
                                    <View className="self-start rounded-full bg-[#EEF2F7] px-2.5 py-1">
                                        <Text className="text-[10px] font-semibold text-[#2F416D]">
                                            {service.categoryName}
                                        </Text>
                                    </View>

                                    <Text className="mt-2.5 text-[17px] font-semibold text-[#2F416D]">
                                        {service.name}
                                    </Text>

                                    <Text className="mt-1.5 text-[11px] leading-5 text-[#475569]">
                                        {displayText(
                                            service.shortDescription,
                                        )}
                                    </Text>
                                </View>

                                <View className="items-end">
                                    <View className="flex-row items-center">
                                        <Star
                                            size={15}
                                            color="#D97706"
                                        />

                                        <Text className="ml-1 text-[15px] font-bold text-[#2F416D]">
                                            {rating.toFixed(
                                                1,
                                            )}
                                        </Text>
                                    </View>

                                    <Text className="mt-1 text-[10px] text-[#475569]">
                                        {reviewCount} đánh giá
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                {/* THÔNG TIN */}
                <View className="mt-4 px-4">
                    <Pressable
                        onPress={() =>
                            setShowServiceInfo(
                                (
                                    previous,
                                ) =>
                                    !previous,
                            )
                        }
                        className="
                            flex-row
                            items-center
                            justify-between
                            rounded-2xl
                            border
                            border-[#D9E6F2]
                            bg-white
                            px-4
                            py-3
                            active:opacity-80
                        "
                    >
                        <View className="flex-1 pr-3">
                            <Text className="text-[14px] font-semibold text-[#2F416D]">
                                Thông tin dịch vụ
                            </Text>

                            <Text className="mt-1 text-[10px] text-[#475569]">
                                Mô tả, quy trình, chính sách và điều kiện
                            </Text>
                        </View>

                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                            {showServiceInfo ? (
                                <ChevronDown
                                    size={18}
                                    color="#2F416D"
                                />
                            ) : (
                                <ChevronRight
                                    size={18}
                                    color="#2F416D"
                                />
                            )}
                        </View>
                    </Pressable>

                    {showServiceInfo && (
                        <View className="mt-2 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                            <DetailBlock
                                title="Mô tả chi tiết"
                                value={displayText(
                                    service.description,
                                )}
                            />

                            <Divider />

                            <DetailBlock
                                title="Quy trình thực hiện"
                                value={displayText(
                                    service.steps,
                                )}
                            />

                            <Divider />

                            <DetailBlock
                                title="Lưu ý"
                                value={displayText(
                                    service.notes,
                                )}
                            />

                            <Divider />

                            <DetailBlock
                                title="Chính sách"
                                value={displayText(
                                    service.policy,
                                )}
                            />

                            <Divider />

                            <DetailBlock
                                title="Điều kiện áp dụng"
                                value={displayText(
                                    service.condition,
                                )}
                            />
                        </View>
                    )}
                </View>

                {/* PACKAGES */}
                <View className="mt-4">
                    <View className="mb-3 flex-row items-center justify-between px-4">
                        <View>
                            <Text className="text-[14px] font-semibold text-[#2F416D]">
                                Gói dịch vụ
                            </Text>

                            <Text className="mt-1 text-[10px] text-[#475569]">
                                {packages.length} gói đang được cấu hình
                            </Text>
                        </View>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "ADD PACKAGE PRESSED:",
                                    service.serviceId,
                                );

                                navigation.navigate(
                                    "ProviderServicePackageForm",
                                    {
                                        serviceId:
                                            service.serviceId,
                                    },
                                );
                            }}
                            className="flex-row items-center rounded-xl bg-[#2F416D] px-3 py-2.5 active:opacity-80"
                        >
                            <Plus
                                size={15}
                                color="#FFFFFF"
                            />

                            <Text className="ml-1.5 text-[10px] font-semibold text-white">
                                Thêm gói
                            </Text>
                        </Pressable>
                    </View>

                    {packages.length >
                    0 ? (
                        <View className="gap-2.5 px-4">
                            {packages.map(
                                (
                                    item,
                                ) => (
                                    <PackageCard
                                        key={item.packageId}
                                        item={item}
                                        onEdit={() =>
                                            navigation.navigate(
                                                "ProviderServicePackageForm",
                                                {
                                                    serviceId:
                                                        service.serviceId,
                                                    packageId:
                                                        item.packageId,
                                                },
                                            )
                                        }
                                        onDelete={() =>
                                            handleDeletePackage(
                                                item.packageId,
                                                item.name,
                                            )
                                        }
                                    />
                                ),
                            )}
                        </View>
                    ) : (
                        <View className="mx-4 items-center rounded-2xl border border-[#D9E6F2] bg-white px-4 py-8">
                            <Package
                                size={30}
                                color="#94A3B8"
                            />

                            <Text className="mt-2 text-[11px] font-semibold text-[#2F416D]">
                                Chưa có gói dịch vụ
                            </Text>

                            <Text className="mt-1 text-center text-[10px] text-[#475569]">
                                Hãy thêm gói đầu tiên cho dịch vụ này.
                            </Text>
                        </View>
                    )}
                </View>

                {/* MANAGEMENT */}
                <Section title="Quản lý">
                    <ManagementItem
                        icon={
                            <Edit3
                                size={18}
                                color="#2F416D"
                            />
                        }
                        title="Chỉnh sửa dịch vụ"
                        description="Cập nhật thông tin và hình ảnh dịch vụ"
                        onPress={() =>
                            navigation.navigate(
                                "ProviderServiceForm",
                                {
                                    serviceId:
                                        service.serviceId,
                                },
                            )
                        }
                    />

                    <Divider />

                    <ManagementItem
                        icon={
                            <BadgePercent
                                size={18}
                                color="#2F416D"
                            />
                        }
                        title="Giảm giá"
                        description="Giảm theo gói hoặc toàn dịch vụ"
                        onPress={() =>
                            navigation.navigate("ProviderServiceDiscounts", {
                                serviceId: service.serviceId,
                                serviceName: service.name,
                            })
                        }
                    />

                    <Divider />

                    <ManagementItem
                        icon={
                            <Star
                                size={18}
                                color="#2F416D"
                            />
                        }
                        title="Đánh giá"
                        description={`${reviewCount} đánh giá từ khách hàng`}
                        onPress={() =>
                            navigation.navigate("ProviderServiceReviews", {
                                serviceId: service.serviceId,
                                serviceName: service.name,
                                providerId: service.providerId,
                            })
                        }
                    />
                </Section>

                {/* DANGER */}
                <View className="mt-5 px-4">
                    <Pressable
                        onPress={handleDeleteService}
                        disabled={deletingService}
                        className="flex-row items-center justify-center rounded-2xl border border-[#E8C9CE] bg-white py-3 active:bg-[#FFF4F5]"
                    >                        
                        <Trash2
                            size={17}
                            color="#B45360"
                        />

                        <Text className="ml-2 text-[12px] font-semibold text-red-700">
                            {deletingService ? "Đang xóa..." : "Xóa dịch vụ"}
                        </Text>
                    </Pressable>

                    <Text className="mt-2 px-2 text-center text-[11px] leading-4 text-[#475569]">
                        Chỉ xóa khi dịch vụ không còn được sử dụng
                        trong các đơn hàng liên quan.
                    </Text>
                </View>
            </ScrollView>
        </ProviderLayout>
    );
}

type SectionProps = {
    title: string;
    children: React.ReactNode;
};

function Section({
    title,
    children,
}: SectionProps) {
    return (
        <View className="mt-4 px-4">
            <Text className="mb-3 text-[14px] font-semibold text-[#2F416D]">
                {title}
            </Text>

            <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                {children}
            </View>
        </View>
    );
}

function DetailBlock({
    title,
    value,
}: {
    title: string;
    value: string;
}) {
    return (
        <View>
            <Text className="text-[11px] font-semibold text-[#2F416D]">
                {title}
            </Text>

            <Text className="mt-1.5 text-[11px] leading-5 text-[#475569]">
                {value}
            </Text>
        </View>
    );
}

function PackageCard({
    item,
    onEdit,
    onDelete,
}: {
    item: ServicePackage;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const price =
        item.hasDiscount
            ? item.discountedPrice ??
              item.basePrice
            : item.basePrice;

    return (
        <Pressable className="rounded-2xl border border-[#D9E6F2] bg-white p-3.5 active:opacity-85">
            <View className="flex-row items-start">
                {/* ICON */}
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                    <Package
                        size={20}
                        color="#2F416D"
                    />
                </View>

                {/* NỘI DUNG CHÍNH */}
                <View className="ml-3 flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-[13px] font-semibold text-[#2F416D]"
                    >
                        {item.name}
                    </Text>

                    <Text
                        numberOfLines={2}
                        className="mt-1 text-[11px] leading-4 text-[#475569]"
                    >
                        {displayText(
                            item.description,
                        )}
                    </Text>
                </View>

                {/* TRẠNG THÁI + THAO TÁC */}
                <View className="ml-2 items-end">
                    {/* GIỮ TRẠNG THÁI BÌNH THƯỜNG */}
                    <View
                        className={`rounded-full px-2 py-1 ${
                            item.isActive
                                ? "bg-emerald-50"
                                : "bg-slate-100"
                        }`}
                    >
                        <Text
                            className={`text-[10px] font-semibold ${
                                item.isActive
                                    ? "text-emerald-700"
                                    : "text-slate-600"
                            }`}
                        >
                            {item.isActive
                                ? "Hoạt động"
                                : "Tạm dừng"}
                        </Text>
                    </View>

                    {/* 2 NÚT NHỎ HƠN */}
                    <View className="mt-1.5 flex-row gap-1.5">
                        <Pressable
                            onPress={onEdit}
                            hitSlop={8}
                            className="h-8 w-8 items-center justify-center rounded-lg border border-[#D9E6F2] bg-[#F8FAFC]"
                        >
                            <Edit3
                                size={12}
                                color="#2F416D"
                            />
                        </Pressable>

                        <Pressable
                            onPress={onDelete}
                            hitSlop={8}
                            className="h-8 w-8 items-center justify-center rounded-lg border border-[#F0DDE0] bg-[#FFF4F5]"
                        >
                            <Trash2
                                size={12}
                                color="#B45360"
                            />
                        </Pressable>
                    </View>
                </View>
            </View>

            <View className="mt-3 flex-row items-center justify-between border-t border-[#D9E6F2] pt-2.5">
                <View className="flex-row items-center">
                    <Clock3
                        size={14}
                        color="#587C8D"
                    />

                    <Text className="ml-1.5 text-[10px] font-semibold text-[#475569]">
                        {formatDuration(
                            item.durationMinutes,
                        )}
                    </Text>
                </View>

                <View className="items-end">
                    {item.hasDiscount &&
                        item.originalPrice !=
                            null &&
                        item.originalPrice !==
                            price && (
                            <Text className="text-[10px] text-[#475569] line-through">
                                {formatCurrency(
                                    item.originalPrice,
                                )}
                            </Text>
                        )}

                    <Text className="text-[16px] font-bold text-[#2F416D]">
                        {formatCurrency(
                            price,
                        )}
                    </Text>
                </View>
            </View>
        </Pressable>
    );
}

function ManagementItem({
    icon,
    title,
    description,
    onPress,
}: {
    icon: React.ReactNode;
    title: string;
    description: string;
    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center py-1 active:opacity-60"
        >
            <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                {icon}
            </View>

            <View className="ml-3 flex-1">
                <Text className="text-[12px] font-semibold text-[#2F416D]">
                    {title}
                </Text>

                <Text
                    numberOfLines={1}
                    className="mt-0.5 text-[10px] text-[#475569]"
                >
                    {description}
                </Text>
            </View>

            <ChevronRight
                size={17}
                color="#94A3B8"
            />
        </Pressable>
    );
}

function Divider() {
    return (
        <View className="my-2.5 h-px bg-[#EDF2F5]" />
    );
}