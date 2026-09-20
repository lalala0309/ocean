import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    approveProviderRequest,
    getAllProviderRequests,
    getProviderRequestDetail,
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
        new Date(
            value
        );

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
        "vi-VN"
    );
};

const formatDateTime = (
    value
) => {
    if (!value) {
        return "—";
    }

    const date =
        new Date(
            value
        );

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
        {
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
     * LOAD
     * =====================================================
     */

    const loadRequests =
        async (
            preferredId = null
        ) => {
            try {
                setLoading(
                    true
                );

                setError(
                    ""
                );

                const [
                    requestResponse,
                    categoryResponse,
                ] =
                    await Promise.all(
                        [
                            getAllProviderRequests(),
                            getServiceCategories(),
                        ]
                    );

                const rawRequests =
                    normalizeArray(
                        requestResponse
                    );

                const categories =
                    normalizeArray(
                        categoryResponse
                    );

                const detailResponses =
                    await Promise.all(
                        rawRequests.map(
                            async (
                                item
                            ) => {
                                try {
                                    return await getProviderRequestDetail(
                                        item.requestId
                                    );
                                } catch (
                                detailError
                                ) {
                                    console.error(
                                        "LOAD PROVIDER REQUEST DETAIL ERROR:",
                                        item.requestId,
                                        detailError
                                    );

                                    return item;
                                }
                            }
                        )
                    );

                const mapped =
                    detailResponses.map(
                        (
                            detail
                        ) =>
                            buildViewModel(
                                detail,
                                categories
                            )
                    );

                setRequests(
                    mapped
                );

                if (
                    preferredId &&
                    mapped.some(
                        (
                            item
                        ) =>
                            Number(
                                item.id
                            ) ===
                            Number(
                                preferredId
                            )
                    )
                ) {
                    setSelectedId(
                        preferredId
                    );

                    return;
                }

                if (
                    window.innerWidth >=
                    1024 &&
                    mapped.length >
                    0
                ) {
                    setSelectedId(
                        mapped[0].id
                    );
                } else {
                    setSelectedId(
                        null
                    );
                }
            } catch (
            loadError
            ) {
                console.error(
                    "LOAD PROVIDER REQUESTS ERROR:",
                    loadError
                );

                setRequests(
                    []
                );

                setError(
                    loadError
                        ?.response
                        ?.data
                        ?.message ||
                    loadError?.message ||
                    "Không thể tải danh sách hồ sơ."
                );
            } finally {
                setLoading(
                    false
                );
            }
        };

    useEffect(
        () => {
            void loadRequests();

            // eslint-disable-next-line react-hooks/exhaustive-deps
        },
        []
    );

    /*
     * =====================================================
     * FILTER
     * =====================================================
     */

    const filteredRequests =
        useMemo(
            () => {
                const search =
                    keyword
                        .trim()
                        .toLowerCase();

                return requests.filter(
                    (
                        item
                    ) => {
                        const statusMatch =
                            selectedStatus ===
                            STATUS_ALL ||
                            item.status ===
                            selectedStatus;

                        if (
                            !statusMatch
                        ) {
                            return false;
                        }

                        if (
                            !search
                        ) {
                            return true;
                        }

                        const text =
                            [
                                item.id,
                                `hs${item.id}`,
                                item.fullName,
                                item.providerName,
                                item.email,
                                item.phone,
                            ]
                                .filter(
                                    Boolean
                                )
                                .join(
                                    " "
                                )
                                .toLowerCase();

                        return text.includes(
                            search
                        );
                    }
                );
            },
            [
                requests,
                keyword,
                selectedStatus,
            ]
        );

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

    const pendingCount =
        requests.filter(
            (item) =>
                item.status ===
                "Chờ xét duyệt"
        ).length;

    const approvedCount =
        requests.filter(
            (item) =>
                item.status ===
                "Đã phê duyệt"
        ).length;

    const rejectedCount =
        requests.filter(
            (item) =>
                item.status ===
                "Đã từ chối"
        ).length;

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
                        requests.length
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
