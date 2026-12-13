import { parseApiDateTime, DISPLAY_TIME_ZONE } from "../../../../utils/dateTime";
import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    approveProviderRequest,
    getProviderRequestsPage,
    rejectProviderRequest,
    resolveProviderFileUrl,
} from "../../../../api/ProviderApi";

import {
    getServiceCategories,
} from "../../../../api/ServiceApi";

import ProviderApprovalHeader from "../../../../components/admin/business/registrations/ProviderApprovalHeader";
import ProviderApprovalWorkspace from "../../../../components/admin/business/registrations/ProviderApprovalWorkspace";

const STATUS_ALL =
    "ALL";

const PAGE_SIZE = 10;

const API_STATUS = {
    "Chờ xét duyệt": "PENDING",
    "Đã phê duyệt": "APPROVED",
    "Đã từ chối": "REJECTED",
};

const normalizeArray = (
    value
) => {
    if (
        Array.isArray(
            value
        )
    ) {
        return value;
    }

    if (
        Array.isArray(
            value?.content
        )
    ) {
        return value.content;
    }

    if (
        Array.isArray(
            value?.data
        )
    ) {
        return value.data;
    }

    return [];
};

const mapStatus = (
    status
) => {
    if (
        status ===
        "APPROVED"
    ) {
        return "Đã phê duyệt";
    }

    if (
        status ===
        "REJECTED"
    ) {
        return "Đã từ chối";
    }

    return "Chờ xét duyệt";
};

const mapGender = (
    gender
) => {
    if (
        gender ===
        "MALE"
    ) {
        return "Nam";
    }

    if (
        gender ===
        "FEMALE"
    ) {
        return "Nữ";
    }

    if (
        gender ===
        "OTHER"
    ) {
        return "Khác";
    }

    return (
        gender ||
        "—"
    );
};

const mapProviderType = (
    type
) => {
    if (
        type ===
        "INDIVIDUAL"
    ) {
        return "Cá nhân";
    }

    if (
        type ===
        "ORGANIZATION"
    ) {
        return "Tổ chức";
    }

    return "—";
};

const formatDate = (
    value
) => {
    if (!value) {
        return "—";
    }

    const date =
        (parseApiDateTime(value) ?? new Date(NaN));

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return String(
            value
        );
    }

    return date.toLocaleDateString(
        "vi-VN", { timeZone: DISPLAY_TIME_ZONE }
    );
};

const formatDateTime = (
    value
) => {
    if (!value) {
        return "—";
    }

    const date =
        (parseApiDateTime(value) ?? new Date(NaN));

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return String(
            value
        );
    }

    return date.toLocaleString(
        "vi-VN",
        { timeZone: DISPLAY_TIME_ZONE, 
            hour:
                "2-digit",
            minute:
                "2-digit",
            day:
                "2-digit",
            month:
                "2-digit",
            year:
                "numeric",
        }
    );
};

const buildViewModel = (
    detail,
    categories
) => {
    const category =
        categories.find(
            (item) =>
                Number(
                    item.categoryId
                ) ===
                Number(
                    detail.serviceCategoryId
                )
        );

    return {
        id:
            detail.requestId,

        fullName:
            detail.fullName ||
            `Owner ${detail.ownerAuthId || ""}`,

        email:
            detail.email ||
            "—",

        phone:
            detail.phone ||
            "—",

        dateOfBirth:
            formatDate(
                detail.dateOfBirth
            ),

        genderLabel:
            mapGender(
                detail.gender
            ),

        identityNumber:
            detail.identityNumber ||
            "—",

        providerName:
            detail.shopName ||
            "—",

        shopPhone:
            detail.shopPhone ||
            "—",

        providerType:
            detail.providerType,

        providerTypeLabel:
            mapProviderType(
                detail.providerType
            ),

        serviceCategoryName:
            category?.name ||
            category?.categoryName ||
            detail.serviceCategoryName ||
            (
                detail.serviceCategoryId !=
                    null
                    ? `Mã ${detail.serviceCategoryId}`
                    : "—"
            ),

        experienceYears:
            detail.experienceYears,

        experienceDescription:
            detail.experienceDescription ||
            "",

        taxCode:
            detail.taxCode ||
            "—",

        identityFrontUrl:
            resolveProviderFileUrl(
                detail.identityFrontUrl
            ),

        identityBackUrl:
            resolveProviderFileUrl(
                detail.identityBackUrl
            ),

        certificateUrl:
            resolveProviderFileUrl(
                detail.certificateUrl
            ),

        businessLicenseUrl:
            resolveProviderFileUrl(
                detail.businessLicenseUrl
            ),

        status:
            mapStatus(
                detail.status
            ),

        rejectReason:
            detail.rejectReason ||
            "",

        createdAtLabel:
            formatDateTime(
                detail.createdAt
            ),

        reviewedAtLabel:
            formatDateTime(
                detail.reviewedAt
            ),
    };
};

export default function ProviderApproval() {
    const [
        requests,
        setRequests,
    ] =
        useState([]);

    const [
        keyword,
        setKeyword,
    ] =
        useState("");

    const [
        selectedStatus,
        setSelectedStatus,
    ] =
        useState(
            STATUS_ALL
        );

    const [
        selectedId,
        setSelectedId,
    ] =
        useState(null);

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        error,
        setError,
    ] =
        useState("");

    const [
        approvingId,
        setApprovingId,
    ] =
        useState(null);

    const [
        rejectingId,
        setRejectingId,
    ] =
        useState(null);

    /*
     * =====================================================
     * LOAD (tải từng phần)
     * =====================================================
     */

    const [page, setPage] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [counts, setCounts] = useState({
        all: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
    });

    const [categories, setCategories] = useState([]);
    const requestSeq = useRef(0);

    const loadRequests = async (preferredId = null, targetPage = null) => {
        const seq = ++requestSeq.current;
        // Có preferredId (làm mới, duyệt, từ chối): ở lại trang đang xem
        let nextPage = targetPage ?? (preferredId ? page : 0);

        try {
            setLoading(true);
            setError("");

            const fetchPage = (number) =>
                getProviderRequestsPage({
                    status: API_STATUS[selectedStatus],
                    keyword: keyword.trim(),
                    page: number,
                    size: PAGE_SIZE,
                });

            const [firstResponse, categoryResponse] = await Promise.all([
                fetchPage(nextPage),
                categories.length > 0
                    ? Promise.resolve(categories)
                    : getServiceCategories(),
            ]);

            let pageResponse = firstResponse;

            // Trang hiện tại bị trống (vd: duyệt hồ sơ cuối cùng) thì lùi 1 trang
            if (nextPage > 0 && normalizeArray(pageResponse).length === 0) {
                nextPage -= 1;
                pageResponse = await fetchPage(nextPage);
            }

            if (seq !== requestSeq.current) {
                return;
            }

            const categoryList = normalizeArray(categoryResponse);

            const mapped = normalizeArray(pageResponse).map((item) =>
                buildViewModel(item, categoryList)
            );

            setCategories(categoryList);
            setRequests(mapped);
            setCounts(pageResponse.counts);
            setTotalElements(pageResponse.totalElements);
            setPage(nextPage);

            if (
                preferredId &&
                mapped.some((item) => Number(item.id) === Number(preferredId))
            ) {
                setSelectedId(preferredId);
                return;
            }

            if (window.innerWidth >= 1024 && mapped.length > 0) {
                setSelectedId(mapped[0].id);
            } else {
                setSelectedId(null);
            }
        } catch (loadError) {
            if (seq !== requestSeq.current) {
                return;
            }

            console.error("LOAD PROVIDER REQUESTS ERROR:", loadError);
            setRequests([]);
            setTotalElements(0);
            setError(
                loadError?.response?.data?.message ||
                    loadError?.message ||
                    "Không thể tải danh sách hồ sơ."
            );
        } finally {
            if (seq === requestSeq.current) {
                setLoading(false);
            }
        }
    };

    // Đổi tab hoặc gõ tìm kiếm: chờ 300ms rồi tải lại từ trang đầu
    useEffect(
        () => {
            const timer = setTimeout(() => {
                void loadRequests();
            }, 300);

            return () => clearTimeout(timer);

            // eslint-disable-next-line react-hooks/exhaustive-deps
        },
        [selectedStatus, keyword]
    );

    // Server đã lọc theo trạng thái và từ khóa
    const filteredRequests = requests;

    const selectedRequest =
        useMemo(
            () =>
                requests.find(
                    (
                        item
                    ) =>
                        Number(
                            item.id
                        ) ===
                        Number(
                            selectedId
                        )
                ) ||
                null,
            [
                requests,
                selectedId,
            ]
        );

    useEffect(
        () => {
            if (
                !selectedId
            ) {
                return;
            }

            const visible =
                filteredRequests.some(
                    (
                        item
                    ) =>
                        Number(
                            item.id
                        ) ===
                        Number(
                            selectedId
                        )
                );

            if (
                !visible
            ) {
                if (
                    window.innerWidth >=
                    1024 &&
                    filteredRequests.length >
                    0
                ) {
                    setSelectedId(
                        filteredRequests[
                            0
                        ].id
                    );
                } else {
                    setSelectedId(
                        null
                    );
                }
            }
        },
        [
            filteredRequests,
            selectedId,
        ]
    );

    /*
     * =====================================================
     * SUMMARY
     * =====================================================
     */

    const pendingCount = counts.pending;
    const approvedCount = counts.approved;
    const rejectedCount = counts.rejected;

    /*
     * =====================================================
     * ACTION
     * =====================================================
     */

    const handleApprove =
        async (
            id
        ) => {
            if (
                approvingId ||
                rejectingId
            ) {
                return;
            }

            try {
                setApprovingId(
                    id
                );

                await approveProviderRequest(
                    id
                );

                await loadRequests(
                    id
                );
            } catch (
            approveError
            ) {
                console.error(
                    "APPROVE PROVIDER REQUEST ERROR:",
                    approveError
                );

                window.alert(
                    approveError
                        ?.response
                        ?.data
                        ?.message ||
                    "Phê duyệt hồ sơ thất bại."
                );
            } finally {
                setApprovingId(
                    null
                );
            }
        };

    const handleReject =
        async (
            id,
            reason
        ) => {
            if (
                approvingId ||
                rejectingId
            ) {
                return;
            }

            try {
                setRejectingId(
                    id
                );

                await rejectProviderRequest(
                    id,
                    reason
                );

                await loadRequests(
                    id
                );
            } catch (
            rejectError
            ) {
                console.error(
                    "REJECT PROVIDER REQUEST ERROR:",
                    rejectError
                );

                window.alert(
                    rejectError
                        ?.response
                        ?.data
                        ?.message ||
                    "Từ chối hồ sơ thất bại."
                );
            } finally {
                setRejectingId(
                    null
                );
            }
        };

    /*
     * =====================================================
     * UI
     * =====================================================
     */

    return (
        <div className="h-[calc(100dvh-var(--admin-topbar-height,64px))] w-full overflow-hidden px-3 text-slate-900 md:px-4 xl:px-5">
            <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col gap-2 py-2">
                <ProviderApprovalHeader
                    total={
                        counts.all
                    }
                    pending={
                        pendingCount
                    }
                    approved={
                        approvedCount
                    }
                    rejected={
                        rejectedCount
                    }
                    loading={
                        loading
                    }
                    onRefresh={() =>
                        loadRequests(
                            selectedId
                        )
                    }
                />

                <ProviderApprovalWorkspace
                    allRequests={
                        requests
                    }
                    requests={
                        filteredRequests
                    }
                    counts={{
                        ALL: counts.all,
                        "Chờ xét duyệt": counts.pending,
                        "Đã phê duyệt": counts.approved,
                        "Đã từ chối": counts.rejected,
                    }}
                    page={page}
                    totalPages={Math.max(
                        1,
                        Math.ceil(totalElements / PAGE_SIZE)
                    )}
                    onPageChange={(number) =>
                        loadRequests(null, number)
                    }
                    keyword={
                        keyword
                    }
                    selectedStatus={
                        selectedStatus
                    }
                    selectedRequest={
                        selectedRequest
                    }
                    loading={
                        loading
                    }
                    error={
                        error
                    }
                    onKeywordChange={
                        setKeyword
                    }
                    onStatusChange={
                        setSelectedStatus
                    }
                    onSelect={
                        setSelectedId
                    }
                    onBack={() =>
                        setSelectedId(
                            null
                        )
                    }
                    onRetry={() =>
                        loadRequests()
                    }
                    onApprove={
                        handleApprove
                    }
                    onReject={
                        handleReject
                    }
                    approvingId={
                        approvingId
                    }
                    rejectingId={
                        rejectingId
                    }
                />
            </div>
        </div>
    );
}