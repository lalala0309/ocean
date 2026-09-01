import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import AdminEmptyState from "../../../../components/admin/common/AdminEmptyState";

import ProviderFilterBar from "../../../../components/admin/business/providers/list/ProviderFilterBar";
import ProviderListTable from "../../../../components/admin/business/providers/list/ProviderListTable";
import ProviderListToolbar from "../../../../components/admin/business/providers/list/ProviderListToolbar";

export const mockProviders = [
    {
        providerId: 201,
        ownerAuthId: 7,
        providerName: "Minh Anh Home Care",
        ownerName: "Trần Minh Anh",
        email: "minhanh@gmail.com",
        phone: "0912345678",
        avatarUrl: null,
        providerType: "INDIVIDUAL",
        status: "ACTIVE",
        categoryName: "Vệ sinh gia đình",
        address: "Phường An Khánh, Cần Thơ",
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
        providerName: "Ocean Service Cần Thơ",
        ownerName: "Nguyễn Hoàng Phúc",
        email: "phuc.company@gmail.com",
        phone: "02923888888",
        avatarUrl: null,
        providerType: "ORGANIZATION",
        status: "ACTIVE",
        categoryName: "Sửa chữa điện lạnh",
        address: "Phường Hưng Lợi, Cần Thơ",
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
        providerName: "An Phát Repair",
        ownerName: "Nguyễn Văn Đại",
        email: "anphat@gmail.com",
        phone: "0908123456",
        avatarUrl: null,
        providerType: "ORGANIZATION",
        status: "LOCKED",
        categoryName: "Sửa chữa thiết bị",
        address: "Phường Bình Thủy, Cần Thơ",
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
        providerName: "Trang Beauty",
        ownerName: "Lê Thị Thu Trang",
        email: "thutrang@gmail.com",
        phone: "0939123456",
        avatarUrl: null,
        providerType: "INDIVIDUAL",
        status: "SUSPENDED",
        categoryName: "Chăm sóc sắc đẹp",
        address: "Phường Hưng Phú, Cần Thơ",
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
        providerName: "Sài Gòn Home Fix",
        ownerName: "Phạm Quốc Huy",
        email: "saigonhomefix@gmail.com",
        phone: "0909000111",
        avatarUrl: null,
        providerType: "ORGANIZATION",
        status: "ACTIVE",
        categoryName: "Sửa chữa gia dụng",
        address: "Phường Bến Nghé, Hồ Chí Minh",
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
        providerName: "Hà Nội Clean",
        ownerName: "Nguyễn Thu Hà",
        email: "hanoiclean@gmail.com",
        phone: "0911000222",
        avatarUrl: null,
        providerType: "INDIVIDUAL",
        status: "ACTIVE",
        categoryName: "Vệ sinh gia đình",
        address: "Phường Giảng Võ, Hà Nội",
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

const locations = [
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

export default function ProvidersPage() {
    const navigate = useNavigate();

    const [keyword, setKeyword] = useState("");
    const [activeFilter, setActiveFilter] =
        useState("ALL");

    const [selectedProvince, setSelectedProvince] =
        useState("ALL");

    const [selectedWard, setSelectedWard] =
        useState("ALL");

    const availableWards = useMemo(() => {
        if (selectedProvince === "ALL") {
            return [];
        }

        return (
            locations.find(
                (item) =>
                    item.province === selectedProvince,
            )?.wards ?? []
        );
    }, [selectedProvince]);

    const filteredProviders = useMemo(() => {
        const normalizedKeyword = keyword
            .trim()
            .toLowerCase();

        return mockProviders.filter((provider) => {
            const matchesKeyword =
                normalizedKeyword.length === 0 ||
                provider.providerName
                    .toLowerCase()
                    .includes(normalizedKeyword) ||
                provider.ownerName
                    .toLowerCase()
                    .includes(normalizedKeyword) ||
                provider.email
                    .toLowerCase()
                    .includes(normalizedKeyword) ||
                provider.phone.includes(
                    normalizedKeyword,
                ) ||
                String(provider.providerId).includes(
                    normalizedKeyword,
                ) ||
                provider.categoryName
                    .toLowerCase()
                    .includes(normalizedKeyword);

            const matchesFilter =
                activeFilter === "ALL" ||
                provider.providerType === activeFilter ||
                provider.status === activeFilter;

            const matchesProvince =
                selectedProvince === "ALL" ||
                provider.province === selectedProvince;

            const matchesWard =
                selectedWard === "ALL" ||
                provider.ward === selectedWard;

            return (
                matchesKeyword &&
                matchesFilter &&
                matchesProvince &&
                matchesWard
            );
        });
    }, [
        keyword,
        activeFilter,
        selectedProvince,
        selectedWard,
    ]);

    const getFilterCount = (filter) => {
        if (filter === "ALL") {
            return mockProviders.length;
        }

        return mockProviders.filter(
            (provider) =>
                provider.providerType === filter ||
                provider.status === filter,
        ).length;
    };

    const resetFilters = () => {
        setKeyword("");
        setActiveFilter("ALL");
        setSelectedProvince("ALL");
        setSelectedWard("ALL");
    };

    const provinces = locations.map(
        (item) => item.province,
    );

    return (
        <div className="min-h-full bg-background">
            {/* Page heading */}
            <div className="mb-5">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-text">
                            Nhà cung cấp
                        </h1>

                        <p className="mt-1 text-sm text-text-secondary">
                            Quản lý và theo dõi các nhà cung cấp
                            đang hoạt động trên Ocean.
                        </p>
                    </div>

                    <div className="text-sm text-text-secondary">
                        {filteredProviders.length} kết quả
                    </div>
                </div>
            </div>

            {/* Main content */}
            <div className="overflow-hidden rounded-xl border border-border bg-white">
                <ProviderListToolbar
                    keyword={keyword}
                    onKeywordChange={setKeyword}
                    selectedProvince={selectedProvince}
                    selectedWard={selectedWard}
                    provinces={provinces}
                    wards={availableWards}
                    onProvinceChange={(value) => {
                        setSelectedProvince(value);
                        setSelectedWard("ALL");
                    }}
                    onWardChange={setSelectedWard}
                    onReset={resetFilters}
                />

                <ProviderFilterBar
                    activeFilter={activeFilter}
                    onChange={setActiveFilter}
                    getFilterCount={getFilterCount}
                />
            </div>

            {/* Result */}
            <div className="mt-4">
                {filteredProviders.length === 0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy nhà cung cấp"
                        description="Không có nhà cung cấp phù hợp với từ khóa hoặc bộ lọc hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={resetFilters}
                        compact
                    />
                ) : (
                    <ProviderListTable
                        providers={filteredProviders}
                        onProviderClick={(provider) =>
                            navigate(
                                `/admin/business/providers/${provider.providerId}`,
                                { state: { provider } },
                            )
                        }
                    />
                )}
            </div>
        </div>
    );
}
