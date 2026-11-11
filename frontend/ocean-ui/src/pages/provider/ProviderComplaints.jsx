
import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    Eye,
    FileText,
    ImageIcon,
    ImageOff,
    MessageSquare,
    RefreshCcw,
    Search,
    Send,
    X,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    createComplaintResponse,
    getProviderComplaints,
    uploadResponseEvidences,
} from "../../api/ComplaintApi";

import { API_BASE_URL } from "../../api/apiClient";

// =====================================================
// CONFIGURATION
// =====================================================

const PAGE_SIZE = 10;

const STATUS_MAP = {
    OPEN: {
        label: "Mới gửi",
        bg: "bg-blue-50",
        text: "text-blue-600",
        dot: "bg-blue-500",
    },
    PENDING: {
        label: "Đang chờ",
        bg: "bg-amber-50",
        text: "text-amber-600",
        dot: "bg-amber-500",
    },
    UNDER_REVIEW: {
        label: "Đang xem xét",
        bg: "bg-amber-50",
        text: "text-amber-600",
        dot: "bg-amber-500",
    },
    RESOLVED: {
        label: "Đã xử lý",
        bg: "bg-emerald-50",
        text: "text-emerald-600",
        dot: "bg-emerald-500",
    },
    REJECTED: {
        label: "Từ chối",
        bg: "bg-slate-100",
        text: "text-slate-600",
        dot: "bg-slate-400",
    },
    CANCELLED: {
        label: "Đã hủy",
        bg: "bg-slate-100",
        text: "text-slate-600",
        dot: "bg-slate-400",
    },
};

const PRIORITY_MAP = {
    LOW: {
        label: "Thấp",
        bg: "bg-slate-100",
        text: "text-slate-600",
        dot: "bg-slate-400",
    },
    MEDIUM: {
        label: "Trung bình",
        bg: "bg-amber-50",
        text: "text-amber-600",
        dot: "bg-amber-500",
    },
    HIGH: {
        label: "Cao",
        bg: "bg-orange-50",
        text: "text-orange-600",
        dot: "bg-orange-500",
    },
    URGENT: {
        label: "Khẩn cấp",
        bg: "bg-red-50",
        text: "text-red-600",
        dot: "bg-red-500",
    },
};

const TYPE_MAP = {
    FRAUD: "Gian lận",
    BAD_SERVICE: "Dịch vụ kém",
    NO_SHOW: "Không đến",
    OVERCHARGE: "Tính phí quá mức",
    HARASSMENT: "Quấy rối",
    SCAM: "Lừa đảo",
    OTHER: "Khác",
};

const TABS = [
    { key: "ALL", label: "Tất cả" },
    { key: "OPEN", label: "Mới gửi" },
    { key: "PENDING", label: "Đang chờ" },
    { key: "UNDER_REVIEW", label: "Đang xem xét" },
    { key: "RESOLVED", label: "Đã xử lý" },
    { key: "CANCELLED_GROUP", label: "Hủy / Từ chối" },
];

// =====================================================
// HELPERS
// =====================================================

function formatDateTime(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function normalizeComplaints(response) {
    const data = response?.data ?? response;

    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;

    return [];
}

function getErrorMessage(error, fallback) {
    const data = error?.response?.data;

    if (typeof data === "string") return data;

    return data?.message || fallback;
}

function matchesTab(complaint, tab) {
    if (tab === "ALL") return true;

    if (tab === "CANCELLED_GROUP") {
        return ["CANCELLED", "REJECTED"].includes(
            complaint.status
        );
    }

    return complaint.status === tab;
}

function resolveImageUrl(path) {
    if (!path || typeof path !== "string") return "";

    if (
        path.startsWith("http://") ||
        path.startsWith("https://")
    ) {
        return path;
    }

    return (
        API_BASE_URL +
        (path.startsWith("/") ? "" : "/") +
        path
    );
}

function getEvidenceUrl(evidence) {
    return resolveImageUrl(
        evidence?.fileUrl ||
        evidence?.evidenceUrl ||
        evidence?.url ||
        evidence?.imageUrl
    );
}

// =====================================================
// SMALL UI COMPONENTS
// =====================================================

function Badge({ value, map }) {
    const config = map[value] || {
        label: value || "Không rõ",
        bg: "bg-slate-100",
        text: "text-slate-600",
        dot: "bg-slate-400",
    };

    return (
        <span
            className={`
                inline-flex
                items-center
                gap-1.5
                rounded-full
                px-2.5
                py-1
                text-[10px]
                font-semibold
                whitespace-nowrap
                ${config.bg}
                ${config.text}
            `}
        >
            <span
                className={`
                    h-1.5 w-1.5 rounded-full
                    ${config.dot}
                `}
            />
            {config.label}
        </span>
    );
}

function StatusBadge({ status }) {
    return (
        <Badge
            value={status}
            map={STATUS_MAP}
        />
    );
}

function PriorityBadge({ priority }) {
    return (
        <Badge
            value={priority}
            map={PRIORITY_MAP}
        />
    );
}

// =====================================================
// EVIDENCE THUMBNAIL
// =====================================================

function EvidenceThumbnail({
    evidence,
    index,
    onPreview,
}) {
    const src = getEvidenceUrl(evidence);

    const [broken, setBroken] = useState(false);

    useEffect(() => {
        setBroken(false);
    }, [src]);

    return (
        <button
            type="button"
            disabled={!src || broken}
            onClick={() => onPreview(src)}
            title={`Xem minh chứng ${index + 1}`}
            className="
                group relative
                h-[74px] w-[92px]
                overflow-hidden
                rounded-lg border border-[#D9E6F2]
                bg-[#F8FAFC]
                transition hover:border-[#587C8D]
                disabled:cursor-default
            "
        >
            {!src || broken ? (
                <div className="flex h-full flex-col items-center justify-center gap-1">
                    <ImageOff
                        size={17}
                        color="#94A3B8"
                    />
                    <span className="px-1 text-center text-[9px] text-[#8196A0]">
                        Ảnh không tải được
                    </span>
                </div>
            ) : (
                <>
                    <img
                        src={src}
                        alt={`Minh chứng ${index + 1}`}
                        onError={() => setBroken(true)}
                        className="h-full w-full object-cover"
                    />

                    <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100">
                        <Eye size={17} color="white" />
                    </div>
                </>
            )}
        </button>
    );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function ProviderComplaints() {
    const [complaints, setComplaints] = useState([]);
    const [selectedId, setSelectedId] = useState(null);

    const [activeTab, setActiveTab] = useState("ALL");
    const [searchText, setSearchText] = useState("");
    const [page, setPage] = useState(1);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [responseText, setResponseText] = useState("");
    const [responseFiles, setResponseFiles] = useState([]);
    const [showResponseForm, setShowResponseForm] =
        useState(false);

    const [submittingResponse, setSubmittingResponse] =
        useState(false);

    const [previewImage, setPreviewImage] = useState(null);

    // =================================================
    // LOAD COMPLAINTS
    // =================================================

    const loadComplaints = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const token = localStorage.getItem("token");

            const response =
                await getProviderComplaints(token);

            const data = normalizeComplaints(response);

            setComplaints(data);

            // Giữ trang chi tiết sau khi tải lại.
            setSelectedId((oldId) => {
                if (oldId === null) return null;

                const exists = data.some(
                    (item) =>
                        String(item.complaintId) ===
                        String(oldId)
                );

                return exists ? oldId : null;
            });

        } catch (err) {
            console.error(
                "LOAD PROVIDER COMPLAINTS ERROR:",
                err
            );

            setError(
                getErrorMessage(
                    err,
                    "Không thể tải danh sách khiếu nại."
                )
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadComplaints();
    }, [loadComplaints]);

    // =================================================
    // FILTER
    // =================================================

    const filteredComplaints = useMemo(() => {
        const keyword = searchText.trim().toLowerCase();

        return complaints
            .filter((item) =>
                matchesTab(item, activeTab)
            )
            .filter((item) => {
                if (!keyword) return true;

                const searchable = [
                    item.complaintId,
                    item.bookingId,
                    item.title,
                    item.description,
                    TYPE_MAP[item.complaintType],
                ]
                    .filter(
                        (value) =>
                            value !== null &&
                            value !== undefined
                    )
                    .map(String)
                    .join(" ")
                    .toLowerCase();

                return searchable.includes(keyword);
            })
            .sort((a, b) => {
                const aTime =
                    new Date(a.createdAt || 0).getTime() || 0;

                const bTime =
                    new Date(b.createdAt || 0).getTime() || 0;

                return bTime - aTime;
            });
    }, [complaints, activeTab, searchText]);

    const selectedComplaint = useMemo(() => {
        if (selectedId === null) return null;

        return (
            complaints.find(
                (item) =>
                    String(item.complaintId) ===
                    String(selectedId)
            ) || null
        );
    }, [complaints, selectedId]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredComplaints.length / PAGE_SIZE)
    );

    const currentPage = Math.min(page, totalPages);

    const visibleComplaints =
        filteredComplaints.slice(
            (currentPage - 1) * PAGE_SIZE,
            currentPage * PAGE_SIZE
        );

    const getCount = (tab) =>
        complaints.filter((item) =>
            matchesTab(item, tab)
        ).length;

    // =================================================
    // NAVIGATION
    // =================================================

    const openComplaint = (complaint) => {
        setSelectedId(complaint.complaintId);
        setResponseText("");
        setResponseFiles([]);
        setShowResponseForm(false);
        setPreviewImage(null);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const backToList = () => {
        if (submittingResponse) return;

        setSelectedId(null);
        setResponseText("");
        setResponseFiles([]);
        setShowResponseForm(false);
        setPreviewImage(null);
    };

    // =================================================
    // SEND RESPONSE
    // =================================================

    const handleSubmitResponse = async () => {
        if (!selectedComplaint || submittingResponse) {
            return;
        }

        if (!responseText.trim()) {
            alert("Vui lòng nhập nội dung phản hồi.");
            return;
        }

        try {
            setSubmittingResponse(true);

            const token = localStorage.getItem("token");
            const complaintId = selectedComplaint.complaintId;

            const responseRes =
                await createComplaintResponse(
                    token,
                    complaintId,
                    { message: responseText.trim() }
                );

            const responseId =
                responseRes.data?.responseId ||
                responseRes.data?.id ||
                responseRes.data?.complaintResponseId;

            let uploadFailed = false;

            if (responseFiles.length > 0) {
                if (!responseId) {
                    uploadFailed = true;
                } else {
                    try {
                        await uploadResponseEvidences(
                            token,
                            complaintId,
                            responseId,
                            responseFiles
                        );
                    } catch (err) {
                        console.error(
                            "UPLOAD EVIDENCE ERROR:",
                            err
                        );
                        uploadFailed = true;
                    }
                }
            }

            setResponseText("");
            setResponseFiles([]);
            setShowResponseForm(false);

            await loadComplaints();

            alert(
                uploadFailed
                    ? "Đã ghi nhận phản hồi, nhưng ảnh minh chứng chưa tải lên thành công."
                    : "Đã gửi phản hồi thành công."
            );

        } catch (err) {
            console.error(
                "CREATE COMPLAINT RESPONSE ERROR:",
                err
            );

            alert(
                getErrorMessage(
                    err,
                    "Không thể gửi phản hồi."
                )
            );
        } finally {
            setSubmittingResponse(false);
        }
    };

    // =================================================
    // RENDER
    // =================================================

    return (
        <div className="mx-auto w-full max-w-[1440px] px-4 pb-6 pt-3 xl:px-5">

            {error && (
                <div className="mb-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-[11px] text-red-600">
                    {error}
                </div>
            )}

            {selectedId === null ? (
                <>
                    {/* LIST HEADER */}

                    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-[16px] font-bold text-[#2F416D]">
                                Quản lý khiếu nại
                            </h1>
                            <p className="mt-0.5 text-[10px] text-[#8196A0]">
                                Danh sách khiếu nại từ khách hàng
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search
                                    size={14}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]"
                                />

                                <input
                                    value={searchText}
                                    onChange={(e) => {
                                        setSearchText(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Tìm mã, tiêu đề, đơn hàng..."
                                    className="h-8 w-[265px] rounded-lg border border-[#D9E6F2] bg-white pl-9 pr-3 text-[10.5px] text-[#2F416D] outline-none focus:border-[#587C8D]"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={loadComplaints}
                                disabled={loading}
                                title="Làm mới"
                                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white text-[#587C8D] hover:bg-[#F5EFEB] disabled:opacity-50"
                            >
                                <RefreshCcw
                                    size={14}
                                    className={
                                        loading ? "animate-spin" : ""
                                    }
                                />
                            </button>
                        </div>
                    </div>

                    {/* FILTER TABS */}

                    <div className="mb-3 flex flex-wrap gap-1.5">
                        {TABS.map(({ key, label }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => {
                                    setActiveTab(key);
                                    setPage(1);
                                }}
                                className={`
                                    rounded-md border px-2.5 py-1.5
                                    text-[10px] font-semibold transition
                                    ${
                                        activeTab === key
                                            ? "border-[#2F416D] bg-[#2F416D] text-white"
                                            : "border-[#E3EBF1] bg-white text-[#587C8D] hover:bg-[#F7FAFC]"
                                    }
                                `}
                            >
                                {label}
                                <span className="ml-1 opacity-70">
                                    ({getCount(key)})
                                </span>
                            </button>
                        ))}
                    </div>

                    {/* COMPACT TABLE */}

                    <div className="overflow-hidden rounded-xl border border-[#D9E6F2] bg-white shadow-sm">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[850px] text-left">
                                <thead>
                                    <tr className="border-b border-[#E5EDF3] bg-[#F7F9FB] text-[10px] font-bold text-[#587C8D]">
                                        <th className="px-3 py-3">
                                            Mã KN
                                        </th>
                                        <th className="px-3 py-3">
                                            Mã đơn
                                        </th>
                                        <th className="px-3 py-3">
                                            Tiêu đề
                                        </th>
                                        <th className="px-3 py-3">
                                            Mức độ
                                        </th>
                                        <th className="px-3 py-3">
                                            Ngày gửi
                                        </th>
                                        <th className="px-3 py-3">
                                            Trạng thái
                                        </th>
                                        <th className="px-3 py-3 text-center">
                                            Hành động
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loading && complaints.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-14 text-center text-[11px] text-[#8196A0]"
                                            >
                                                Đang tải danh sách khiếu nại...
                                            </td>
                                        </tr>
                                    ) : visibleComplaints.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-14 text-center text-[11px] text-[#8196A0]"
                                            >
                                                Không tìm thấy khiếu nại phù hợp.
                                            </td>
                                        </tr>
                                    ) : (
                                        visibleComplaints.map((item) => (
                                            <tr
                                                key={item.complaintId}
                                                className="border-b border-[#EDF2F5] last:border-b-0 hover:bg-[#F8FAFC]"
                                            >
                                                <td className="px-3 py-3 text-[10.5px] font-semibold text-[#587C8D]">
                                                    #{item.complaintId}
                                                </td>

                                                <td className="px-3 py-3 text-[10.5px] text-[#587C8D]">
                                                    #{item.bookingId}
                                                </td>

                                                <td className="max-w-[300px] px-3 py-3">
                                                    <p
                                                        title={item.title}
                                                        className="truncate text-[11px] font-semibold text-[#2F416D]"
                                                    >
                                                        {item.title ||
                                                            "Không có tiêu đề"}
                                                    </p>
                                                    <p className="mt-0.5 text-[9.5px] text-[#8196A0]">
                                                        {TYPE_MAP[
                                                            item.complaintType
                                                        ] ||
                                                            item.complaintType ||
                                                            "Khác"}
                                                    </p>
                                                </td>

                                                <td className="px-3 py-3">
                                                    <PriorityBadge
                                                        priority={item.priority}
                                                    />
                                                </td>

                                                <td className="whitespace-nowrap px-3 py-3 text-[10px] text-[#587C8D]">
                                                    {formatDateTime(
                                                        item.createdAt
                                                    )}
                                                </td>

                                                <td className="px-3 py-3">
                                                    <StatusBadge
                                                        status={item.status}
                                                    />
                                                </td>

                                                <td className="px-3 py-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openComplaint(item)
                                                        }
                                                        className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white px-2.5 text-[10px] font-semibold text-[#2F416D] hover:bg-[#EEF3F8]"
                                                    >
                                                        <Eye size={13} />
                                                        Xem chi tiết
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* PAGINATION */}

                    <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="text-[10px] text-[#8196A0]">
                            Hiển thị{" "}
                            {filteredComplaints.length === 0
                                ? 0
                                : (currentPage - 1) * PAGE_SIZE + 1}
                            {" - "}
                            {Math.min(
                                currentPage * PAGE_SIZE,
                                filteredComplaints.length
                            )}
                            {" / "}
                            {filteredComplaints.length} khiếu nại
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    setPage(currentPage - 1)
                                }
                                className="h-7 rounded-md border border-[#D9E6F2] bg-white px-3 text-[10px] text-[#587C8D] disabled:opacity-40"
                            >
                                Trước
                            </button>

                            <span className="text-[10px] font-semibold text-[#2F416D]">
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={currentPage >= totalPages}
                                onClick={() =>
                                    setPage(currentPage + 1)
                                }
                                className="h-7 rounded-md border border-[#D9E6F2] bg-white px-3 text-[10px] text-[#587C8D] disabled:opacity-40"
                            >
                                Sau
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <>
                    {/* BACK BUTTON */}

                    <div className="mb-3 flex items-center justify-between">
                        <button
                            type="button"
                            onClick={backToList}
                            disabled={submittingResponse}
                            className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10.5px] font-semibold text-[#2F416D] hover:bg-[#F5EFEB] disabled:opacity-50"
                        >
                            <ArrowLeft size={14} />
                            Quay lại danh sách
                        </button>

                        <span className="text-[10px] text-[#8196A0]">
                            Khiếu nại #{selectedId}
                        </span>
                    </div>

                    {selectedComplaint ? (
                        <ComplaintWorkspace
                            complaint={selectedComplaint}
                            responseText={responseText}
                            setResponseText={setResponseText}
                            responseFiles={responseFiles}
                            setResponseFiles={setResponseFiles}
                            showResponseForm={showResponseForm}
                            setShowResponseForm={setShowResponseForm}
                            submittingResponse={submittingResponse}
                            onSubmitResponse={handleSubmitResponse}
                            onPreviewImage={setPreviewImage}
                        />
                    ) : (
                        <div className="rounded-xl border border-[#D9E6F2] bg-white p-8 text-center text-[11px] text-[#587C8D]">
                            Không tìm thấy khiếu nại.
                        </div>
                    )}
                </>
            )}

            {/* IMAGE LIGHTBOX */}

            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
                    onClick={() =>
                        setPreviewImage(null)
                    }
                >
                    <div
                        className="relative w-full max-w-4xl rounded-xl bg-white p-3"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >
                        <button
                            type="button"
                            aria-label="Đóng ảnh"
                            onClick={() =>
                                setPreviewImage(null)
                            }
                            className="absolute right-4 top-4 z-10 rounded-full bg-white p-2 shadow-md"
                        >
                            <X size={17} />
                        </button>

                        <img
                            src={previewImage}
                            alt="Ảnh minh chứng"
                            className="max-h-[80vh] w-full object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

// =====================================================
// COMPLAINT WORKSPACE
// =====================================================

function ComplaintWorkspace({
    complaint,
    responseText,
    setResponseText,
    responseFiles,
    setResponseFiles,
    showResponseForm,
    setShowResponseForm,
    submittingResponse,
    onSubmitResponse,
    onPreviewImage,
}) {
    const evidences = complaint.evidences || [];
    const responses = complaint.responses || [];

    const role = localStorage.getItem("role");

    const isOrganization =
        role === "SERVICE_PROVIDER_ORGANIZATION";

    const providerResponses = responses.filter(
        (response) =>
            response.responderRole ===
                "SERVICE_PROVIDER_INDIVIDUAL" ||
            response.responderRole ===
                "SERVICE_PROVIDER_ORGANIZATION"
    );

    const staffResponses = responses.filter(
        (response) =>
            response.responderRole === "STAFF"
    );

    const hasMyResponse = responses.some(
        (response) =>
            response.responderRole === role
    );

    // Giữ điều kiện phản hồi của file cũ.
    const canRespond =
        complaint.status !== "CANCELLED" &&
        complaint.status !== "RESOLVED" &&
        !hasMyResponse;

    return (
        <div className="overflow-hidden rounded-xl border border-[#D9E6F2] bg-white shadow-sm">

            {/* =====================================
                SINGLE HEADER
            ===================================== */}

            <div className="border-b border-[#E5EDF3] bg-[#FAFCFD] px-4 py-3.5">

                <div className="flex flex-wrap items-start justify-between gap-3">

                    <div className="min-w-0 flex-1">
                        <p className="mb-1 text-[10px] font-semibold text-[#8196A0]">
                            HỒ SƠ KHIẾU NẠI #{complaint.complaintId}
                        </p>

                        <h2 className="break-words text-[15px] font-bold text-[#2F416D]">
                            {complaint.title ||
                                "Khiếu nại không có tiêu đề"}
                        </h2>

                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#587C8D]">
                            <span>
                                Đơn hàng{" "}
                                <strong className="text-[#2F416D]">
                                    #{complaint.bookingId}
                                </strong>
                            </span>

                            <span className="hidden text-[#CBD5E1] sm:inline">
                                |
                            </span>

                            <span className="inline-flex items-center gap-1">
                                <CalendarDays size={12} />
                                {formatDateTime(
                                    complaint.createdAt
                                )}
                            </span>

                            <span className="hidden text-[#CBD5E1] sm:inline">
                                |
                            </span>

                            <span>
                                {TYPE_MAP[
                                    complaint.complaintType
                                ] ||
                                    complaint.complaintType ||
                                    "Khác"}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <PriorityBadge
                            priority={complaint.priority}
                        />

                        <StatusBadge
                            status={complaint.status}
                        />
                    </div>
                </div>
            </div>

            {/* =====================================
                TWO-COLUMN WORKSPACE
            ===================================== */}

            <div className="grid grid-cols-1 lg:grid-cols-2">

                {/* ================================
                    LEFT - CUSTOMER INFORMATION
                ================================ */}

                <div className="min-w-0">

                    {/* CUSTOMER DESCRIPTION */}

                    <section className="px-4 py-4">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                <MessageSquare
                                    size={14}
                                    color="#2F416D"
                                />
                            </div>

                            <h3 className="text-[12px] font-bold text-[#2F416D]">
                                Nội dung khiếu nại
                            </h3>
                        </div>

                        <p className="whitespace-pre-line break-words text-[11.5px] leading-[21px] text-[#2F416D]">
                            {complaint.description?.trim() ||
                                "Khách hàng chưa cung cấp nội dung mô tả."}
                        </p>
                    </section>

                    {/* CUSTOMER EVIDENCES */}

                    <section className="border-t border-[#E8EEF3] px-4 py-4">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                <ImageIcon
                                    size={14}
                                    color="#5275A5"
                                />
                            </div>

                            <h3 className="text-[12px] font-bold text-[#2F416D]">
                                Minh chứng của khách hàng
                            </h3>

                            <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-semibold text-[#587C8D]">
                                {evidences.length}
                            </span>
                        </div>

                        {evidences.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {evidences.map(
                                    (evidence, index) => (
                                        <EvidenceThumbnail
                                            key={
                                                evidence.evidenceId ||
                                                index
                                            }
                                            evidence={evidence}
                                            index={index}
                                            onPreview={
                                                onPreviewImage
                                            }
                                        />
                                    )
                                )}
                            </div>
                        ) : (
                            <p className="text-[10.5px] italic text-[#94A3B8]">
                                Chưa có hình ảnh minh chứng.
                            </p>
                        )}
                    </section>

                    {/* ADMIN CONCLUSION */}

                    {complaint.adminNote && (
                        <section className="border-t border-[#E8EEF3] px-4 py-4">
                            <div className="mb-2 flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#F1EDFB]">
                                    <AlertCircle
                                        size={14}
                                        color="#8063AD"
                                    />
                                </div>

                                <h3 className="text-[12px] font-bold text-[#2F416D]">
                                    Kết luận từ quản trị viên
                                </h3>
                            </div>

                            <p className="whitespace-pre-line break-words text-[11px] leading-5 text-[#2F416D]">
                                {complaint.adminNote}
                            </p>
                        </section>
                    )}
                </div>

                {/* ================================
                    RIGHT - RESPONSES
                ================================ */}

                <aside className="min-w-0 border-t border-[#E5EDF3] bg-[#FBFCFE] lg:border-l lg:border-t-0">

                    <div className="border-b border-[#E8EEF3] px-4 py-3">
                        <h3 className="text-[12px] font-bold text-[#2F416D]">
                            Trao đổi và xử lý
                        </h3>

                        <p className="mt-0.5 text-[10px] text-[#8196A0]">
                            Phản hồi liên quan đến khiếu nại
                        </p>
                    </div>

                    {/* PROVIDER RESPONSES */}

                    <div className="px-4 py-3.5">
                        <div className="mb-2 flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full bg-[#2F416D]" />

                            <h4 className="text-[11px] font-bold text-[#2F416D]">
                                Nhà cung cấp
                            </h4>
                        </div>

                        {providerResponses.length > 0 ? (
                            <ResponseList
                                responses={
                                    providerResponses
                                }
                                onPreviewImage={
                                    onPreviewImage
                                }
                            />
                        ) : (
                            <p className="text-[10.5px] italic text-[#8196A0]">
                                Chưa có phản hồi từ nhà cung cấp.
                            </p>
                        )}

                        {canRespond && !showResponseForm && (
                            <button
                                type="button"
                                onClick={() =>
                                    setShowResponseForm(true)
                                }
                                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[10.5px] font-semibold text-white transition hover:bg-[#587C8D]"
                            >
                                <MessageSquare size={13} />
                                Viết phản hồi giải trình
                            </button>
                        )}

                        {canRespond && showResponseForm && (
                            <ResponseForm
                                responseText={
                                    responseText
                                }
                                setResponseText={
                                    setResponseText
                                }
                                responseFiles={
                                    responseFiles
                                }
                                setResponseFiles={
                                    setResponseFiles
                                }
                                submittingResponse={
                                    submittingResponse
                                }
                                onSubmitResponse={
                                    onSubmitResponse
                                }
                                onCancel={() => {
                                    setShowResponseForm(false);
                                    setResponseText("");
                                    setResponseFiles([]);
                                }}
                            />
                        )}
                    </div>

                    {/* STAFF RESPONSES */}

                    {isOrganization && (
                        <div className="border-t border-[#E8EEF3] px-4 py-3.5">
                            <div className="mb-2 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-[#269D86]" />

                                <h4 className="text-[11px] font-bold text-[#2F416D]">
                                    Nhân viên
                                </h4>
                            </div>

                            {staffResponses.length > 0 ? (
                                <ResponseList
                                    responses={
                                        staffResponses
                                    }
                                    onPreviewImage={
                                        onPreviewImage
                                    }
                                />
                            ) : (
                                <p className="text-[10.5px] italic text-[#8196A0]">
                                    Chưa có phản hồi từ nhân viên.
                                </p>
                            )}
                        </div>
                    )}
                </aside>
            </div>

            {/* WORKSPACE FOOTER */}

            <div className="border-t border-[#E5EDF3] bg-white px-4 py-2.5">
                <p className="text-center text-[10px] leading-5 text-[#8196A0]">
                    Các phản hồi được lưu lại để phục vụ quá trình xử lý và đối soát khiếu nại.
                </p>
            </div>
        </div>
    );
}

// =====================================================
// RESPONSE LIST
// =====================================================

function ResponseList({
    responses,
    onPreviewImage,
}) {
    return (
        <div className="space-y-2">
            {responses.map((response, index) => (
                <div
                    key={response.responseId || index}
                    className="rounded-lg border border-[#E6EDF3] bg-white px-3 py-2.5"
                >
                    <p className="whitespace-pre-line break-words text-[11px] leading-[19px] text-[#2F416D]">
                        {response.message ||
                            response.content ||
                            response.responseContent ||
                            "Không có nội dung phản hồi."}
                    </p>

                    {response.evidences?.length > 0 && (
                        <div className="mt-2.5 border-t border-[#EDF2F5] pt-2">
                            <p className="mb-2 text-[10px] font-semibold text-[#587C8D]">
                                Minh chứng đính kèm
                            </p>

                            <div className="flex flex-wrap gap-2">
                                {response.evidences.map(
                                    (evidence, imageIndex) => (
                                        <EvidenceThumbnail
                                            key={
                                                evidence.evidenceId ||
                                                imageIndex
                                            }
                                            evidence={evidence}
                                            index={imageIndex}
                                            onPreview={
                                                onPreviewImage
                                            }
                                        />
                                    )
                                )}
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

// =====================================================
// RESPONSE FORM
// =====================================================

function ResponseForm({
    responseText,
    setResponseText,
    responseFiles,
    setResponseFiles,
    submittingResponse,
    onSubmitResponse,
    onCancel,
}) {
    const handleSelectFiles = (event) => {
        const files = Array.from(
            event.target.files || []
        );

        setResponseFiles((previous) => [
            ...previous,
            ...files,
        ]);

        event.target.value = "";
    };

    return (
        <div className="mt-3 space-y-2.5 rounded-lg border border-[#D9E6F2] bg-white p-3">

            <textarea
                value={responseText}
                onChange={(event) =>
                    setResponseText(
                        event.target.value
                    )
                }
                rows={4}
                placeholder="Nhập nội dung phản hồi giải trình..."
                className="w-full resize-y rounded-lg border border-[#D9E6F2] bg-white p-2.5 text-[11px] leading-5 text-[#2F416D] outline-none placeholder:text-[#94A3B8] focus:border-[#587C8D]"
            />

            <label
                className={`
                    flex h-8 items-center justify-center gap-2
                    rounded-lg border border-[#D9E6F2]
                    bg-[#F8FAFC] text-[10.5px] font-semibold
                    text-[#2F416D]
                    ${
                        submittingResponse
                            ? "cursor-not-allowed opacity-50"
                            : "cursor-pointer hover:bg-[#EEF3F8]"
                    }
                `}
            >
                <ImageIcon size={14} />

                Đính kèm hình ảnh

                <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleSelectFiles}
                    disabled={submittingResponse}
                    className="hidden"
                />
            </label>

            {responseFiles.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {responseFiles.map((file, index) => (
                        <SelectedFile
                            key={`${file.name}-${file.lastModified}-${index}`}
                            file={file}
                            onRemove={() =>
                                setResponseFiles(
                                    (previous) =>
                                        previous.filter(
                                            (_, i) => i !== index
                                        )
                                )
                            }
                        />
                    ))}
                </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-[#E8EEF3] pt-2.5">
                <button
                    type="button"
                    onClick={onSubmitResponse}
                    disabled={submittingResponse}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[10.5px] font-semibold text-white hover:bg-[#587C8D] disabled:opacity-50"
                >
                    <Send size={12} />
                    {submittingResponse
                        ? "Đang gửi..."
                        : "Gửi phản hồi"}
                </button>

                <button
                    type="button"
                    onClick={onCancel}
                    disabled={submittingResponse}
                    className="h-8 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10.5px] font-semibold text-[#587C8D] hover:bg-[#F5EFEB] disabled:opacity-50"
                >
                    Hủy bỏ
                </button>
            </div>
        </div>
    );
}

// =====================================================
// LOCAL FILE PREVIEW
// =====================================================

function SelectedFile({
    file,
    onRemove,
}) {
    const [previewUrl, setPreviewUrl] =
        useState("");

    useEffect(() => {
        const url = URL.createObjectURL(file);

        setPreviewUrl(url);

        return () => {
            URL.revokeObjectURL(url);
        };
    }, [file]);

    return (
        <div className="relative w-[92px] overflow-hidden rounded-lg border border-[#D9E6F2] bg-white">
            {previewUrl && (
                <img
                    src={previewUrl}
                    alt={file.name}
                    className="h-[70px] w-full object-cover"
                />
            )}

            <button
                type="button"
                aria-label={`Xóa ${file.name}`}
                onClick={onRemove}
                className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white"
            >
                <X size={11} />
            </button>

            <p
                className="truncate px-1.5 py-1 text-[9px] text-[#587C8D]"
                title={file.name}
            >
                {file.name}
            </p>
        </div>
    );
}
