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
        "AdminUsers"
    >;

type UserStatus =
    | "ACTIVE"
    | "LOCKED"
    | "SUSPENDED"
    | "PENDING_VERIFICATION";

type UserRole =
    | "CUSTOMER"
    | "PROVIDER_INDIVIDUAL"
    | "PROVIDER_ORGANIZATION"
    | "STAFF"
    | "ADMIN";

type UserFilter =
    | "ALL"
    | UserStatus;

type AdminUser = {
    id: number;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl?: string | null;
    role: UserRole;
    status: UserStatus;
    bookingCount: number;
};

const mockUsers: AdminUser[] = [
    {
        id: 6,
        fullName: "Nguyễn Trần Lê Huỳnh",
        email: "nguoidung@gmail.com",
        phone: "094988494",
        avatarUrl: null,
        role: "CUSTOMER",
        status: "ACTIVE",
        bookingCount: 12,
    },
    {
        id: 7,
        fullName: "Trần Minh Anh",
        email: "minhanh@gmail.com",
        phone: "0912345678",
        avatarUrl: null,
        role: "PROVIDER_INDIVIDUAL",
        status: "PENDING_VERIFICATION",
        bookingCount: 0,
    },
    {
        id: 8,
        fullName: "Công ty Ocean Service",
        email: "ocean.service@gmail.com",
        phone: "0987654321",
        avatarUrl: null,
        role: "PROVIDER_ORGANIZATION",
        status: "ACTIVE",
        bookingCount: 86,
    },
    {
        id: 9,
        fullName: "Phạm Hoàng Nam",
        email: "hoangnam@gmail.com",
        phone: "0905123456",
        avatarUrl: null,
        role: "CUSTOMER",
        status: "LOCKED",
        bookingCount: 4,
    },
    {
        id: 10,
        fullName: "Lê Thu Trang",
        email: "thutrang@gmail.com",
        phone: "0939123456",
        avatarUrl: null,
        role: "STAFF",
        status: "SUSPENDED",
        bookingCount: 21,
    },
];

const filters: {
    key: UserFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "ACTIVE",
            label: "Hoạt động",
        },
        {
            key: "PENDING_VERIFICATION",
            label: "Chờ xác minh",
        },
        {
            key: "LOCKED",
            label: "Bị khóa",
        },
        {
            key: "SUSPENDED",
            label: "Tạm ngưng",
        },
    ];

export default function AdminUsersScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        activeFilter,
        setActiveFilter,
    ] = useState<UserFilter>("ALL");

    const filteredUsers =
        useMemo(() => {
            const normalizedKeyword =
                keyword
                    .trim()
                    .toLowerCase();

            return mockUsers.filter(
                (user) => {
                    const matchesKeyword =
                        normalizedKeyword.length ===
                        0 ||
                        user.fullName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        user.email
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        user.phone.includes(
                            normalizedKeyword,
                        ) ||
                        String(
                            user.id,
                        ).includes(
                            normalizedKeyword,
                        );

                    const matchesStatus =
                        activeFilter ===
                        "ALL" ||
                        user.status ===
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
        filter: UserFilter,
    ) => {
        if (filter === "ALL") {
            return mockUsers.length;
        }

        return mockUsers.filter(
            (user) =>
                user.status === filter,
        ).length;
    };

    const resetFilters = () => {
        setKeyword("");
        setActiveFilter("ALL");
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Quản lý người dùng"
                subtitle={`${mockUsers.length} tài khoản`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-5 pb-10 pt-5"
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm tên, email, số điện thoại..."
                    onChangeText={setKeyword}
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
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
                    <Text className="text-base font-black text-text">
                        Danh sách tài khoản
                    </Text>

                    <Text className="text-xs font-semibold text-text-secondary">
                        {
                            filteredUsers.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredUsers.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy người dùng"
                        description="Không có tài khoản phù hợp với từ khóa hoặc bộ lọc hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilters
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filteredUsers.map(
                            (
                                user,
                                index,
                            ) => {
                                const status =
                                    getStatusConfig(
                                        user.status,
                                    );

                                const role =
                                    getRoleLabel(
                                        user.role,
                                    );

                                return (
                                    <AdminListItem
                                        key={
                                            user.id
                                        }
                                        title={
                                            user.fullName
                                        }
                                        description={
                                            user.email
                                        }
                                        leading={
                                            <AdminAvatar
                                                name={
                                                    user.fullName
                                                }
                                                imageUrl={
                                                    user.avatarUrl
                                                }
                                                size="md"
                                            />
                                        }
                                        meta={
                                            <View className="flex-row flex-wrap items-center gap-2">
                                                <AdminBadge
                                                    label={
                                                        role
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
                                        }
                                        trailing={
                                            <View className="items-end">
                                                <Text className="text-sm font-black text-primary">
                                                    {
                                                        user.bookingCount
                                                    }
                                                </Text>

                                                <Text className="mt-1 text-[10px] text-text-secondary">
                                                    Booking
                                                </Text>
                                            </View>
                                        }
                                        showDivider={
                                            index <
                                            filteredUsers.length -
                                            1
                                        }
                                        onPress={() => {
                                            navigation.navigate(
                                                "AdminUserDetail",
                                                {
                                                    userId:
                                                        user.id,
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
    status: UserStatus,
): {
    label: string;
    variant: AdminBadgeVariant;
} {
    switch (status) {
        case "ACTIVE":
            return {
                label: "Hoạt động",
                variant: "success",
            };

        case "LOCKED":
            return {
                label: "Bị khóa",
                variant: "danger",
            };

        case "SUSPENDED":
            return {
                label: "Tạm ngưng",
                variant: "warning",
            };

        case "PENDING_VERIFICATION":
            return {
                label: "Chờ xác minh",
                variant: "info",
            };
    }
}

function getRoleLabel(
    role: UserRole,
) {
    switch (role) {
        case "CUSTOMER":
            return "Khách hàng";

        case "PROVIDER_INDIVIDUAL":
            return "Provider cá nhân";

        case "PROVIDER_ORGANIZATION":
            return "Provider tổ chức";

        case "STAFF":
            return "Nhân viên";

        case "ADMIN":
            return "Quản trị viên";
    }
}
