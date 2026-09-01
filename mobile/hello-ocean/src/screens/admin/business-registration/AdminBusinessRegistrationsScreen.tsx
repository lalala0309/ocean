import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    Building2,
    CalendarDays,
    Store
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminAvatar from "../../../components/admin/common/AdminAvatar";
import AdminBadge, {
    type AdminBadgeVariant,
} from "../../../components/admin/common/AdminBadge";
import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";
import AdminListItem from "../../../components/admin/list/AdminListItem";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminBusinessRegistrations"
    >;

type RegistrationStatus =
    | "PENDING"
    | "APPROVED"
    | "REJECTED";

type ProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

type StatusFilter =
    | "ALL"
    | RegistrationStatus;

type BusinessRegistration = {
    requestId: number;
    ownerAuthId: number;

    fullName: string;
    email: string;
    phone: string;

    shopName: string;
    shopPhone: string;

    providerType: ProviderType;

    serviceCategoryId: number;
    serviceCategoryName: string;

    status: RegistrationStatus;

    createdAt: string;
    reviewedAt?: string | null;
    rejectReason?: string | null;
};

const mockRequests: BusinessRegistration[] = [
    {
        requestId: 101,
        ownerAuthId: 7,
        fullName: "Trần Minh Anh",
        email: "minhanh@gmail.com",
        phone: "0912345678",
        shopName: "Minh Anh Home Care",
        shopPhone: "0912345678",
        providerType: "INDIVIDUAL",
        serviceCategoryId: 3,
        serviceCategoryName: "Vệ sinh gia đình",
        status: "PENDING",
        createdAt: "2026-08-04T08:35:00",
        reviewedAt: null,
        rejectReason: null,
    },
    {
        requestId: 102,
        ownerAuthId: 8,
        fullName: "Nguyễn Hoàng Phúc",
        email: "phuc.company@gmail.com",
        phone: "0987654321",
        shopName: "Ocean Service Cần Thơ",
        shopPhone: "02923888888",
        providerType: "ORGANIZATION",
        serviceCategoryId: 5,
        serviceCategoryName: "Sửa chữa điện lạnh",
        status: "PENDING",
        createdAt: "2026-08-03T14:20:00",
        reviewedAt: null,
        rejectReason: null,
    },
    {
        requestId: 103,
        ownerAuthId: 11,
        fullName: "Lê Thị Thu Trang",
        email: "thutrang@gmail.com",
        phone: "0939123456",
        shopName: "Trang Beauty",
        shopPhone: "0939123456",
        providerType: "INDIVIDUAL",
        serviceCategoryId: 8,
        serviceCategoryName: "Chăm sóc sắc đẹp",
        status: "APPROVED",
        createdAt: "2026-08-01T09:10:00",
        reviewedAt: "2026-08-02T10:15:00",
        rejectReason: null,
    },
    {
        requestId: 104,
        ownerAuthId: 13,
        fullName: "Công ty TNHH An Phát",
        email: "anphat@gmail.com",
        phone: "0908123456",
        shopName: "An Phát Repair",
        shopPhone: "02923777777",
        providerType: "ORGANIZATION",
        serviceCategoryId: 6,
        serviceCategoryName: "Sửa chữa thiết bị",
        status: "REJECTED",
        createdAt: "2026-07-28T16:40:00",
        reviewedAt: "2026-07-30T08:30:00",
        rejectReason:
            "Giấy phép kinh doanh không rõ thông tin.",
    },
];

const filters: {
    key: StatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "PENDING",
            label: "Chờ xét duyệt",
        },
        {
            key: "APPROVED",
            label: "Đã phê duyệt",
        },
        {
            key: "REJECTED",
            label: "Đã từ chối",
        },
    ];

export default function AdminBusinessRegistrationsScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        activeFilter,
        setActiveFilter,
    ] = useState<StatusFilter>(
        "PENDING",
    );

    const filteredRequests =
        useMemo(() => {
            const normalizedKeyword =
                keyword
                    .trim()
                    .toLowerCase();

            return mockRequests.filter(
                (item) => {
                    const matchesKeyword =
                        normalizedKeyword.length ===
                        0 ||
                        item.fullName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        item.shopName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        item.email
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        String(
                            item.requestId,
                        ).includes(
                            normalizedKeyword,
                        );

                    const matchesStatus =
                        activeFilter ===
                        "ALL" ||
                        item.status ===
                        activeFilter;

                    return (
                        matchesKeyword &&
                        matchesStatus
                    );
                },
            );
        }, [
            keyword,
            activeFilter,
        ]);

    const getFilterCount = (
        status: StatusFilter,
    ) => {
        if (status === "ALL") {
            return mockRequests.length;
        }

        return mockRequests.filter(
            (item) =>
                item.status === status,
        ).length;
    };

    const resetFilters = () => {
        setKeyword("");
        setActiveFilter("ALL");
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Hồ sơ kinh doanh"
                subtitle={`${mockRequests.length} hồ sơ đăng ký`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-5 pb-10 pt-5"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm mã, chủ sở hữu, thương hiệu..."
                    onChangeText={setKeyword}
                    onClear={() => {
                        setKeyword("");
                    }}
                />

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
                    {filters.map(
                        (filter) => (
                            <AdminFilterChip
                                key={
                                    filter.key
                                }
                                label={
                                    filter.label
                                }
                                count={getFilterCount(
                                    filter.key,
                                )}
                                active={
                                    activeFilter ===
                                    filter.key
                                }
                                onPress={() => {
                                    setActiveFilter(
                                        filter.key,
                                    );
                                }}
                            />
                        ),
                    )}
                </ScrollView>

                <View className="mb-3 flex-row items-center justify-between">
                    <View>
                        <Text className="text-base font-black text-text">
                            Danh sách hồ sơ
                        </Text>

                        <Text className="mt-1 text-xs text-text-secondary">
                            Chọn một hồ sơ để thẩm định
                        </Text>
                    </View>

                    <Text className="text-xs font-semibold text-text-secondary">
                        {
                            filteredRequests.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredRequests.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không có hồ sơ"
                        description="Không tìm thấy hồ sơ phù hợp với từ khóa hoặc trạng thái hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilters
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filteredRequests.map(
                            (
                                item,
                                index,
                            ) => {
                                const status =
                                    getStatusConfig(
                                        item.status,
                                    );

                                return (
                                    <AdminListItem
                                        key={
                                            item.requestId
                                        }
                                        title={
                                            item.shopName
                                        }
                                        description={`${item.fullName} • HS${item.requestId}`}
                                        leading={
                                            item.providerType ===
                                                "INDIVIDUAL" ? (
                                                <AdminAvatar
                                                    name={
                                                        item.fullName
                                                    }
                                                    size="md"
                                                />
                                            ) : (
                                                <View className="h-12 w-12 items-center justify-center rounded-xl bg-sky">
                                                    <Building2
                                                        size={
                                                            22
                                                        }
                                                        color="#2F416D"
                                                    />
                                                </View>
                                            )
                                        }
                                        meta={
                                            <View className="gap-2">
                                                <View className="flex-row flex-wrap items-center gap-2">
                                                    <AdminBadge
                                                        label={
                                                            item.providerType ===
                                                                "INDIVIDUAL"
                                                                ? "Cá nhân"
                                                                : "Tổ chức"
                                                        }
                                                        variant="info"
                                                        compact
                                                    />

                                                    <AdminBadge
                                                        label={
                                                            status.label
                                                        }
                                                        variant={
                                                            status.variant
                                                        }
                                                        compact
                                                    />
                                                </View>

                                                <View className="flex-row items-center gap-2">
                                                    <Store
                                                        size={
                                                            13
                                                        }
                                                        color="#64748B"
                                                    />

                                                    <Text
                                                        numberOfLines={
                                                            1
                                                        }
                                                        className="flex-1 text-[11px] text-text-secondary"
                                                    >
                                                        {
                                                            item.serviceCategoryName
                                                        }
                                                    </Text>
                                                </View>

                                                <View className="flex-row items-center gap-2">
                                                    <CalendarDays
                                                        size={
                                                            13
                                                        }
                                                        color="#64748B"
                                                    />

                                                    <Text className="text-[11px] text-text-secondary">
                                                        Gửi{" "}
                                                        {formatDateTime(
                                                            item.createdAt,
                                                        )}
                                                    </Text>
                                                </View>
                                            </View>
                                        }
                                        showDivider={
                                            index <
                                            filteredRequests.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminBusinessRegistrationDetail",
                                                {
                                                    requestId:
                                                        item.requestId,
                                                },
                                            );
                                        }}
                                    />
                                );
                            },
                        )}
                    </View>
                )}
            </ScrollView>
        </AdminLayout>
    );
}

function getStatusConfig(
    status: RegistrationStatus,
): {
    label: string;
    variant: AdminBadgeVariant;
} {
    switch (status) {
        case "PENDING":
            return {
                label: "Chờ duyệt",
                variant: "warning",
            };

        case "APPROVED":
            return {
                label: "Đã duyệt",
                variant: "success",
            };

        case "REJECTED":
            return {
                label: "Đã từ chối",
                variant: "danger",
            };
    }
}

function formatDateTime(
    value: string,
) {
    const date = new Date(value);

    return date.toLocaleString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        },
    );
}
