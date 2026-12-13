import {
    ArrowLeft,
    BadgePercent,
    CalendarDays,
    Edit3,
    Plus,
    Trash2,
} from "lucide-react-native";

import {
    useCallback,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    Switch,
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
    deletePackageDiscount,
    getPackagesByService,
    getServiceDiscounts,
    updatePackageDiscountStatus,
    type PackageDiscount,
    type ProviderServicePackage,
} from "../../../api/ServiceApi";

import DiscountFormModal from "../../../components/provider/services/DiscountFormModal";

import {
    formatDateTimeVN,
    formatDiscountValue,
    getDiscountStatus,
} from "../../../utils/serviceFormat";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderServiceDiscounts"
    >;

const PAGE_SIZE = 10;

export default function ProviderServiceDiscountsScreen({
    navigation,
    route,
}: Props) {
    const {
        serviceId,
        serviceName,
    } = route.params;

    const [discounts, setDiscounts] =
        useState<PackageDiscount[]>([]);

    const [packages, setPackages] =
        useState<ProviderServicePackage[]>([]);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [visibleCount, setVisibleCount] =
        useState(PAGE_SIZE);

    const [formVisible, setFormVisible] =
        useState(false);

    const [editing, setEditing] =
        useState<PackageDiscount | null>(null);

    const [busyId, setBusyId] =
        useState<number | null>(null);

    const loadData =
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

                    const [
                        discountData,
                        packageData,
                    ] = await Promise.all([
                        getServiceDiscounts(
                            serviceId,
                        ),
                        getPackagesByService(
                            serviceId,
                        ),
                    ]);

                    setDiscounts(
                        Array.isArray(
                            discountData,
                        )
                            ? (discountData as PackageDiscount[])
                            : [],
                    );

                    setPackages(
                        Array.isArray(
                            packageData,
                        )
                            ? packageData
                            : [],
                    );

                    setVisibleCount(
                        PAGE_SIZE,
                    );
                } catch (loadError) {
                    console.error(
                        "LOAD DISCOUNTS ERROR:",
                        loadError,
                    );

                    setError(
                        "Không thể tải danh sách giảm giá.",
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
            void loadData();
        }, [loadData]),
    );

    // Tra tên gói theo id
    const packageNameById =
        useMemo(() => {
            const map =
                new Map<number, string>();

            packages.forEach(
                (item) => {
                    map.set(
                        item.packageId,
                        item.name,
                    );
                },
            );

            return map;
        }, [packages]);

    const visibleItems =
        useMemo(
            () =>
                discounts.slice(
                    0,
                    visibleCount,
                ),
            [
                discounts,
                visibleCount,
            ],
        );

    const hasMore =
        visibleCount <
        discounts.length;

    const handleLoadMore = () => {
        if (hasMore) {
            setVisibleCount(
                (current) =>
                    current + PAGE_SIZE,
            );
        }
    };

    const openCreate = () => {
        setEditing(null);
        setFormVisible(true);
    };

    const openEdit = (
        item: PackageDiscount,
    ) => {
        setEditing(item);
        setFormVisible(true);
    };

    const handleSaved = () => {
        setFormVisible(false);
        setEditing(null);
        void loadData(true);
    };

    const handleToggle =
        async (
            item: PackageDiscount,
        ) => {
            try {
                setBusyId(
                    item.packageDiscountId,
                );

                const updated =
                    (await updatePackageDiscountStatus(
                        item.packageDiscountId,
                        !item.isActive,
                    )) as PackageDiscount;

                setDiscounts(
                    (current) =>
                        current.map(
                            (row) =>
                                row.packageDiscountId ===
                                item.packageDiscountId
                                    ? {
                                        ...row,
                                        ...updated,
                                    }
                                    : row,
                        ),
                );
            } catch (toggleError: any) {
                console.error(
                    "TOGGLE DISCOUNT ERROR:",
                    toggleError,
                );

                Alert.alert(
                    "Lỗi",
                    toggleError?.response
                        ?.data?.message ??
                        "Không thể đổi trạng thái.",
                );
            } finally {
                setBusyId(null);
            }
        };

    const handleDelete = (
        item: PackageDiscount,
    ) => {
        Alert.alert(
            "Xóa giảm giá",
            "Bạn có chắc muốn xóa chương trình giảm giá này?",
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
                            setBusyId(
                                item.packageDiscountId,
                            );

                            await deletePackageDiscount(
                                item.packageDiscountId,
                            );

                            setDiscounts(
                                (current) =>
                                    current.filter(
                                        (row) =>
                                            row.packageDiscountId !==
                                            item.packageDiscountId,
                                    ),
                            );
                        } catch (deleteError: any) {
                            console.error(
                                "DELETE DISCOUNT ERROR:",
                                deleteError,
                            );

                            Alert.alert(
                                "Không thể xóa",
                                deleteError?.response
                                    ?.data?.message ??
                                    "Không thể xóa giảm giá.",
                            );
                        } finally {
                            setBusyId(null);
                        }
                    },
                },
            ],
        );
    };

    const renderItem = ({
        item,
    }: {
        item: PackageDiscount;
    }) => {
        const status =
            getDiscountStatus(item);

        const target =
            item.scope === "SERVICE"
                ? "Toàn dịch vụ"
                : `Gói: ${
                    packageNameById.get(
                        Number(
                            item.packageId,
                        ),
                    ) ??
                    `#${item.packageId}`
                }`;

        const busy =
            busyId ===
            item.packageDiscountId;

        return (
            <View className="mx-4 mb-2.5 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                {/* Mức ưu đãi và phạm vi áp dụng */}
                <View className="flex-row items-center gap-2.5">
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EDF3FB]">
                        <BadgePercent size={20} color="#5275A5" />
                    </View>

                    <View className="flex-1">
                        <Text className="text-[17px] font-bold text-[#2F416D]">
                            Giảm {formatDiscountValue(item)}
                        </Text>

                        <Text className="mt-0.5 text-[11px] font-medium text-[#475569]">
                            {target}
                        </Text>
                    </View>

                    <View className={`max-w-[36%] rounded-lg px-2 py-1 ${status.className}`}>
                        <Text className={`text-center text-[10px] font-semibold ${status.textClassName}`}>
                            {status.label}
                        </Text>
                    </View>
                </View>

                {/* Thời gian áp dụng */}
                <View className="mt-3 flex-row items-center rounded-xl bg-[#F5F8FB] px-3 py-2.5">
                    <CalendarDays size={15} color="#587C8D" />

                    <Text className="ml-2 flex-1 text-[11px] leading-[17px] text-[#475569]">
                        {formatDateTimeVN(item.startAt)} - {formatDateTimeVN(item.endAt)}
                    </Text>
                </View>

                {/* Bật tắt, chỉnh sửa và xóa ưu đãi */}
                <View className="mt-2.5 flex-row items-center justify-between border-t border-[#EDF2F5] pt-2.5">
                    <View className="flex-row items-center">
                        <Switch
                            value={item.isActive}
                            disabled={busy}
                            onValueChange={() => void handleToggle(item)}
                            trackColor={{ true: "#2F416D", false: "#CBD5E1" }}
                            accessibilityLabel={item.isActive ? "Đang bật" : "Đang tắt"}
                        />

                        <Text className="ml-1.5 text-[11px] font-medium text-[#475569]">
                            {item.isActive ? "Đang bật" : "Đang tắt"}
                        </Text>
                    </View>

                    <View className="flex-row gap-2">
                        <Pressable
                            onPress={() => openEdit(item)}
                            disabled={busy}
                            accessibilityLabel="Chỉnh sửa giảm giá"
                            hitSlop={4}
                            className="h-9 w-9 items-center justify-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] active:opacity-70"
                            style={{ opacity: busy ? 0.5 : 1 }}
                        >
                            <Edit3 size={15} color="#2F416D" />
                        </Pressable>

                        <Pressable
                            onPress={() => handleDelete(item)}
                            disabled={busy}
                            accessibilityLabel="Xóa giảm giá"
                            hitSlop={4}
                            className="h-9 w-9 items-center justify-center rounded-xl border border-[#F0DDE0] bg-[#FFF7F8] active:opacity-70"
                            style={{ opacity: busy ? 0.5 : 1 }}
                        >
                            <Trash2 size={15} color="#B45360" />
                        </Pressable>
                    </View>
                </View>
            </View>
        );
    };

    return (
        <ProviderLayout>
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-4 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
                >
                    <ArrowLeft
                        size={18}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                        Giảm giá
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-0.5 text-[17px] font-semibold text-white"
                    >
                        {serviceName ??
                            `Dịch vụ #${serviceId}`}
                    </Text>
                </View>

                <Pressable
                    onPress={openCreate}
                    className="flex-row items-center rounded-xl bg-white px-3 py-2.5 active:opacity-80"
                >
                    <Plus
                        size={15}
                        color="#2F416D"
                    />
                    <Text className="ml-1 text-[11px] font-semibold text-[#2F416D]">
                        Thêm
                    </Text>
                </Pressable>
            </View>

            <View className="flex-1 bg-[#F5EFEB]">
                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="small"
                            color="#2F416D"
                        />
                    </View>
                ) : (
                    <FlatList
                        data={visibleItems}
                        keyExtractor={(item) =>
                            String(
                                item.packageDiscountId,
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
                            void loadData(true)
                        }
                        contentContainerStyle={{
                            paddingTop: 14,
                            paddingBottom: 32,
                        }}
                        ListHeaderComponent={
                            error ? (
                                <Text className="mx-4 mb-3 rounded-xl border border-red-100 bg-white p-3 text-[11px] font-medium text-red-700">
                                    {error}
                                </Text>
                            ) : undefined
                        }
                        ListEmptyComponent={
                            error ? undefined : (
                                <View className="mx-4 items-center rounded-2xl border border-[#D9E6F2] bg-white px-4 py-8">
                                    <BadgePercent
                                        size={26}
                                        color="#587C8D"
                                    />
                                    <Text className="mt-2 text-[13px] font-semibold text-[#2F416D]">
                                        Chưa có chương trình giảm giá
                                    </Text>
                                    <Text className="mt-1 text-center text-[11px] text-[#475569]">
                                        Bấm "Thêm" để tạo ưu đãi đầu tiên.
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

            <DiscountFormModal
                visible={formVisible}
                serviceId={serviceId}
                packages={packages}
                editing={editing}
                onClose={() => {
                    setFormVisible(false);
                    setEditing(null);
                }}
                onSaved={handleSaved}
            />
        </ProviderLayout>
    );
}
