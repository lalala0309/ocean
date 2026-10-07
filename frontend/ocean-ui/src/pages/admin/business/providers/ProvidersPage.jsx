import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    getProviderProfile,
} from "../../../../api/ProviderApi";

import {
    getUsers,
} from "../../../../api/UserApi";

import ProviderFilterBar from "../../../../components/admin/business/providers/list/ProviderFilterBar";
import ProviderPageHeader from "../../../../components/admin/business/providers/list/ProviderPageHeader";
import ProviderTable from "../../../../components/admin/business/providers/list/ProviderTable";

const STATUS_ALL =
    "Tất cả";

const TYPE_ALL =
    "Tất cả";

/*
 * ============================================================
 * STATUS
 * ============================================================
 */

const convertStatus = (
    status
) => {
    if (
        status === "ACTIVE"
    ) {
        return "Đang hoạt động";
    }

    if (
        status === "SUSPENDED"
    ) {
        return "Tạm khóa";
    }

    if (
        status === "BANNED"
    ) {
        return "Khóa vĩnh viễn";
    }

    return "Đang hoạt động";
};

/*
 * ============================================================
 * PROVIDER TYPE
 * ============================================================
 */

const convertProviderType = (
    role
) => {
    if (
        role ===
        "SERVICE_PROVIDER_ORGANIZATION"
    ) {
        return "Tập thể";
    }

    return "Cá nhân";
};

/*
 * ============================================================
 * PAGE
 * ============================================================
 */

const ProvidersPage = () => {
    const navigate =
        useNavigate();

    const [
        providers,
        setProviders,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState("");

    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        selectedStatus,
        setSelectedStatus,
    ] = useState(
        STATUS_ALL
    );

    const [
        selectedType,
        setSelectedType,
    ] = useState(
        TYPE_ALL
    );

    /*
     * =====================================================
     * LOAD PROVIDERS
     * =====================================================
     */

    const loadProviders =
        useCallback(async () => {
            try {
                setLoading(true);
                setError("");

                /*
                 * -------------------------------------------------
                 * 1. LOAD AUTH USERS
                 * -------------------------------------------------
                 */

                const userData =
                    await getUsers();

                const providerUsers =
                    Array.isArray(
                        userData
                    )
                        ? userData.filter(
                            (
                                user
                            ) =>
                                user.role ===
                                "SERVICE_PROVIDER_INDIVIDUAL" ||
                                user.role ===
                                "SERVICE_PROVIDER_ORGANIZATION"
                        )
                        : [];

                console.log(
                    "PROVIDER USERS:",
                    providerUsers
                );

                /*
                 * -------------------------------------------------
                 * 2. LOAD PROVIDER PROFILE
                 * -------------------------------------------------
                 *
                 * Auth Service chỉ cung cấp thông tin tài khoản.
                 *
                 * Tên cửa hàng + avatar Provider phải lấy từ
                 * Provider Service thông qua getProviderProfile.
                 */

                const result =
                    await Promise.all(
                        providerUsers.map(
                            async (
                                user
                            ) => {
                                let profile =
                                    null;

                                try {
                                    profile =
                                        await getProviderProfile(
                                            user.authId
                                        );

                                    console.log(
                                        "PROVIDER PROFILE SUCCESS:",
                                        user.authId,
                                        profile
                                    );

                                    console.log(
                                        "PROVIDER AVATAR:",
                                        user.authId,
                                        profile
                                            ?.avatarUrl
                                    );
                                } catch (
                                profileError
                                ) {
                                    console.error(
                                        "PROVIDER PROFILE FAILED:",
                                        user.authId,
                                        profileError
                                    );

                                    console.error(
                                        "PROVIDER PROFILE STATUS:",
                                        profileError
                                            ?.response
                                            ?.status
                                    );

                                    console.error(
                                        "PROVIDER PROFILE DATA:",
                                        profileError
                                            ?.response
                                            ?.data
                                    );
                                }

                                /*
                                 * -----------------------------------------
                                 * PROVIDER TABLE DTO
                                 * -----------------------------------------
                                 *
                                 * Không lấy danh mục.
                                 * Không lấy nhân sự.
                                 *
                                 * Các dữ liệu đó chỉ tải khi Admin mở
                                 * trang chi tiết Provider.
                                 */

                                return {
                                    authId:
                                        user.authId,

                                    profileId:
                                        profile
                                            ?.profileId ??
                                        null,

                                    id: `NCC${String(
                                        user.authId
                                    ).padStart(
                                        2,
                                        "0"
                                    )}`,

                                    /*
                                     * Ưu tiên tên cửa hàng Provider.
                                     *
                                     * user.fullName chỉ fallback nếu API
                                     * Provider Profile bị lỗi.
                                     */
                                    brandName:
                                        profile
                                            ?.shopName ||
                                        user.fullName ||
                                        "Chưa cập nhật",

                                    /*
                                     * Giữ owner để truyền sang detail,
                                     * nhưng không render ở table.
                                     */
                                    ownerName:
                                        profile
                                            ?.ownerFullName ||
                                        user.fullName ||
                                        "Chưa cập nhật",

                                    /*
                                     * Email tài khoản owner.
                                     */
                                    email:
                                        user.email ||
                                        profile
                                            ?.ownerEmail ||
                                        "Chưa cập nhật",

                                    /*
                                     * Số điện thoại hiển thị ở table:
                                     * ưu tiên số cửa hàng.
                                     */
                                    phone:
                                        profile
                                            ?.shopPhone ||
                                        user.phone ||
                                        profile
                                            ?.ownerPhone ||
                                        "Chưa cập nhật",

                                    /*
                                     * MÔ HÌNH KINH DOANH
                                     */
                                    type:
                                        convertProviderType(
                                            user.role
                                        ),

                                    /*
                                     * QUAN TRỌNG:
                                     *
                                     * Avatar chỉ lấy từ Provider Profile.
                                     *
                                     * Không fallback sang avatar Auth User.
                                     * Nếu Provider chưa có avatar thì
                                     * ProviderAvatar sẽ hiển thị initials.
                                     */
                                    avatarUrl:
                                        profile
                                            ?.avatarUrl ||
                                        "",

                                    /*
                                     * Cover giữ lại để khi chuyển detail
                                     * có thể sử dụng ngay nếu cần.
                                     */
                                    coverUrl:
                                        profile
                                            ?.coverUrl ||
                                        "",

                                    /*
                                     * Một số thông tin detail có thể dùng.
                                     */
                                    description:
                                        profile
                                            ?.description ||
                                        "",

                                    providerType:
                                        profile
                                            ?.providerType ||
                                        null,

                                    isOpen:
                                        profile
                                            ?.isOpen,

                                    /*
                                     * Ngày tham gia thuộc Auth User.
                                     */
                                    joinDate:
                                        user.createdAt
                                            ? new Date(
                                                user.createdAt
                                            ).toLocaleDateString(
                                                "vi-VN"
                                            )
                                            : "Chưa cập nhật",

                                    createdAt:
                                        user.createdAt ||
                                        null,

                                    /*
                                     * Trạng thái tài khoản Admin quản lý.
                                     */
                                    status:
                                        convertStatus(
                                            user.status
                                        ),
                                };
                            }
                        )
                    );

                console.log(
                    "FINAL PROVIDERS:",
                    result
                );

                setProviders(
                    result
                );
            } catch (err) {
                console.error(
                    "LOAD PROVIDERS ERROR:",
                    err
                );

                setProviders([]);

                setError(
                    err?.message ||
                    "Không thể tải danh sách nhà cung cấp."
                );
            } finally {
                setLoading(false);
            }
        }, []);

    /*
     * =====================================================
     * INITIAL LOAD
     * =====================================================
     */

    useEffect(() => {
        loadProviders();
    }, [loadProviders]);

    /*
     * =====================================================
     * STATUS FILTER
     * =====================================================
     */

    const statusOptions =
        useMemo(() => {
            const statuses = [
                STATUS_ALL,
                "Đang hoạt động",
                "Tạm khóa",
                "Khóa vĩnh viễn",
            ];

            return statuses.map(
                (status) => ({
                    value:
                        status,

                    label:
                        status,

                    count:
                        status ===
                            STATUS_ALL
                            ? providers.length
                            : providers.filter(
                                (
                                    provider
                                ) =>
                                    provider.status ===
                                    status
                            ).length,
                })
            );
        }, [providers]);

    /*
     * =====================================================
     * TYPE FILTER
     * =====================================================
     */

    const typeOptions =
        useMemo(
            () => [
                {
                    value:
                        TYPE_ALL,

                    label:
                        "Tất cả",

                    count:
                        providers.length,
                },

                {
                    value:
                        "Cá nhân",

                    label:
                        "Cá nhân",

                    count:
                        providers.filter(
                            (
                                provider
                            ) =>
                                provider.type ===
                                "Cá nhân"
                        ).length,
                },

                {
                    value:
                        "Tập thể",

                    label:
                        "Tập thể",

                    count:
                        providers.filter(
                            (
                                provider
                            ) =>
                                provider.type ===
                                "Tập thể"
                        ).length,
                },
            ],
            [providers]
        );

    /*
     * =====================================================
     * FILTER PROVIDERS
     * =====================================================
     */

    const filteredProviders =
        useMemo(() => {
            const search =
                keyword
                    .trim()
                    .toLowerCase();

            return providers.filter(
                (
                    provider
                ) => {
                    /*
                     * STATUS
                     */

                    const statusMatch =
                        selectedStatus ===
                        STATUS_ALL ||
                        provider.status ===
                        selectedStatus;

                    /*
                     * BUSINESS MODEL
                     */

                    const typeMatch =
                        selectedType ===
                        TYPE_ALL ||
                        provider.type ===
                        selectedType;

                    if (
                        !statusMatch ||
                        !typeMatch
                    ) {
                        return false;
                    }

                    /*
                     * NO SEARCH KEYWORD
                     */

                    if (!search) {
                        return true;
                    }

                    /*
                     * SEARCH
                     */

                    const searchableText =
                        [
                            provider.id,
                            provider.brandName,
                            provider.email,
                            provider.phone,
                            provider.type,
                        ]
                            .filter(
                                Boolean
                            )
                            .join(" ")
                            .toLowerCase();

                    return searchableText.includes(
                        search
                    );
                }
            );
        }, [
            providers,
            keyword,
            selectedStatus,
            selectedType,
        ]);

    /*
     * =====================================================
     * SUMMARY
     * =====================================================
     */

    const activeCount =
        useMemo(
            () =>
                providers.filter(
                    (
                        provider
                    ) =>
                        provider.status ===
                        "Đang hoạt động"
                ).length,
            [providers]
        );

    const individualCount =
        useMemo(
            () =>
                providers.filter(
                    (
                        provider
                    ) =>
                        provider.type ===
                        "Cá nhân"
                ).length,
            [providers]
        );

    const organizationCount =
        useMemo(
            () =>
                providers.filter(
                    (
                        provider
                    ) =>
                        provider.type ===
                        "Tập thể"
                ).length,
            [providers]
        );

    /*
     * =====================================================
     * RESET FILTER
     * =====================================================
     */

    const handleReset = () => {
        setKeyword("");

        setSelectedStatus(
            STATUS_ALL
        );

        setSelectedType(
            TYPE_ALL
        );
    };

    /*
     * =====================================================
     * VIEW PROVIDER
     * =====================================================
     */

    const handleView = (
        provider
    ) => {
        if (!provider) {
            return;
        }

        /*
         * Route detail hiện tại dùng Provider Profile ID.
         *
         * Nếu API profile lỗi mới fallback authId.
         */
        const providerId =
            provider.profileId ??
            provider.authId;

        if (!providerId) {
            return;
        }

        navigate(
            `/admin/business/providers/${providerId}`,
            {
                state: {
                    provider,
                },
            }
        );
    };

    /*
     * =====================================================
     * RENDER
     * =====================================================
     */

    return (
        <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
            <div className="mx-auto max-w-[1600px] space-y-2">
                {/* =========================================
                    PAGE HEADER
                ========================================== */}

                <ProviderPageHeader
                    totalProviders={
                        providers.length
                    }
                    activeProviders={
                        activeCount
                    }
                    individualCount={
                        individualCount
                    }
                    organizationCount={
                        organizationCount
                    }
                    loading={
                        loading
                    }
                    onRefresh={
                        loadProviders
                    }
                />

                {/* =========================================
                    FILTER
                ========================================== */}

                <ProviderFilterBar
                    keyword={
                        keyword
                    }
                    selectedStatus={
                        selectedStatus
                    }
                    selectedType={
                        selectedType
                    }
                    statusOptions={
                        statusOptions
                    }
                    typeOptions={
                        typeOptions
                    }
                    resultCount={
                        filteredProviders.length
                    }
                    onKeywordChange={
                        setKeyword
                    }
                    onStatusChange={
                        setSelectedStatus
                    }
                    onTypeChange={
                        setSelectedType
                    }
                    onReset={
                        handleReset
                    }
                />

                {/* =========================================
                    TABLE
                ========================================== */}

                <ProviderTable
                    providers={
                        filteredProviders
                    }
                    loading={
                        loading
                    }
                    error={
                        error
                    }
                    onRetry={
                        loadProviders
                    }
                    onView={
                        handleView
                    }
                />
            </div>
        </div>
    );
};

export default ProvidersPage;
