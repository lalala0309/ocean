import { formatApiDate } from "../../../../utils/dateTime";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    getProviderSummariesByUserIds,
    getProviderUserIdsByShop,
} from "../../../../api/ProviderApi";

import {
    getAdminUsersPage,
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

const PAGE_SIZE = 10;

const PROVIDER_ROLES = [
    "SERVICE_PROVIDER_INDIVIDUAL",
    "SERVICE_PROVIDER_ORGANIZATION",
];

const TYPE_ROLE = {
    "Cá nhân": "SERVICE_PROVIDER_INDIVIDUAL",
    "Tập thể": "SERVICE_PROVIDER_ORGANIZATION",
};

const STATUS_API = {
    "Đang hoạt động": "ACTIVE",
    "Tạm khóa": "SUSPENDED",
    "Khóa vĩnh viễn": "BANNED",
};

const toProviderRow = (user, profile) => ({
    authId: user.authId,
    profileId: profile?.profileId ?? null,
    id: `NCC${String(user.authId).padStart(2, "0")}`,
    brandName: profile?.shopName || user.fullName || "Chưa cập nhật",
    ownerName: user.fullName || "Chưa cập nhật",
    email: user.email || "Chưa cập nhật",
    phone: profile?.shopPhone || user.phone || "Chưa cập nhật",
    type: convertProviderType(user.role),
    avatarUrl: profile?.avatarUrl || "",
    coverUrl: profile?.coverUrl || "",
    description: profile?.description || "",
    providerType: profile?.providerType || null,
    isOpen: profile?.isOpen,
    joinDate: user.createdAt
        ? formatApiDate(user.createdAt)
        : "Chưa cập nhật",
    createdAt: user.createdAt || null,
    status: convertStatus(user.status),
});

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
     * LOAD PROVIDERS (phân trang ở server)
     * =====================================================
     */

    const [page, setPage] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [counts, setCounts] = useState([]);
    const [reload, setReload] = useState(0);
    const requestSeq = useRef(0);

    const loadProviders = useCallback(() => {
        setReload((value) => value + 1);
    }, []);

    useEffect(() => {
        const seq = ++requestSeq.current;

        setLoading(true);
        setError("");

        // Chờ 300ms để không gọi API theo từng phím gõ
        const timer = setTimeout(async () => {
            try {
                const search = keyword.trim();

                const extraIds = search
                    ? await getProviderUserIdsByShop(search)
                    : [];

                const data = await getAdminUsersPage({
                    roles:
                        selectedType === TYPE_ALL
                            ? PROVIDER_ROLES
                            : [TYPE_ROLE[selectedType]],
                    status: STATUS_API[selectedStatus],
                    keyword: search,
                    extraIds,
                    page,
                    size: PAGE_SIZE,
                });

                const users = data?.content ?? [];

                const profiles =
                    users.length > 0
                        ? await getProviderSummariesByUserIds(
                              users.map((user) => user.authId)
                          )
                        : [];

                if (seq !== requestSeq.current) {
                    return;
                }

                const profileByUser = new Map(
                    profiles.map((profile) => [profile.userId, profile])
                );

                setProviders(
                    users.map((user) =>
                        toProviderRow(user, profileByUser.get(user.authId))
                    )
                );
                setTotalElements(data?.totalElements ?? 0);

                // Số đếm trên thẻ và bộ lọc tính trên toàn bộ nhà cung cấp
                if (selectedType === TYPE_ALL) {
                    setCounts(data?.counts ?? []);
                }

                setLoading(false);
            } catch (err) {
                if (seq !== requestSeq.current) {
                    return;
                }

                console.error("LOAD PROVIDERS ERROR:", err);
                setProviders([]);
                setTotalElements(0);
                setError(err?.message || "Không thể tải danh sách nhà cung cấp.");
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [keyword, selectedStatus, selectedType, page, reload]);

    /*
     * =====================================================
     * SUMMARY + FILTER OPTIONS
     * =====================================================
     */

    const countBy = (match) =>
        counts
            .filter(match)
            .reduce((sum, item) => sum + Number(item.total), 0);

    const totalCount = countBy(() => true);
    const activeCount = countBy(
        (item) => convertStatus(item.status) === "Đang hoạt động"
    );
    const individualCount = countBy(
        (item) => convertProviderType(item.role) === "Cá nhân"
    );
    const organizationCount = countBy(
        (item) => convertProviderType(item.role) === "Tập thể"
    );

    const statusOptions = [
        STATUS_ALL,
        "Đang hoạt động",
        "Tạm khóa",
        "Khóa vĩnh viễn",
    ].map((status) => ({
        value: status,
        label: status,
        count:
            status === STATUS_ALL
                ? totalCount
                : countBy((item) => convertStatus(item.status) === status),
    }));

    const typeOptions = [
        { value: TYPE_ALL, label: "Tất cả", count: totalCount },
        { value: "Cá nhân", label: "Cá nhân", count: individualCount },
        { value: "Tập thể", label: "Tập thể", count: organizationCount },
    ];

    // Đổi bộ lọc thì quay về trang đầu
    const changeFilter = (setter) => (value) => {
        setter(value);
        setPage(0);
    };

    /*
     * =====================================================
     * RESET FILTER
     * =====================================================
     */

    const handleReset = () => {
        setPage(0);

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
                        totalCount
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
                        totalElements
                    }
                    onKeywordChange={changeFilter(setKeyword)}
                    onStatusChange={changeFilter(setSelectedStatus)}
                    onTypeChange={changeFilter(setSelectedType)}
                    onReset={
                        handleReset
                    }
                />

                {/* =========================================
                    TABLE
                ========================================== */}

                <ProviderTable
                    providers={
                        providers
                    }
                    page={page}
                    totalPages={Math.max(1, Math.ceil(totalElements / PAGE_SIZE))}
                    totalElements={totalElements}
                    onPageChange={setPage}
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