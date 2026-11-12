import {
    ArrowLeft,
    Ban,
    CheckCircle2,
    Lock,
    Users,
} from "lucide-react";

import { useEffect, useState } from "react";

import apiClient, {
    API_BASE_URL,
} from "../../api/apiClient";

import {
    getProviderEmployees,
    getProviderProfile,
} from "../../api/ProviderApi";

import CustomerDetail from "../../components/layouts/admin/CustomerDetail";
import ProviderDetail from "../../components/layouts/admin/ProviderDetail";
import StaffList from "../../components/layouts/admin/StaffList";

const UserManagement = () => {
    const [mainTab, setMainTab] = useState("providers");

    const [customerStatusTab, setCustomerStatusTab] =
        useState("Tất cả");

    const [providerTypeTab, setProviderTypeTab] =
        useState("Tập thể");

    const [providerStatusTab, setProviderStatusTab] =
        useState("Tất cả");

    const [
        viewingCustomerDetail,
        setViewingCustomerDetail,
    ] = useState(null);

    const [
        viewingProviderDetail,
        setViewingProviderDetail,
    ] = useState(null);

    const [
        viewingStaffProvider,
        setViewingStaffProvider,
    ] = useState(null);

    const [users, setUsers] = useState([]);
    const [providerStaffs, setProviderStaffs] =
        useState([]);

    // =====================================================
    // LOAD USERS
    // =====================================================

    useEffect(() => {
        const loadUsers = async () => {
            try {
                const response =
                    await apiClient.get("/api/users");

                const data = Array.isArray(response.data)
                    ? response.data
                    : [];

                const usersWithProviderInfo =
                    await Promise.all(
                        data.map(async (user) => {
                            if (
                                user.role ===
                                "SERVICE_PROVIDER_INDIVIDUAL" ||
                                user.role ===
                                "SERVICE_PROVIDER_ORGANIZATION"
                            ) {
                                try {
                                    const profile =
                                        await getProviderProfile(
                                            user.authId
                                        );

                                    const employees =
                                        await getProviderEmployees(
                                            user.authId
                                        );

                                    return {
                                        ...user,

                                        avatarUrl:
                                            profile.avatarUrl,

                                        shopName:
                                            profile.shopName,

                                        serviceCategoryName:
                                            profile.serviceCategoryName,

                                        staffCount:
                                            Array.isArray(
                                                employees
                                            )
                                                ? employees.length
                                                : 0,
                                    };
                                } catch (error) {
                                    console.error(
                                        "Lỗi lấy profile provider:",
                                        user.authId,
                                        error
                                    );

                                    return user;
                                }
                            }

                            return user;
                        })
                    );

                setUsers(usersWithProviderInfo);
            } catch (error) {
                console.error(
                    "Lỗi lấy danh sách người dùng:",
                    error
                );

                setUsers([]);
            }
        };

        loadUsers();
    }, []);

    // =====================================================
    // STATUS
    // =====================================================

    const convertStatus = (status) => {
        if (status === "ACTIVE") {
            return "Đang hoạt động";
        }

        if (status === "SUSPENDED") {
            return "Tạm khóa";
        }

        if (status === "BANNED") {
            return "Khóa vĩnh viễn";
        }

        return "Đang hoạt động";
    };

    // =====================================================
    // AVATAR URL
    // =====================================================

    const getAvatar = (avatarUrl, name) => {
        if (avatarUrl) {
            if (
                avatarUrl.startsWith("http://") ||
                avatarUrl.startsWith("https://") ||
                avatarUrl.startsWith("blob:") ||
                avatarUrl.startsWith("data:")
            ) {
                return avatarUrl;
            }

            return `${API_BASE_URL}${avatarUrl}`;
        }

        return `https://ui-avatars.com/api/?name=${encodeURIComponent(
            name || "User"
        )}&background=CBD9E6&color=2F416D`;
    };

    // =====================================================
    // CUSTOMERS
    // =====================================================

    const customers = users
        .filter((user) => user.role === "CUSTOMER")
        .map((user) => ({
            id: `KH${String(user.authId).padStart(
                2,
                "0"
            )}`,

            name:
                user.fullName ||
                "Chưa cập nhật",

            phone:
                user.phone ||
                "Chưa cập nhật",

            email:
                user.email ||
                "Chưa cập nhật",

            status:
                convertStatus(user.status),

            avatar:
                getAvatar(
                    user.avatarUrl,
                    user.fullName
                ),

            joinDate:
                user.createdAt
                    ? new Date(
                        user.createdAt
                    ).toLocaleDateString(
                        "vi-VN"
                    )
                    : "Chưa cập nhật",

            completedOrders: 0,

            totalSpent: "0đ",

            address: "Chưa cập nhật",
        }));

    // =====================================================
    // PROVIDERS
    // =====================================================

    const realProviders = users.filter(
        (user) =>
            user.role ===
            "SERVICE_PROVIDER_INDIVIDUAL" ||
            user.role ===
            "SERVICE_PROVIDER_ORGANIZATION"
    );

    console.log(
        "Providers từ DB:",
        realProviders
    );

    const providers = users
        .filter(
            (user) =>
                user.role ===
                "SERVICE_PROVIDER_INDIVIDUAL" ||
                user.role ===
                "SERVICE_PROVIDER_ORGANIZATION"
        )
        .map((user) => ({
            authId: user.authId,

            id: `NCC${String(
                user.authId
            ).padStart(2, "0")}`,

            brandName:
                user.shopName ||
                user.fullName ||
                "Chưa cập nhật",

            owner:
                user.role ===
                    "SERVICE_PROVIDER_ORGANIZATION"
                    ? "Đại diện tổ chức"
                    : user.fullName,

            phone:
                user.phone ||
                "Chưa cập nhật",

            email:
                user.email ||
                "Chưa cập nhật",

            type:
                user.role ===
                    "SERVICE_PROVIDER_ORGANIZATION"
                    ? "Tập thể"
                    : "Cá nhân",

            services: [
                user.serviceCategoryName ||
                "Chưa cập nhật",
            ],

            avatar:
                getAvatar(
                    user.avatarUrl,
                    user.fullName
                ),

            joinDate:
                user.createdAt
                    ? new Date(
                        user.createdAt
                    ).toLocaleDateString(
                        "vi-VN"
                    )
                    : "Chưa cập nhật",

            completedOrders: 0,

            totalRevenue: "0đ",

            address: "Chưa cập nhật",

            status:
                convertStatus(user.status),

            staffCount:
                user.staffCount || 0,

            staffs: [],
        }));

    // =====================================================
    // FILTERS
    // =====================================================

    const filteredCustomers =
        customers.filter(
            (customer) =>
                customerStatusTab ===
                "Tất cả" ||
                customer.status ===
                customerStatusTab
        );

    const filteredProviders =
        providers.filter(
            (provider) =>
                provider.type ===
                providerTypeTab &&
                (providerStatusTab ===
                    "Tất cả" ||
                    provider.status ===
                    providerStatusTab)
        );

    // =====================================================
    // ACTIVE DETAIL
    // =====================================================

    const activeCustomerDetail =
        customers.find(
            (customer) =>
                customer.id ===
                viewingCustomerDetail
        );

    const activeProviderDetail =
        providers.find(
            (provider) =>
                provider.id ===
                viewingProviderDetail
        );

    const activeProviderStaff =
        providers.find(
            (provider) =>
                provider.id ===
                viewingStaffProvider
        );

    const isViewingDeepDetail =
        activeCustomerDetail ||
        activeProviderDetail ||
        activeProviderStaff;

    // =====================================================
    // BACK
    // =====================================================

    const goBack = () => {
        if (
            viewingStaffProvider &&
            viewingProviderDetail
        ) {
            setViewingStaffProvider(null);
            return;
        }

        setViewingCustomerDetail(null);
        setViewingProviderDetail(null);
        setViewingStaffProvider(null);
    };

    // =====================================================
    // STATUS BADGE
    // =====================================================

    const renderStatusBadge = (status) => {
        switch (status) {
            case "Đang hoạt động":
                return (
                    <span className="inline-flex items-center justify-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-100 w-28 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
                        <CheckCircle2
                            size={10}
                        />
                        Hoạt động
                    </span>
                );

            case "Tạm khóa":
                return (
                    <span className="inline-flex items-center justify-center gap-1 bg-amber-50 text-amber-600 border border-amber-100 w-28 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
                        <Lock size={10} />
                        Tạm khóa
                    </span>
                );

            case "Khóa vĩnh viễn":
                return (
                    <span className="inline-flex items-center justify-center gap-1 bg-rose-50 text-rose-600 border border-rose-100 w-28 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
                        <Ban size={10} />
                        Khóa vĩnh viễn
                    </span>
                );

            default:
                return null;
        }
    };

    // =====================================================
    // STAFF STATUS BADGE
    // =====================================================

    const renderStaffStatusBadge = (
        status
    ) => {
        if (status === "Hoạt động") {
            return (
                <span className="inline-flex items-center justify-center bg-emerald-50 text-emerald-600 border border-emerald-100 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase">
                    Hoạt động
                </span>
            );
        }

        return (
            <span className="inline-flex items-center justify-center bg-sky/30 text-teal border border-sky/40 px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase">
                Đang làm việc
            </span>
        );
    };

    // =====================================================
    // VIEW STAFF
    // =====================================================

    const handleViewStaff = async (
        provider
    ) => {
        try {
            const employees =
                await getProviderEmployees(
                    provider.authId
                );

            setProviderStaffs(
                Array.isArray(employees)
                    ? employees
                    : []
            );

            setViewingStaffProvider(
                provider.id
            );

            console.log(
                "Nhân viên:",
                employees
            );
        } catch (error) {
            console.error(
                "Lỗi lấy danh sách nhân sự:",
                error
            );
        }
    };

    const CUSTOMER_STATUS_TABS = [
        "Tất cả",
        "Đang hoạt động",
        "Tạm khóa",
        "Khóa vĩnh viễn",
    ];

    const PROVIDER_STATUS_TABS = [
        "Tất cả",
        "Đang hoạt động",
        "Tạm khóa",
        "Khóa vĩnh viễn",
    ];

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <div className="w-full bg-white text-navy antialiased font-sans p-4 relative">
            {/* TIÊU ĐỀ */}
            <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
                <div className="flex items-center gap-2.5">
                    {isViewingDeepDetail && (
                        <button
                            type="button"
                            onClick={goBack}
                            className="p-1 hover:bg-sky/20 text-teal rounded-lg border border-sky/40 cursor-pointer transition-colors"
                        >
                            <ArrowLeft
                                size={14}
                                strokeWidth={
                                    2.5
                                }
                            />
                        </button>
                    )}

                    <div>
                        <h1 className="text-sm font-bold text-navy tracking-tight">
                            {activeCustomerDetail &&
                                `Hồ sơ khách hàng: ${activeCustomerDetail.name}`}

                            {activeProviderDetail &&
                                !viewingStaffProvider &&
                                `Hồ sơ nhà cung cấp dịch vụ: ${activeProviderDetail.brandName}`}

                            {activeProviderStaff &&
                                `Đội ngũ nhân sự: ${activeProviderStaff.brandName}`}

                            {!isViewingDeepDetail &&
                                "Quản lý tài khoản người dùng"}
                        </h1>

                        <p className="text-[10px] text-teal/80 mt-0.5">
                            {activeCustomerDetail &&
                                `Mã số: ${activeCustomerDetail.id}`}

                            {activeProviderDetail &&
                                !viewingStaffProvider &&
                                `Mã nhà cung cấp: ${activeProviderDetail.id} • Mô hình: ${activeProviderDetail.type}`}

                            {activeProviderStaff &&
                                "Danh sách nhân viên của nhà cung cấp dịch vụ"}

                            {!isViewingDeepDetail &&
                                "Hệ thống lọc đa tầng dữ liệu Khách hàng & Đối tác kinh doanh"}
                        </p>
                    </div>
                </div>

                {!isViewingDeepDetail && (
                    <div className="flex bg-sky/20 p-1 rounded-xl border border-sky/30">
                        <button
                            type="button"
                            onClick={() =>
                                setMainTab(
                                    "customers"
                                )
                            }
                            className={`px-4 py-1.5 rounded-lg text-[11px] font-bold uppercase transition-all ${mainTab ===
                                "customers"
                                ? "bg-white text-teal shadow-xs"
                                : "text-teal/70 hover:text-navy"
                                }`}
                        >
                            Khách hàng
                        </button>

                        <button
                            type="button"
                            onClick={() =>
                                setMainTab(
                                    "providers"
                                )
                            }
                            className={`px-4 py-1.5 rounded-lg text-[11px] font-bold uppercase transition-all ${mainTab ===
                                "providers"
                                ? "bg-white text-teal shadow-xs"
                                : "text-teal/70 hover:text-navy"
                                }`}
                        >
                            Nhà cung cấp
                        </button>
                    </div>
                )}
            </div>

            {/* MÀN HÌNH TỔNG */}
            {!isViewingDeepDetail && (
                <>
                    {/* BỘ LỌC */}
                    <div className="bg-beige/20 border border-sky/30 p-2 rounded-xl mb-4 flex flex-wrap items-center justify-between gap-2">
                        {mainTab ===
                            "customers" && (
                                <div className="flex flex-wrap gap-1.5">
                                    {CUSTOMER_STATUS_TABS.map(
                                        (
                                            status
                                        ) => {
                                            const count =
                                                status ===
                                                    "Tất cả"
                                                    ? customers.length
                                                    : customers.filter(
                                                        (
                                                            customer
                                                        ) =>
                                                            customer.status ===
                                                            status
                                                    )
                                                        .length;

                                            const isSelected =
                                                customerStatusTab ===
                                                status;

                                            return (
                                                <button
                                                    type="button"
                                                    key={
                                                        status
                                                    }
                                                    onClick={() =>
                                                        setCustomerStatusTab(
                                                            status
                                                        )
                                                    }
                                                    className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer ${isSelected
                                                        ? "bg-[#4A677A] text-white border-[#4A677A] shadow-xs"
                                                        : "bg-white text-teal/70 hover:text-navy border-sky/20"
                                                        }`}
                                                >
                                                    {
                                                        status
                                                    }{" "}
                                                    (
                                                    {
                                                        count
                                                    }
                                                    )
                                                </button>
                                            );
                                        }
                                    )}
                                </div>
                            )}

                        {mainTab ===
                            "providers" && (
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full justify-between">
                                    <div className="flex flex-wrap gap-1.5">
                                        {PROVIDER_STATUS_TABS.map(
                                            (
                                                status
                                            ) => {
                                                const count =
                                                    providers.filter(
                                                        (
                                                            provider
                                                        ) =>
                                                            provider.type ===
                                                            providerTypeTab &&
                                                            (status ===
                                                                "Tất cả" ||
                                                                provider.status ===
                                                                status)
                                                    )
                                                        .length;

                                                const isSelected =
                                                    providerStatusTab ===
                                                    status;

                                                return (
                                                    <button
                                                        type="button"
                                                        key={
                                                            status
                                                        }
                                                        onClick={() =>
                                                            setProviderStatusTab(
                                                                status
                                                            )
                                                        }
                                                        className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer ${isSelected
                                                            ? "bg-[#4A677A] text-white border-[#4A677A] shadow-xs"
                                                            : "bg-white text-teal/70 border-sky/20 hover:text-navy"
                                                            }`}
                                                    >
                                                        {
                                                            status
                                                        }{" "}
                                                        (
                                                        {
                                                            count
                                                        }
                                                        )
                                                    </button>
                                                );
                                            }
                                        )}
                                    </div>

                                    <div className="flex bg-sky/10 p-0.5 rounded-lg border border-sky/20 w-fit">
                                        {[
                                            "Cá nhân",
                                            "Tập thể",
                                        ].map(
                                            (
                                                type
                                            ) => (
                                                <button
                                                    type="button"
                                                    key={
                                                        type
                                                    }
                                                    onClick={() => {
                                                        setProviderTypeTab(
                                                            type
                                                        );

                                                        setProviderStatusTab(
                                                            "Tất cả"
                                                        );
                                                    }}
                                                    className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all cursor-pointer ${providerTypeTab ===
                                                        type
                                                        ? "bg-white text-teal shadow-xs"
                                                        : "text-teal/60 hover:text-navy"
                                                        }`}
                                                >
                                                    Mô
                                                    hình:{" "}
                                                    {
                                                        type
                                                    }
                                                </button>
                                            )
                                        )}
                                    </div>
                                </div>
                            )}
                    </div>

                    {/* BẢNG TỔNG QUAN */}
                    <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
                        {mainTab ===
                            "customers" && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse table-fixed">
                                        <thead>
                                            <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                                                <th className="py-2.5 px-4 w-24">
                                                    Mã
                                                    số
                                                </th>

                                                <th className="py-2.5 px-3 w-1/2">
                                                    Tài
                                                    khoản
                                                    Khách
                                                    hàng
                                                </th>

                                                <th className="py-2.5 px-3 w-1/2">
                                                    Thông
                                                    tin
                                                    liên
                                                    hệ
                                                </th>

                                                <th className="py-2.5 px-4 text-center w-44">
                                                    Trạng
                                                    thái
                                                    tài
                                                    khoản
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-sky/10 text-xs">
                                            {filteredCustomers.length ===
                                                0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={
                                                            4
                                                        }
                                                        className="py-8 text-center text-teal/50 font-medium text-[11px]"
                                                    >
                                                        Không
                                                        có
                                                        tài
                                                        khoản
                                                        nào
                                                        thuộc
                                                        trạng
                                                        thái
                                                        này.
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredCustomers.map(
                                                    (
                                                        customer
                                                    ) => (
                                                        <tr
                                                            key={
                                                                customer.id
                                                            }
                                                            onClick={() =>
                                                                setViewingCustomerDetail(
                                                                    customer.id
                                                                )
                                                            }
                                                            className="hover:bg-sky/5 text-navy/80 transition-colors cursor-pointer"
                                                        >
                                                            <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">
                                                                {
                                                                    customer.id
                                                                }
                                                            </td>

                                                            <td className="py-2.5 px-3">
                                                                <div className="flex items-center gap-2">
                                                                    <img
                                                                        src={
                                                                            customer.avatar
                                                                        }
                                                                        alt={
                                                                            customer.name
                                                                        }
                                                                        className="w-6 h-6 rounded-full object-cover border border-sky/20 bg-white flex-shrink-0"
                                                                    />

                                                                    <span className="font-bold text-navy text-[12px]">
                                                                        {
                                                                            customer.name
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </td>

                                                            <td className="py-2.5 px-3 font-medium text-navy/70">
                                                                {
                                                                    customer.email
                                                                }
                                                            </td>

                                                            <td className="py-2.5 px-4 text-center">
                                                                {renderStatusBadge(
                                                                    customer.status
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                        {mainTab ===
                            "providers" && (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse table-fixed">
                                        <thead>
                                            <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                                                <th className="py-2.5 px-4 w-20">
                                                    ID
                                                </th>

                                                <th className="py-2.5 px-3 w-[30%]">
                                                    Tài
                                                    khoản
                                                    đối
                                                    tác
                                                </th>

                                                <th className="py-2.5 px-3 w-20">
                                                    Mô
                                                    hình
                                                </th>

                                                {providerTypeTab ===
                                                    "Tập thể" && (
                                                        <th className="py-2.5 px-3 w-[110px]">
                                                            Nhân
                                                            sự
                                                        </th>
                                                    )}

                                                <th className="py-2.5 px-3">
                                                    Danh
                                                    mục
                                                    kinh
                                                    doanh
                                                </th>

                                                <th className="py-2.5 px-4 text-center w-44">
                                                    Trạng
                                                    thái
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-sky/10 text-xs">
                                            {filteredProviders.length ===
                                                0 ? (
                                                <tr>
                                                    <td
                                                        colSpan={
                                                            providerTypeTab ===
                                                                "Tập thể"
                                                                ? 6
                                                                : 5
                                                        }
                                                        className="py-8 text-center text-teal/50 font-medium text-[11px]"
                                                    >
                                                        Không
                                                        có
                                                        đối
                                                        tác
                                                        nào.
                                                    </td>
                                                </tr>
                                            ) : (
                                                filteredProviders.map(
                                                    (
                                                        provider
                                                    ) => (
                                                        <tr
                                                            key={
                                                                provider.id
                                                            }
                                                            onClick={() =>
                                                                setViewingProviderDetail(
                                                                    provider.id
                                                                )
                                                            }
                                                            className="hover:bg-sky/5 text-navy/80 transition-colors cursor-pointer"
                                                        >
                                                            <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">
                                                                {
                                                                    provider.id
                                                                }
                                                            </td>

                                                            <td className="py-2.5 px-3">
                                                                <div className="flex items-center gap-2">
                                                                    <img
                                                                        src={
                                                                            provider.avatar
                                                                        }
                                                                        alt={
                                                                            provider.brandName
                                                                        }
                                                                        className="w-6 h-6 rounded-lg object-cover border border-sky/20 bg-white flex-shrink-0"
                                                                    />

                                                                    <span className="font-bold text-navy text-[12px] truncate">
                                                                        {
                                                                            provider.brandName
                                                                        }
                                                                    </span>
                                                                </div>
                                                            </td>

                                                            <td className="py-2.5 px-3 font-bold text-teal/70">
                                                                {
                                                                    provider.type
                                                                }
                                                            </td>

                                                            {providerTypeTab ===
                                                                "Tập thể" && (
                                                                    <td
                                                                        className="py-2.5 px-3"
                                                                        onClick={(
                                                                            event
                                                                        ) =>
                                                                            event.stopPropagation()
                                                                        }
                                                                    >
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                handleViewStaff(
                                                                                    provider
                                                                                )
                                                                            }
                                                                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-teal bg-sky/5 rounded border border-sky/40 hover:bg-sky/20 transition-all cursor-pointer shadow-2xs"
                                                                        >
                                                                            <Users
                                                                                size={
                                                                                    11
                                                                                }
                                                                            />

                                                                            {
                                                                                provider.staffCount
                                                                            }
                                                                        </button>
                                                                    </td>
                                                                )}

                                                            <td className="py-2.5 px-3 truncate font-medium text-navy/70">
                                                                {provider.services.join(
                                                                    ", "
                                                                )}
                                                            </td>

                                                            <td className="py-2.5 px-4 text-center">
                                                                {renderStatusBadge(
                                                                    provider.status
                                                                )}
                                                            </td>
                                                        </tr>
                                                    )
                                                )
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                    </div>
                </>
            )}

            {/* CUSTOMER DETAIL */}
            {activeCustomerDetail && (
                <CustomerDetail
                    customer={
                        activeCustomerDetail
                    }
                    renderStatusBadge={
                        renderStatusBadge
                    }
                    onBack={goBack}
                />
            )}

            {/* PROVIDER DETAIL */}
            {activeProviderDetail &&
                !viewingStaffProvider && (
                    <ProviderDetail
                        provider={
                            activeProviderDetail
                        }
                        renderStatusBadge={
                            renderStatusBadge
                        }
                        onBack={goBack}
                        onViewStaff={
                            setViewingStaffProvider
                        }
                    />
                )}

            {/* STAFF LIST */}
            {activeProviderStaff && (
                <StaffList
                    provider={
                        activeProviderStaff
                    }
                    staffs={
                        providerStaffs
                    }
                    renderStaffStatusBadge={
                        renderStaffStatusBadge
                    }
                    onBack={goBack}
                />
            )}
        </div>
    );
};

export default UserManagement;
