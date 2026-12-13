import { parseApiDateTime, DISPLAY_TIME_ZONE } from "../../../../utils/dateTime";
import { useEffect, useRef, useState } from "react";

import {
    decideAdminComplaint,
    getAdminComplaintDetail,
    getAdminComplaintsPage,
    resolveComplaintAssetUrl,
} from "../../../../api/ComplaintApi";

import {
    getProviderSummariesByUserIds,
    getProviderUserIdsByShop,
} from "../../../../api/ProviderApi";

import { getAdminUsersPage } from "../../../../api/UserApi";

import ComplaintDecisionModal from "../../../../components/admin/support/complaints/ComplaintDecisionModal";
import ComplaintManagementHeader from "../../../../components/admin/support/complaints/ComplaintManagementHeader";
import ComplaintWorkspace from "../../../../components/admin/support/complaints/ComplaintWorkspace";

const STATUS_ALL = "ALL";

const PAGE_SIZE = 10;

// Nhãn trên giao diện -> trạng thái trong database
const STATUS_API = {
    "Chờ xử lý": ["PENDING", "WAITING_PROVIDER_RESPONSE"],
    "Đang xử lý": ["UNDER_REVIEW"],
    "Đã giải quyết": ["RESOLVED"],
    "Đã từ chối": ["REJECTED"],
};

const STATUS_MAP = {
    PENDING: "Chờ xử lý",
    WAITING_PROVIDER_RESPONSE: "Chờ xử lý",
    CANCELLED: "Đã hủy",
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

const unwrapResponse = (response) => {
    return response?.data?.data ?? response?.data ?? response;
};

const formatDateTime = (value) => {
    if (!value) return "—";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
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

// Tìm id khách hàng / nhà cung cấp theo tên (dữ liệu nằm ở service khác)
const findIdsByName = async (keyword) => {
    const lower = keyword.toLowerCase();

    // Tìm theo mã khiếu nại / booking thì không cần tra tên
    if (!keyword || /^(kn\d+|booking.*|#?\d+)$/i.test(keyword)) {
        return { customerIds: [], providerIds: [] };
    }

    const findCustomers = async () => {
        const data = await getAdminUsersPage({
            roles: ["CUSTOMER"],
            keyword,
            size: 50,
        });

        return (data?.content ?? [])
            .filter((user) => user.fullName?.toLowerCase().includes(lower))
            .map((user) => user.authId);
    };

    const findProviders = async () => {
        const userIds = await getProviderUserIdsByShop(keyword);

        if (!userIds?.length) return [];

        const profiles = await getProviderSummariesByUserIds(
            userIds.slice(0, 100)
        );

        return profiles
            .filter((profile) => profile.shopName?.toLowerCase().includes(lower))
            .map((profile) => profile.profileId);
    };

    const [customerIds, providerIds] = await Promise.all([
        findCustomers(),
        findProviders(),
    ]);

    return { customerIds, providerIds };
};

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

    const [page, setPage] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [counts, setCounts] = useState([]);
    const [reload, setReload] = useState(0);
    const requestSeq = useRef(0);
    const selectedIdRef = useRef(null);
    selectedIdRef.current = selectedComplaint?.complaintId ?? null;

    const loadComplaints = () => {
        setReload((value) => value + 1);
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

    // Phân trang ở server: mỗi lần chỉ tải 1 trang
    useEffect(() => {
        const seq = ++requestSeq.current;

        setLoading(true);
        setError("");

        // Chờ 300ms để không gọi API theo từng phím gõ
        const timer = setTimeout(async () => {
            try {
                const search = keyword.trim();
                const { customerIds, providerIds } =
                    await findIdsByName(search);

                const data = await getAdminComplaintsPage(
                    localStorage.getItem("token"),
                    {
                        statuses: STATUS_API[selectedStatus],
                        keyword: search,
                        customerIds,
                        providerIds,
                        page,
                        size: PAGE_SIZE,
                    }
                );

                if (seq !== requestSeq.current) return;

                const mapped = (data?.content ?? []).map(mapComplaintListItem);

                setComplaints(mapped);
                setTotalElements(data?.totalElements ?? 0);
                setCounts(data?.counts ?? []);
                setLoading(false);

                // Giữ khiếu nại đang chọn nếu còn trong trang, không thì chọn dòng đầu
                const current = mapped.find(
                    (item) =>
                        Number(item.complaintId) ===
                        Number(selectedIdRef.current)
                );
                const target =
                    current ??
                    (window.innerWidth >= 1024 ? mapped[0] : null);

                if (target) {
                    await loadDetail(target.complaintId, mapped);
                } else {
                    setSelectedComplaint(null);
                }
            } catch (loadError) {
                if (seq !== requestSeq.current) return;

                console.error("LOAD ADMIN COMPLAINTS ERROR:", loadError);
                setComplaints([]);
                setTotalElements(0);
                setError(
                    loadError?.response?.data?.message ||
                    loadError?.message ||
                    "Không thể tải danh sách khiếu nại."
                );
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [keyword, selectedStatus, page, reload]);

    // Số đếm tính trên toàn bộ khiếu nại
    const getCount = (status) =>
        counts
            .filter(
                (item) =>
                    status === STATUS_ALL ||
                    STATUS_MAP[item.status] === status
            )
            .reduce((sum, item) => sum + Number(item.total), 0);

    const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));

    const handleKeywordChange = (value) => {
        setKeyword(value);
        setPage(0);
    };

    const handleStatusChange = (value) => {
        setSelectedStatus(value);
        setPage(0);
    };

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

                setPage(0);

                setSelectedComplaint(
                    null
                );

                loadComplaints();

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
                    total={getCount(STATUS_ALL)}
                    pending={getCount("Chờ xử lý")}
                    reviewing={getCount("Đang xử lý")}
                    resolved={getCount("Đã giải quyết")}
                    rejected={getCount("Đã từ chối")}
                    loading={
                        loading
                    }
                    onRefresh={loadComplaints}
                />

                <ComplaintWorkspace
                    getCount={getCount}
                    complaints={complaints}
                    page={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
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
                    onKeywordChange={handleKeywordChange}
                    onStatusChange={handleStatusChange}
                    onSelect={
                        loadDetail
                    }
                    onBack={() =>
                        setSelectedComplaint(
                            null
                        )
                    }
                    onRetry={loadComplaints}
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