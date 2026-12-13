import { parseApiDateTime, DISPLAY_TIME_ZONE, parseApiTimestamp } from "../../utils/dateTime";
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
    ShieldAlert,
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
import { getBookingDetail } from "../../api/BookingApi";

// =====================================================
// CONFIGURATION
// =====================================================

const PAGE_SIZE = 10;

const STATUS_MAP = {
    OPEN: {
        label: "Mới gửi",
        bg: "bg-blue-50/80 border border-blue-200",
        text: "text-blue-700",
        dot: "bg-blue-500",
    },
    PENDING: {
        label: "Đang chờ",
        bg: "bg-amber-50/80 border border-amber-200",
        text: "text-amber-700",
        dot: "bg-amber-500",
    },
    UNDER_REVIEW: {
        label: "Đang xem xét",
        bg: "bg-amber-50/80 border border-amber-200",
        text: "text-amber-700",
        dot: "bg-amber-500",
    },
    RESOLVED: {
        label: "Đã xử lý",
        bg: "bg-emerald-50/80 border border-emerald-200",
        text: "text-emerald-700",
        dot: "bg-emerald-500",
    },
    REJECTED: {
        label: "Từ chối",
        bg: "bg-slate-100 border border-slate-200",
        text: "text-slate-700",
        dot: "bg-slate-400",
    },
    CANCELLED: {
        label: "Đã hủy",
        bg: "bg-slate-100 border border-slate-200",
        text: "text-slate-700",
        dot: "bg-slate-400",
    },
};

const PENALTY_MAP = {
    WARNING: "Cảnh cáo",
    TEMPORARY_SUSPENSION: "Tạm khóa tài khoản",
    PERMANENT_BAN: "Khóa vĩnh viễn",
    FINE: "Phạt tiền",
    LIMIT_SERVICE: "Hạn chế dịch vụ",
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

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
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
                text-[11px]
                font-semibold
                whitespace-nowrap
                shadow-2xs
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
                h-16 w-20
                overflow-hidden
                rounded-xl border border-slate-200
                bg-slate-50 shadow-2xs
                transition-all duration-200 hover:border-[#587C8D] hover:shadow-md
                disabled:cursor-default
            "
        >
            {!src || broken ? (
                <div className="flex h-full flex-col items-center justify-center gap-1">
                    <ImageOff
                        size={16}
                        className="text-slate-400"
                    />
                    <span className="px-1 text-center text-[9px] text-slate-400">
                        Lỗi tải
                    </span>
                </div>
            ) : (
                <>
                    <img
                        src={src}
                        alt={`Minh chứng ${index + 1}`}
                        onError={() => setBroken(true)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />

                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <Eye size={16} className="text-white" />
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
                    parseApiTimestamp(a.createdAt || 0) || 0;

                const bTime =
                    parseApiTimestamp(b.createdAt || 0) || 0;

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
        <div className="mx-auto w-full max-w-[1440px] px-4 pb-8 pt-4 xl:px-6">

            {error && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 shadow-xs">
                    <AlertCircle size={16} className="shrink-0 text-red-500" />
                    <span>{error}</span>
                </div>
            )}

            {selectedId === null ? (
                <div className="space-y-4">
                    {/* LIST HEADER */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-[#2F416D]">
                                Quản lý khiếu nại
                            </h1>
                            <p className="mt-0.5 text-xs text-slate-500">
                                Tiếp nhận và xử lý phản hồi, khiếu nại từ khách hàng
                            </p>
                        </div>

                        <div className="flex items-center gap-2.5">
                            <div className="relative">
                                <Search
                                    size={16}
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    value={searchText}
                                    onChange={(e) => {
                                        setSearchText(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Tìm theo mã, tiêu đề, đơn hàng..."
                                    className="h-10 w-full sm:w-[280px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs text-[#2F416D] shadow-2xs outline-none transition-all placeholder:text-slate-400 focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/10"
                                />
                            </div>

                            <button
                                type="button"
                                onClick={loadComplaints}
                                disabled={loading}
                                title="Làm mới danh sách"
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#587C8D] shadow-2xs transition hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50"
                            >
                                <RefreshCcw
                                    size={16}
                                    className={
                                        loading ? "animate-spin" : ""
                                    }
                                />
                            </button>
                        </div>
                    </div>

                    {/* FILTER TABS */}
                    <div className="flex flex-wrap gap-1.5 border-b border-slate-200/80 pb-3">
                        {TABS.map(({ key, label }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => {
                                    setActiveTab(key);
                                    setPage(1);
                                }}
                                className={`
                                    rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-150
                                    ${
                                        activeTab === key
                                            ? "bg-[#2F416D] text-white shadow-xs"
                                            : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-[#2F416D]"
                                    }
                                `}
                            >
                                {label}
                                <span className={`ml-1.5 rounded-full px-1.5 py-0.2 text-[10px] ${activeTab === key ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"}`}>
                                    {getCount(key)}
                                </span>
                            </button>
                        ))}
                    </div>

                    {/* TABLE CONTAINER */}
                    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                                        <th className="px-4 py-3.5">Mã KN</th>
                                        <th className="px-4 py-3.5">Mã đơn</th>
                                        <th className="px-4 py-3.5">Tiêu đề & Loại</th>
                                        <th className="px-4 py-3.5">Mức độ</th>
                                        <th className="px-4 py-3.5">Ngày gửi</th>
                                        <th className="px-4 py-3.5">Trạng thái</th>
                                        <th className="px-4 py-3.5 text-center">Thao tác</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {loading && complaints.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-16 text-center text-xs text-slate-400"
                                            >
                                                <div className="flex flex-col items-center justify-center gap-2">
                                                    <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#587C8D] border-t-transparent" />
                                                    <span>Đang tải danh sách khiếu nại...</span>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : visibleComplaints.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="py-16 text-center text-xs text-slate-400"
                                            >
                                                Không tìm thấy khiếu nại phù hợp.
                                            </td>
                                        </tr>
                                    ) : (
                                        visibleComplaints.map((item) => (
                                            <tr
                                                key={item.complaintId}
                                                className="transition-colors hover:bg-slate-50/80 group"
                                            >
                                                <td className="px-4 py-3.5 text-xs font-bold text-[#587C8D]">
                                                    #{item.complaintId}
                                                </td>

                                                <td className="px-4 py-3.5 text-xs font-medium text-slate-600">
                                                    #{item.bookingId}
                                                </td>

                                                <td className="max-w-[320px] px-4 py-3.5">
                                                    <p
                                                        title={item.title}
                                                        className="truncate text-xs font-bold text-[#2F416D] group-hover:text-[#587C8D] transition-colors"
                                                    >
                                                        {item.title ||
                                                            "Không có tiêu đề"}
                                                    </p>
                                                    <p className="mt-0.5 text-[11px] text-slate-400 font-medium">
                                                        {TYPE_MAP[
                                                            item.complaintType
                                                        ] ||
                                                            item.complaintType ||
                                                            "Khác"}
                                                    </p>
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    <PriorityBadge
                                                        priority={item.priority}
                                                    />
                                                </td>

                                                <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-500">
                                                    {formatDateTime(
                                                        item.createdAt
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    <StatusBadge
                                                        status={item.status}
                                                    />
                                                </td>

                                                <td className="px-4 py-3.5 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openComplaint(item)
                                                        }
                                                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-[#2F416D] shadow-2xs transition-all hover:bg-[#2F416D] hover:text-white hover:border-[#2F416D]"
                                                    >
                                                        <Eye size={14} />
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
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                        <p className="text-xs text-slate-500">
                            Hiển thị{" "}
                            <span className="font-semibold text-slate-700">
                                {filteredComplaints.length === 0
                                    ? 0
                                    : (currentPage - 1) * PAGE_SIZE + 1}
                            </span>
                            {" - "}
                            <span className="font-semibold text-slate-700">
                                {Math.min(
                                    currentPage * PAGE_SIZE,
                                    filteredComplaints.length
                                )}
                            </span>
                            {" trong tổng số "}
                            <span className="font-semibold text-slate-700">
                                {filteredComplaints.length}
                            </span>
                            {" khiếu nại"}
                        </p>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={currentPage <= 1}
                                onClick={() =>
                                    setPage(currentPage - 1)
                                }
                                className="h-9 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Trước
                            </button>

                            <span className="text-xs font-bold text-[#2F416D] px-2">
                                {currentPage} / {totalPages}
                            </span>

                            <button
                                type="button"
                                disabled={currentPage >= totalPages}
                                onClick={() =>
                                    setPage(currentPage + 1)
                                }
                                className="h-9 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Sau
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    {/* BACK BUTTON */}
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            onClick={backToList}
                            disabled={submittingResponse}
                            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#2F416D] shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
                        >
                            <ArrowLeft size={16} />
                            Quay lại danh sách
                        </button>

                        <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                            Mã khiếu nại: #{selectedId}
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
                        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500 shadow-xs">
                            Không tìm thấy khiếu nại.
                        </div>
                    )}
                </div>
            )}

            {/* IMAGE LIGHTBOX */}
            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs transition-all"
                    onClick={() =>
                        setPreviewImage(null)
                    }
                >
                    <div
                        className="relative max-w-5xl w-full rounded-2xl bg-white p-2 shadow-2xl overflow-hidden"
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
                            className="absolute right-4 top-4 z-10 rounded-full bg-black/60 text-white p-2 shadow-md transition hover:bg-black"
                        >
                            <X size={18} />
                        </button>

                        <img
                            src={previewImage}
                            alt="Ảnh minh chứng phóng to"
                            className="max-h-[85vh] w-full object-contain rounded-xl"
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

// =====================================================
// COMPLAINT WORKSPACE - UI ONLY REDESIGN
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

    const [booking, setBooking] = useState(null);
    const [bookingLoading, setBookingLoading] = useState(false);

    useEffect(() => {
        if (!complaint.bookingId) {
            setBooking(null);
            return undefined;
        }

        const controller = new AbortController();
        setBookingLoading(true);

        getBookingDetail(complaint.bookingId, {
            signal: controller.signal,
        })
            .then((data) => setBooking(data))
            .catch((error) => {
                if (error?.code !== "ERR_CANCELED") {
                    setBooking(null);
                }
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setBookingLoading(false);
                }
            });

        return () => controller.abort();
    }, [complaint.bookingId]);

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

    // Giữ nguyên điều kiện phản hồi từ code nghiệp vụ gốc.
    const canRespond =
        complaint.status !== "CANCELLED" &&
        complaint.status !== "RESOLVED" &&
        !hasMyResponse;

    return (
        <div className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">
            {/* Header chung: gọn, không có mảng màu lớn */}
            <div className="border-b border-[#DCE6EF] bg-[#F5F8FB] px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                        <p className="mb-0.5 text-[10px] font-semibold tracking-[0.03em] text-[#587C8D]">
                            HỒ SƠ KHIẾU NẠI #{complaint.complaintId}
                        </p>
                        <h2 className="break-words text-[15px] font-bold leading-6 text-[#2F416D]">
                            {complaint.title || "Khiếu nại không có tiêu đề"}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-[#587C8D]">
                            <span>
                                Đơn hàng <strong className="text-[#2F416D]">#{complaint.bookingId}</strong>
                            </span>
                            <span className="hidden text-[#CBD9E6] sm:inline">|</span>
                            <span className="inline-flex items-center gap-1">
                                <CalendarDays size={12} />
                                {formatDateTime(complaint.createdAt)}
                            </span>
                            <span className="hidden text-[#CBD9E6] sm:inline">|</span>
                            <span>{TYPE_MAP[complaint.complaintType] || complaint.complaintType || "Khác"}</span>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <PriorityBadge priority={complaint.priority} />
                        <StatusBadge status={complaint.status} />
                    </div>
                </div>
            </div>

            {/* 2/3 thông tin + lịch sử | 1/3 thao tác phản hồi */}
            <div className="grid grid-cols-1 lg:grid-cols-3">
                <main className="min-w-0 lg:col-span-2">
                    <section className="px-4 py-4">
                        <div className="mb-2.5 flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                <FileText size={14} color="#2F416D" />
                            </div>
                            <h3 className="text-[13px] font-bold text-[#2F416D]">
                                Nội dung khiếu nại
                            </h3>
                        </div>
                        <div className="rounded-lg border border-[#E5EDF3] bg-[#FAFBFC] px-3.5 py-3">
                            <p className="whitespace-pre-line break-words text-[11.5px] leading-[21px] text-[#2F416D]">
                                {complaint.description?.trim() || "Khách hàng chưa cung cấp nội dung mô tả."}
                            </p>
                        </div>
                    </section>

                    <section className="border-t border-[#EDF2F6] px-4 py-4">
                        <div className="mb-2.5 flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                <CalendarDays size={14} color="#2F416D" />
                            </div>
                            <h3 className="text-[13px] font-bold text-[#2F416D]">
                                Thông tin đơn hàng và các bên liên quan
                            </h3>
                        </div>

                        {bookingLoading ? (
                            <p className="text-[10.5px] italic text-[#8196A0]">
                                Đang tải thông tin đơn hàng...
                            </p>
                        ) : booking ? (
                            <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-lg border border-[#E5EDF3] bg-[#FAFBFC] px-3.5 py-3 text-[11.5px] text-[#2F416D] sm:grid-cols-2">
                                <div><span className="font-semibold">Dịch vụ:</span> {booking.serviceName || "—"}</div>
                                <div><span className="font-semibold">Gói:</span> {booking.packageName || "—"}</div>
                                <div><span className="font-semibold">Giờ hẹn:</span> {booking.scheduledTime ? formatDateTime(booking.scheduledTime) : "—"}</div>
                                <div><span className="font-semibold">Trạng thái đơn:</span> {booking.status || "—"}</div>
                                <div><span className="font-semibold">Tổng tiền:</span> {booking.totalPrice != null ? `${Number(booking.totalPrice).toLocaleString("vi-VN")}đ` : "—"}</div>
                                <div><span className="font-semibold">Thanh toán:</span> {[booking.paymentMethod, booking.paymentStatus].filter(Boolean).join(" · ") || "—"}</div>
                                <div className="sm:col-span-2"><span className="font-semibold">Địa chỉ dịch vụ:</span> {booking.serviceAddress || "—"}</div>
                                <div><span className="font-semibold">Khách hàng:</span> {booking.customerName || "—"}</div>
                                <div><span className="font-semibold">SĐT khách:</span> {booking.customerPhone || "—"}</div>
                                {booking.staffName && (
                                    <>
                                        <div><span className="font-semibold">Nhân viên thực hiện:</span> {booking.staffName}</div>
                                        <div><span className="font-semibold">SĐT nhân viên:</span> {booking.staffPhone || "—"}</div>
                                    </>
                                )}
                            </div>
                        ) : (
                            <p className="text-[10.5px] italic text-[#8196A0]">
                                Không tải được thông tin đơn hàng.
                            </p>
                        )}
                    </section>                    

                    <section className="border-t border-[#EDF2F6] px-4 py-4">
                        <div className="mb-2.5 flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                <ImageIcon size={14} color="#587C8D" />
                            </div>
                            <h3 className="text-[13px] font-bold text-[#2F416D]">
                                Minh chứng của khách hàng
                            </h3>
                            <span className="rounded-full bg-[#EEF3F8] px-2 py-0.5 text-[10px] font-semibold text-[#587C8D]">
                                {evidences.length}
                            </span>
                        </div>
                        {evidences.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                                {evidences.map((evidence, index) => (
                                    <EvidenceThumbnail
                                        key={evidence.evidenceId || index}
                                        evidence={evidence}
                                        index={index}
                                        onPreview={onPreviewImage}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-[10.5px] italic text-[#8196A0]">
                                Chưa có hình ảnh minh chứng.
                            </p>
                        )}
                    </section>

                    {complaint.adminNote && (
                        <section className="border-t border-[#EDF2F6] px-4 py-4">
                            <div className="mb-2.5 flex items-center gap-2">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                    <AlertCircle size={14} color="#587C8D" />
                                </div>
                                <h3 className="text-[13px] font-bold text-[#2F416D]">
                                    Kết luận từ quản trị viên
                                </h3>
                            </div>
                            <div className="rounded-lg border border-[#D9E6F2] bg-[#F6F9FB] px-3.5 py-3">
                                <p className="whitespace-pre-line break-words text-[11px] leading-5 text-[#2F416D]">
                                    {complaint.adminNote}
                                </p>
                            </div>
                        </section>
                    )}

                    {(complaint.status === "RESOLVED" ||
                        complaint.status === "REJECTED") && (
                        <section className="border-t border-[#EDF2F6] px-4 py-4">
                            <div className="mb-2.5 flex items-center gap-2">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                    <ShieldAlert size={14} color="#587C8D" />
                                </div>
                                <h3 className="text-[13px] font-bold text-[#2F416D]">
                                    Kết quả xử lý
                                </h3>
                            </div>
                            <div className="space-y-2 rounded-lg border border-[#D9E6F2] bg-[#F6F9FB] px-3.5 py-3">
                                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[#2F416D]">
                                    <span className="font-semibold">Kết quả:</span>
                                    <StatusBadge status={complaint.status} />
                                </div>
                                <div className="text-[11.5px] text-[#2F416D]">
                                    <span className="font-semibold">Hình phạt:</span>{" "}
                                    {complaint.penaltyType
                                        ? PENALTY_MAP[complaint.penaltyType] ||
                                          complaint.penaltyType
                                        : "Không áp dụng hình phạt"}
                                </div>
                            </div>
                        </section>
                    )}

                    <section className="border-t border-[#DCE6EF] px-4 py-4">
                        <div className="mb-3 flex items-center gap-2">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF3F8]">
                                <MessageSquare size={14} color="#2F416D" />
                            </div>
                            <h3 className="text-[13px] font-bold text-[#2F416D]">
                                Lịch sử phản hồi và trao đổi
                            </h3>
                        </div>

                        <div>
                            <div className="mb-2 flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#2F416D]" />
                                <h4 className="text-[11px] font-bold text-[#2F416D]">Nhà cung cấp</h4>
                                <span className="text-[10px] text-[#8196A0]">({providerResponses.length})</span>
                            </div>
                            {providerResponses.length > 0 ? (
                                <ResponseList
                                    responses={providerResponses}
                                    onPreviewImage={onPreviewImage}
                                />
                            ) : (
                                <p className="rounded-lg bg-[#F8FAFC] px-3 py-2.5 text-[10.5px] italic text-[#8196A0]">
                                    Chưa có phản hồi từ nhà cung cấp.
                                </p>
                            )}
                        </div>

                        {isOrganization && (
                            <div className="mt-4 border-t border-[#EDF2F6] pt-3.5">
                                <div className="mb-2 flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#587C8D]" />
                                    <h4 className="text-[11px] font-bold text-[#2F416D]">Nhân viên</h4>
                                    <span className="text-[10px] text-[#8196A0]">({staffResponses.length})</span>
                                </div>
                                {staffResponses.length > 0 ? (
                                    <ResponseList
                                        responses={staffResponses}
                                        onPreviewImage={onPreviewImage}
                                    />
                                ) : (
                                    <p className="rounded-lg bg-[#F8FAFC] px-3 py-2.5 text-[10.5px] italic text-[#8196A0]">
                                        Chưa có phản hồi từ nhân viên.
                                    </p>
                                )}
                            </div>
                        )}
                    </section>
                </main>

                <aside className="min-w-0 border-t border-[#DCE6EF] bg-[#FBFCFE] lg:col-span-1 lg:border-l lg:border-t-0">
                    <div className="px-4 py-4 lg:sticky lg:top-4">
                        <h3 className="text-[13px] font-bold text-[#2F416D]">Phản hồi khiếu nại</h3>
                        <p className="mt-1 text-[10.5px] leading-[18px] text-[#8196A0]">
                            Xem xét nội dung và minh chứng trước khi gửi giải trình.
                        </p>
                        <div className="mt-3 border-t border-[#E5EDF3] pt-3">
                            {canRespond && !showResponseForm && (
                                <button
                                    type="button"
                                    onClick={() => setShowResponseForm(true)}
                                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[10.5px] font-semibold text-white transition hover:bg-[#587C8D]"
                                >
                                    <MessageSquare size={13} />
                                    Viết phản hồi giải trình
                                </button>
                            )}
                            {canRespond && showResponseForm && (
                                <ResponseForm
                                    responseText={responseText}
                                    setResponseText={setResponseText}
                                    responseFiles={responseFiles}
                                    setResponseFiles={setResponseFiles}
                                    submittingResponse={submittingResponse}
                                    onSubmitResponse={onSubmitResponse}
                                    onCancel={() => {
                                        setShowResponseForm(false);
                                        setResponseText("");
                                        setResponseFiles([]);
                                    }}
                                />
                            )}
                            {!canRespond && (
                                <p className="rounded-lg border border-[#E5EDF3] bg-white px-3 py-2.5 text-[10.5px] leading-5 text-[#587C8D]">
                                    {hasMyResponse
                                        ? "Bạn đã gửi phản hồi cho khiếu nại này."
                                        : "Không thể gửi phản hồi cho khiếu nại ở trạng thái hiện tại."}
                                </p>
                            )}
                        </div>
                    </div>
                </aside>
            </div>

            <div className="border-t border-[#E5EDF3] bg-[#FAFBFC] px-4 py-2.5">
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
