import { useEffect, useMemo, useState } from "react";

import {
    decideAdminComplaint,
    getAdminComplaintDetail,
    getAdminComplaints,
    resolveComplaintAssetUrl,
} from "../../../../api/ComplaintApi";

import ComplaintDecisionModal from "../../../../components/admin/support/complaints/ComplaintDecisionModal";
import ComplaintManagementHeader from "../../../../components/admin/support/complaints/ComplaintManagementHeader";
import ComplaintWorkspace from "../../../../components/admin/support/complaints/ComplaintWorkspace";

const STATUS_ALL = "ALL";

const STATUS_MAP = {
    NEW: "Chờ xử lý",
    UNDER_REVIEW: "Đang xử lý",
    RESOLVED: "Đã giải quyết",
    REJECTED: "Đã từ chối",
};

const PRIORITY_MAP = {
    LOW: "Thấp",
    MEDIUM: "Trung bình",
    HIGH: "Cao",
    URGENT: "Khẩn cấp",
};

const normalizeResponse = (response) => {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.data?.data)) return response.data.data;
    return [];
};

const unwrapResponse = (response) => {
    return response?.data?.data ?? response?.data ?? response;
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const mapEvidence = (evidences) => {
    // Trường hợp API trả về null, undefined
    // hoặc dữ liệu không phải mảng
    if (!Array.isArray(evidences)) {
        return [];
    }

    return evidences
        .filter((item) => item != null)
        .map((item) => {
            // Hỗ trợ minh chứng dạng chuỗi URL
            const evidence =
                typeof item === "string"
                    ? { fileUrl: item }
                    : item;

            const fileUrl =
                evidence.fileUrl ||
                evidence.url ||
                evidence.imageUrl ||
                "";

            return {
                ...evidence,
                url: fileUrl
                    ? resolveComplaintAssetUrl(fileUrl)
                    : "",
            };
        })
        .filter((item) => Boolean(item.url));
};

const mapComplaintListItem = (item) => ({
    complaintId: item.complaintId,
    customer: item.customerName || "Chưa cập nhật",
    provider: item.providerName || "Chưa cập nhật",
    providerType: item.providerType || "",
    title: item.title || "Khiếu nại",
    reason: item.description || "",
    rawStatus: item.status,
    status: STATUS_MAP[item.status] || item.status,
    level: PRIORITY_MAP[item.priority] || item.priority || "—",
    orderId: item.bookingId != null ? `Booking #${item.bookingId}` : "—",
    received: formatDateTime(item.createdAt),
    evidence: mapEvidence(item.evidences),
    providerResponse: null,
    staffResponse: null,
    adminDecision: item.adminDecision || null,
    penaltyType: item.penaltyType || null,
});

export default function ComplaintManagement() {
    const [complaints, setComplaints] = useState([]);
    const [selectedComplaint, setSelectedComplaint] = useState(null);

    const [keyword, setKeyword] = useState("");
    const [selectedStatus, setSelectedStatus] = useState(STATUS_ALL);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [decisionOpen, setDecisionOpen] = useState(false);
    const [decision, setDecision] = useState("APPROVED_COMPLAINT");
    const [decisionLoading, setDecisionLoading] = useState(false);

    const loadComplaints = async (preferredId = null) => {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");
            const response = await getAdminComplaints(token);

            const mapped = normalizeResponse(response).map(mapComplaintListItem);

            setComplaints(mapped);

            if (
                preferredId &&
                mapped.some(
                    (item) =>
                        Number(item.complaintId) ===
                        Number(preferredId)
                )
            ) {
                await loadDetail(preferredId, mapped);
                return;
            }

            if (window.innerWidth >= 1024 && mapped.length > 0) {
                await loadDetail(mapped[0].complaintId, mapped);
            } else {
                setSelectedComplaint(null);
            }
        } catch (loadError) {
            console.error("LOAD ADMIN COMPLAINTS ERROR:", loadError);

            setError(
                loadError?.response?.data?.message ||
                loadError?.message ||
                "Không thể tải danh sách khiếu nại."
            );
        } finally {
            setLoading(false);
        }
    };

    const loadDetail = async (
        complaintId,
        currentComplaints = complaints
    ) => {
        try {
            const token = localStorage.getItem("token");

            const response =
                await getAdminComplaintDetail(
                    token,
                    complaintId
                );

            const detail =
                unwrapResponse(response);

            const base =
                currentComplaints.find(
                    (item) =>
                        Number(
                            item.complaintId
                        ) ===
                        Number(
                            complaintId
                        )
                ) || {};

            const replies = Array.isArray(detail?.replies)
                ? detail.replies.filter(Boolean)
                : [];

            const providerReply = replies.find(
                (reply) =>
                    reply.responderRole?.startsWith(
                        "SERVICE_PROVIDER"
                    )
            );

            const staffReply = replies.find(
                (reply) =>
                    reply.responderRole === "STAFF"
            );

            const merged = {
                ...base,

                complaintId:
                    detail.complaintId ??
                    base.complaintId,

                rawStatus:
                    detail.status ??
                    base.rawStatus,

                status:
                    STATUS_MAP[
                    detail.status
                    ] ||
                    base.status,

                title:
                    detail.title ||
                    base.title,

                reason:
                    detail.description ||
                    base.reason,

                level:
                    PRIORITY_MAP[
                    detail.priority
                    ] ||
                    base.level,

                orderId:
                    detail.bookingId != null
                        ? `Booking #${detail.bookingId}`
                        : base.orderId,

                received:
                    formatDateTime(
                        detail.createdAt
                    ),

                providerType:
                    providerReply?.responderRole ===
                        "SERVICE_PROVIDER_ORGANIZATION"
                        ? "ORGANIZATION"
                        : base.providerType ||
                        "INDIVIDUAL",

                booking:
                    detail.booking ||
                    null,

                evidence:
                    mapEvidence(
                        detail.evidences
                    ),

                providerResponse:
                    providerReply
                        ? {
                            date:
                                formatDateTime(
                                    providerReply.createdAt
                                ),
                            content:
                                providerReply.message ||
                                "",
                            evidence:
                                mapEvidence(
                                    providerReply.evidences
                                ),
                        }
                        : null,

                staffResponse:
                    staffReply
                        ? {
                            date:
                                formatDateTime(
                                    staffReply.createdAt
                                ),
                            content:
                                staffReply.message ||
                                "",
                            evidence:
                                mapEvidence(
                                    staffReply.evidences
                                ),
                        }
                        : null,

                adminDecision:
                    detail.adminDecision ||
                    null,

                penaltyType:
                    detail.penaltyType ||
                    null,
            };

            setSelectedComplaint(
                merged
            );
        } catch (detailError) {
            console.error(
                "LOAD ADMIN COMPLAINT DETAIL ERROR:",
                detailError
            );

            window.alert(
                detailError
                    ?.response
                    ?.data
                    ?.message ||
                "Không thể tải chi tiết khiếu nại."
            );
        }
    };

    useEffect(() => {
        void loadComplaints();

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const filteredComplaints =
        useMemo(() => {
            const search =
                keyword
                    .trim()
                    .toLowerCase();

            return complaints.filter(
                (item) => {
                    const statusMatch =
                        selectedStatus ===
                        STATUS_ALL ||
                        item.status ===
                        selectedStatus;

                    if (!statusMatch) {
                        return false;
                    }

                    if (!search) {
                        return true;
                    }

                    const text = [
                        item.complaintId,
                        `kn${item.complaintId}`,
                        item.customer,
                        item.provider,
                        item.title,
                        item.orderId,
                    ]
                        .filter(Boolean)
                        .join(" ")
                        .toLowerCase();

                    return text.includes(
                        search
                    );
                }
            );
        }, [
            complaints,
            keyword,
            selectedStatus,
        ]);

    useEffect(() => {
        if (!selectedComplaint) {
            return;
        }

        const visible =
            filteredComplaints.some(
                (item) =>
                    Number(
                        item.complaintId
                    ) ===
                    Number(
                        selectedComplaint.complaintId
                    )
            );

        if (!visible) {
            if (
                window.innerWidth >=
                1024 &&
                filteredComplaints.length >
                0
            ) {
                void loadDetail(
                    filteredComplaints[0]
                        .complaintId
                );
            } else {
                setSelectedComplaint(
                    null
                );
            }
        }

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [filteredComplaints]);

    const pendingCount =
        complaints.filter(
            (item) =>
                item.status ===
                "Chờ xử lý"
        ).length;

    const reviewingCount =
        complaints.filter(
            (item) =>
                item.status ===
                "Đang xử lý"
        ).length;

    const resolvedCount =
        complaints.filter(
            (item) =>
                item.status ===
                "Đã giải quyết"
        ).length;

    const rejectedCount =
        complaints.filter(
            (item) =>
                item.status ===
                "Đã từ chối"
        ).length;

    const handleOpenDecision = (
        selectedDecision
    ) => {
        setDecision(
            selectedDecision
        );

        setDecisionOpen(
            true
        );
    };

    const handleConfirmDecision =
        async (payload) => {
            if (
                !selectedComplaint?.complaintId
            ) {
                return;
            }

            try {
                setDecisionLoading(
                    true
                );

                const token =
                    localStorage.getItem(
                        "token"
                    );

                await decideAdminComplaint(
                    token,
                    selectedComplaint.complaintId,
                    payload
                );

                const targetStatus =
                    payload.decision ===
                        "REJECTED_COMPLAINT"
                        ? "Đã từ chối"
                        : "Đã giải quyết";

                setDecisionOpen(
                    false
                );

                setSelectedStatus(
                    targetStatus
                );

                setSelectedComplaint(
                    null
                );

                await loadComplaints();

                window.alert(
                    "Xử lý khiếu nại thành công."
                );
            } catch (decisionError) {
                console.error(
                    "DECIDE ADMIN COMPLAINT ERROR:",
                    decisionError
                );

                window.alert(
                    decisionError
                        ?.response
                        ?.data
                        ?.message ||
                    "Xử lý khiếu nại thất bại."
                );
            } finally {
                setDecisionLoading(
                    false
                );
            }
        };

    return (
        <div className="h-[calc(100dvh-var(--admin-topbar-height,64px))] w-full overflow-hidden px-3 text-slate-900 md:px-4 xl:px-5">
            <div className="mx-auto flex h-full min-h-0 max-w-[1600px] flex-col gap-2 py-2">
                <ComplaintManagementHeader
                    total={
                        complaints.length
                    }
                    pending={
                        pendingCount
                    }
                    reviewing={
                        reviewingCount
                    }
                    resolved={
                        resolvedCount
                    }
                    rejected={
                        rejectedCount
                    }
                    loading={
                        loading
                    }
                    onRefresh={() =>
                        loadComplaints(
                            selectedComplaint?.complaintId
                        )
                    }
                />

                <ComplaintWorkspace
                    allComplaints={
                        complaints
                    }
                    complaints={
                        filteredComplaints
                    }
                    keyword={
                        keyword
                    }
                    selectedStatus={
                        selectedStatus
                    }
                    selectedComplaint={
                        selectedComplaint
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
                        loadDetail
                    }
                    onBack={() =>
                        setSelectedComplaint(
                            null
                        )
                    }
                    onRetry={() =>
                        loadComplaints()
                    }
                    onDecision={
                        handleOpenDecision
                    }
                />

                <ComplaintDecisionModal
                    open={
                        decisionOpen
                    }
                    decision={
                        decision
                    }
                    loading={
                        decisionLoading
                    }
                    onClose={() =>
                        setDecisionOpen(
                            false
                        )
                    }
                    onConfirm={
                        handleConfirmDecision
                    }
                />
            </div>
        </div>
    );
}
