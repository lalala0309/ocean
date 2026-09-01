import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ChevronDown,
    MapPin,
    X,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";
import AdminProviderListItem from "../../../components/admin/providers/AdminProviderListItem";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminProviders"
    >;

export type ProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

export type ProviderStatus =
    | "ACTIVE"
    | "LOCKED"
    | "SUSPENDED";

type ProviderFilter =
    | "ALL"
    | ProviderType
    | ProviderStatus;

export type AdminProvider = {
    providerId: number;
    ownerAuthId: number;

    providerName: string;
    ownerName: string;
    email: string;
    phone: string;
    avatarUrl?: string | null;

    providerType: ProviderType;
    status: ProviderStatus;

    categoryName: string;
    address: string;
    province: string;
    ward: string;

    rating: number;
    reviewCount: number;

    bookingCount: number;
    completedBookingCount: number;

    staffCount: number;
    joinedAt: string;
};

type LocationOption = {
    province: string;
    wards: string[];
};

type SelectionModalProps = {
    visible: boolean;
    title: string;
    description: string;
    options: string[];
    selectedValue: string;
    allLabel: string;
    onClose: () => void;
    onSelect: (value: string) => void;
};

type LocationFilterButtonProps = {
    label: string;
    value: string;
    disabled?: boolean;
    onPress: () => void;
};

const mockProviders: AdminProvider[] = [
    {
        providerId: 201,
        ownerAuthId: 7,

        providerName:
            "Minh Anh Home Care",
        ownerName: "Trần Minh Anh",
        email: "minhanh@gmail.com",
        phone: "0912345678",
        avatarUrl: null,

        providerType: "INDIVIDUAL",
        status: "ACTIVE",

        categoryName:
            "Vệ sinh gia đình",
        address:
            "Phường An Khánh, Cần Thơ",
        province: "Cần Thơ",
        ward: "An Khánh",

        rating: 4.8,
        reviewCount: 86,

        bookingCount: 124,
        completedBookingCount: 112,

        staffCount: 0,
        joinedAt: "04/08/2026",
    },
    {
        providerId: 202,
        ownerAuthId: 8,

        providerName:
            "Ocean Service Cần Thơ",
        ownerName:
            "Nguyễn Hoàng Phúc",
        email:
            "phuc.company@gmail.com",
        phone: "02923888888",
        avatarUrl: null,

        providerType: "ORGANIZATION",
        status: "ACTIVE",

        categoryName:
            "Sửa chữa điện lạnh",
        address:
            "Phường Hưng Lợi, Cần Thơ",
        province: "Cần Thơ",
        ward: "Hưng Lợi",

        rating: 4.9,
        reviewCount: 325,

        bookingCount: 582,
        completedBookingCount: 547,

        staffCount: 12,
        joinedAt: "02/08/2026",
    },
    {
        providerId: 203,
        ownerAuthId: 13,

        providerName:
            "An Phát Repair",
        ownerName: "Nguyễn Văn Đại",
        email: "anphat@gmail.com",
        phone: "0908123456",
        avatarUrl: null,

        providerType: "ORGANIZATION",
        status: "LOCKED",

        categoryName:
            "Sửa chữa thiết bị",
        address:
            "Phường Bình Thủy, Cần Thơ",
        province: "Cần Thơ",
        ward: "Bình Thủy",

        rating: 3.7,
        reviewCount: 42,

        bookingCount: 67,
        completedBookingCount: 51,

        staffCount: 5,
        joinedAt: "21/07/2026",
    },
    {
        providerId: 204,
        ownerAuthId: 18,

        providerName:
            "Trang Beauty",
        ownerName:
            "Lê Thị Thu Trang",
        email: "thutrang@gmail.com",
        phone: "0939123456",
        avatarUrl: null,

        providerType: "INDIVIDUAL",
        status: "SUSPENDED",

        categoryName:
            "Chăm sóc sắc đẹp",
        address:
            "Phường Hưng Phú, Cần Thơ",
        province: "Cần Thơ",
        ward: "Hưng Phú",

        rating: 4.5,
        reviewCount: 94,

        bookingCount: 138,
        completedBookingCount: 126,

        staffCount: 0,
        joinedAt: "18/07/2026",
    },
    {
        providerId: 205,
        ownerAuthId: 22,

        providerName:
            "Sài Gòn Home Fix",
        ownerName:
            "Phạm Quốc Huy",
        email:
            "saigonhomefix@gmail.com",
        phone: "0909000111",
        avatarUrl: null,

        providerType: "ORGANIZATION",
        status: "ACTIVE",

        categoryName:
            "Sửa chữa gia dụng",
        address:
            "Phường Bến Nghé, Hồ Chí Minh",
        province: "Hồ Chí Minh",
        ward: "Bến Nghé",

        rating: 4.7,
        reviewCount: 168,

        bookingCount: 315,
        completedBookingCount: 292,

        staffCount: 9,
        joinedAt: "12/07/2026",
    },
    {
        providerId: 206,
        ownerAuthId: 25,

        providerName:
            "Hà Nội Clean",
        ownerName:
            "Nguyễn Thu Hà",
        email:
            "hanoiclean@gmail.com",
        phone: "0911000222",
        avatarUrl: null,

        providerType: "INDIVIDUAL",
        status: "ACTIVE",

        categoryName:
            "Vệ sinh gia đình",
        address:
            "Phường Giảng Võ, Hà Nội",
        province: "Hà Nội",
        ward: "Giảng Võ",

        rating: 4.6,
        reviewCount: 74,

        bookingCount: 96,
        completedBookingCount: 89,

        staffCount: 0,
        joinedAt: "09/07/2026",
    },
];

const filters: {
    key: ProviderFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "INDIVIDUAL",
            label: "Cá nhân",
        },
        {
            key: "ORGANIZATION",
            label: "Tổ chức",
        },
        {
            key: "ACTIVE",
            label: "Hoạt động",
        },
        {
            key: "LOCKED",
            label: "Đã khóa",
        },
        {
            key: "SUSPENDED",
            label: "Tạm ngưng",
        },
    ];

const locations: LocationOption[] = [
    {
        province: "Cần Thơ",
        wards: [
            "An Khánh",
            "Hưng Lợi",
            "Hưng Phú",
            "Bình Thủy",
        ],
    },
    {
        province: "Hồ Chí Minh",
        wards: [
            "Bến Nghé",
            "Bến Thành",
            "Tân Định",
            "Đa Kao",
        ],
    },
    {
        province: "Hà Nội",
        wards: [
            "Ba Đình",
            "Cửa Nam",
            "Giảng Võ",
            "Ngọc Hà",
        ],
    },
    {
        province: "Đà Nẵng",
        wards: [
            "Hải Châu",
            "Hòa Cường",
            "Thanh Khê",
            "An Khê",
        ],
    },
];

export default function AdminProvidersScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        activeFilter,
        setActiveFilter,
    ] = useState<ProviderFilter>(
        "ALL",
    );

    const [
        selectedProvince,
        setSelectedProvince,
    ] = useState("ALL");

    const [
        selectedWard,
        setSelectedWard,
    ] = useState("ALL");

    const [
        provinceModalVisible,
        setProvinceModalVisible,
    ] = useState(false);

    const [
        wardModalVisible,
        setWardModalVisible,
    ] = useState(false);

    const availableWards =
        useMemo(() => {
            if (
                selectedProvince === "ALL"
            ) {
                return [];
            }

            return (
                locations.find(
                    (item) =>
                        item.province ===
                        selectedProvince,
                )?.wards ?? []
            );
        }, [selectedProvince]);

    const filteredProviders =
        useMemo(() => {
            const normalizedKeyword =
                keyword
                    .trim()
                    .toLowerCase();

            return mockProviders.filter(
                (provider) => {
                    const matchesKeyword =
                        normalizedKeyword.length ===
                        0 ||
                        provider.providerName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        provider.ownerName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        provider.email
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        provider.phone.includes(
                            normalizedKeyword,
                        ) ||
                        String(
                            provider.providerId,
                        ).includes(
                            normalizedKeyword,
                        ) ||
                        provider.categoryName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            );

                    const matchesFilter =
                        activeFilter ===
                        "ALL" ||
                        provider.providerType ===
                        activeFilter ||
                        provider.status ===
                        activeFilter;

                    const matchesProvince =
                        selectedProvince ===
                        "ALL" ||
                        provider.province ===
                        selectedProvince;

                    const matchesWard =
                        selectedWard ===
                        "ALL" ||
                        provider.ward ===
                        selectedWard;

                    return (
                        matchesKeyword &&
                        matchesFilter &&
                        matchesProvince &&
                        matchesWard
                    );
                },
            );
        }, [
            keyword,
            activeFilter,
            selectedProvince,
            selectedWard,
        ]);

    const getFilterCount = (
        filter: ProviderFilter,
    ) => {
        if (filter === "ALL") {
            return mockProviders.length;
        }

        return mockProviders.filter(
            (provider) =>
                provider.providerType ===
                filter ||
                provider.status === filter,
        ).length;
    };

    const resetFilters = () => {
        setKeyword("");
        setActiveFilter("ALL");
        setSelectedProvince("ALL");
        setSelectedWard("ALL");
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Nhà cung cấp"
                subtitle={`${mockProviders.length} nhà cung cấp`}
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
                    placeholder="Tìm tên, chủ sở hữu, email..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <View className="mb-4 flex-row gap-3">
                    <LocationFilterButton
                        label="Tỉnh/Thành phố"
                        value={
                            selectedProvince ===
                                "ALL"
                                ? "Tất cả"
                                : selectedProvince
                        }
                        onPress={() => {
                            setProvinceModalVisible(
                                true,
                            );
                        }}
                    />

                    <LocationFilterButton
                        label="Xã/Phường"
                        value={
                            selectedWard ===
                                "ALL"
                                ? "Tất cả"
                                : selectedWard
                        }
                        disabled={
                            selectedProvince ===
                            "ALL"
                        }
                        onPress={() => {
                            setWardModalVisible(
                                true,
                            );
                        }}
                    />
                </View>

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

                <View className="mb-3 flex-row items-end justify-between gap-3">
                    <View className="flex-1">
                        <Text className="text-base font-black text-text">
                            Danh sách nhà cung cấp
                        </Text>

                        <Text className="mt-1 text-xs leading-5 text-text-secondary">
                            Chọn một nhà cung cấp để xem thông tin và hoạt động.
                        </Text>
                    </View>

                    <Text className="text-xs font-semibold text-text-secondary">
                        {
                            filteredProviders.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredProviders.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy nhà cung cấp"
                        description="Không có nhà cung cấp phù hợp với từ khóa hoặc bộ lọc hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilters
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filteredProviders.map(
                            (
                                provider,
                                index,
                            ) => (
                                <AdminProviderListItem
                                    key={
                                        provider.providerId
                                    }
                                    provider={
                                        provider
                                    }
                                    showDivider={
                                        index <
                                        filteredProviders.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminProviderDetail",
                                            {
                                                providerId:
                                                    provider.providerId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>

            <SelectionModal
                visible={
                    provinceModalVisible
                }
                title="Chọn tỉnh/thành"
                description="Lọc nhà cung cấp theo tỉnh hoặc thành phố"
                options={[
                    "ALL",
                    ...locations.map(
                        (item) =>
                            item.province,
                    ),
                ]}
                selectedValue={
                    selectedProvince
                }
                allLabel="Tất cả tỉnh/thành"
                onClose={() => {
                    setProvinceModalVisible(
                        false,
                    );
                }}
                onSelect={(value) => {
                    setSelectedProvince(
                        value,
                    );

                    setSelectedWard(
                        "ALL",
                    );

                    setProvinceModalVisible(
                        false,
                    );
                }}
            />

            <SelectionModal
                visible={
                    wardModalVisible
                }
                title="Chọn xã/phường"
                description={
                    selectedProvince ===
                        "ALL"
                        ? "Vui lòng chọn tỉnh/thành trước"
                        : `Các xã/phường thuộc ${selectedProvince}`
                }
                options={[
                    "ALL",
                    ...availableWards,
                ]}
                selectedValue={
                    selectedWard
                }
                allLabel="Tất cả xã/phường"
                onClose={() => {
                    setWardModalVisible(
                        false,
                    );
                }}
                onSelect={(value) => {
                    setSelectedWard(value);

                    setWardModalVisible(
                        false,
                    );
                }}
            />
        </AdminLayout>
    );
}

function LocationFilterButton({
    label,
    value,
    disabled = false,
    onPress,
}: LocationFilterButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            className={`flex-1 rounded-xl border border-border bg-white px-3 py-3 ${disabled
                ? "opacity-50"
                : "active:bg-cream"
                }`}
        >
            <View className="flex-row items-center gap-2">
                <MapPin
                    size={16}
                    color="#2F416D"
                />

                <Text
                    numberOfLines={1}
                    className="flex-1 text-[11px] font-semibold text-text-secondary"
                >
                    {label}
                </Text>

                <ChevronDown
                    size={15}
                    color="#64748B"
                />
            </View>

            <Text
                numberOfLines={1}
                className="mt-2 text-sm font-bold text-text"
            >
                {value}
            </Text>
        </Pressable>
    );
}

function SelectionModal({
    visible,
    title,
    description,
    options,
    selectedValue,
    allLabel,
    onClose,
    onSelect,
}: SelectionModalProps) {
    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[70%] rounded-t-3xl bg-white px-5 pb-8 pt-5">
                    <View className="mb-5 flex-row items-start justify-between gap-3">
                        <View className="flex-1">
                            <Text className="text-xl font-black text-text">
                                {title}
                            </Text>

                            <Text className="mt-1 text-sm leading-5 text-text-secondary">
                                {description}
                            </Text>
                        </View>

                        <Pressable
                            onPress={onClose}
                            className="h-10 w-10 items-center justify-center rounded-xl bg-background active:bg-cream"
                        >
                            <X
                                size={20}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                    >
                        {options.map(
                            (
                                option,
                                index,
                            ) => {
                                const isActive =
                                    selectedValue ===
                                    option;

                                const label =
                                    option === "ALL"
                                        ? allLabel
                                        : option;

                                return (
                                    <Pressable
                                        key={
                                            option
                                        }
                                        onPress={() => {
                                            onSelect(
                                                option,
                                            );
                                        }}
                                        className={`flex-row items-center gap-3 py-4 ${index <
                                            options.length -
                                            1
                                            ? "border-b border-border"
                                            : ""
                                            }`}
                                    >
                                        <View
                                            className={`h-10 w-10 items-center justify-center rounded-xl ${isActive
                                                ? "bg-primary"
                                                : "bg-sky"
                                                }`}
                                        >
                                            <MapPin
                                                size={
                                                    18
                                                }
                                                color={
                                                    isActive
                                                        ? "#FFFFFF"
                                                        : "#2F416D"
                                                }
                                            />
                                        </View>

                                        <Text
                                            className={`flex-1 text-sm font-bold ${isActive
                                                ? "text-primary"
                                                : "text-text"
                                                }`}
                                        >
                                            {label}
                                        </Text>

                                        {isActive && (
                                            <View className="h-3 w-3 rounded-full bg-primary" />
                                        )}
                                    </Pressable>
                                );
                            },
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}
