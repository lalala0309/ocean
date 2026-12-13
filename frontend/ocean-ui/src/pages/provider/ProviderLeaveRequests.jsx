import { parseApiDateTime, BOOKING_SCHEDULE_OFFSET, DISPLAY_TIME_ZONE } from "../../utils/dateTime";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Check,
    ChevronRight,
    Clock3,
    FileText,
    RefreshCcw,
    Search,
    Users,
    X,
} from "lucide-react";

import {
    getProviderEmployeeLeaveRequests,
    reviewEmployeeLeaveRequest,
} from "../../api/ProviderApi";

import { API_BASE_URL } from "../../api/apiClient";
import { useAuth } from "../../context/AuthContext";

// =====================================================
// CONSTANTS
// =====================================================

const STATUS_CONFIG = {
    PENDING: {
        label: "Chờ duyệt",
        className:
            "border-[#F1DFB8] bg-[#FFF8E9] text-[#A77520]",
        dotClass: "bg-[#D49A36]",
    },
    APPROVED: {
        label: "Đã duyệt",
        className:
            "border-[#D2E9DC] bg-[#EAF7F0] text-[#32835B]",
        dotClass: "bg-[#32835B]",
    },
    REJECTED: {
        label: "Từ chối",
        className:
            "border-[#F1D8DB] bg-[#FFF0F1] text-[#C65360]",
        dotClass: "bg-[#C65360]",
    },
    CANCELLED: {
        label: "Đã hủy",
        className:
            "border-[#E2E7EC] bg-[#F4F6F8] text-[#78909C]",
        dotClass: "bg-[#9BAAB5]",
    },
};

const FILTERS = [
    { value: "ALL", label: "Tất cả" },
    { value: "PENDING", label: "Chờ duyệt" },
    { value: "APPROVED", label: "Đã duyệt" },
    { value: "REJECTED", label: "Từ chối" },
];

// =====================================================
// FORMAT HELPERS
// =====================================================

const formatDate = (value) => {
    if (!value) return "--";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    if (Number.isNaN(date.getTime())) return "--";

    return date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const formatDateTime = (value) => {
    if (!value) return "--";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    if (Number.isNaN(date.getTime())) return "--";

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const getLeaveDateText = (item) => {
    if (!item?.startDateTime) return "--";

    const start = parseApiDateTime(item.startDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!start) return "--";

    if (item.leaveType === "FULL_DAY") {
        const end = parseApiDateTime(item.endDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!end) return "--";

        

        const startText = formatDate(start);
        const endText = formatDate(end);

        return startText === endText
            ? startText
            : `${startText} - ${endText}`;
    }

    return formatDate(start);
};

const getLeaveTimeText = (item) => {
    if (item.leaveType === "FULL_DAY") {
        return "Cả ngày";
    }

    if (!item.startDateTime || !item.endDateTime) {
        return "--";
    }

    const start = parseApiDateTime(item.startDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!start) return "--";
    const end = parseApiDateTime(item.endDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!end) return "--";

    const formatTime = (date) =>
        date.toLocaleTimeString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
            hour: "2-digit",
            minute: "2-digit",
        });

    return `${formatTime(start)} - ${formatTime(end)}`;
};

const getLeaveTypeText = (item) =>
    item.leaveType === "FULL_DAY"
        ? "Nghỉ cả ngày"
        : "Nghỉ theo giờ";

const getEmployeeAvatarSrc = (item) => {
    const avatar =
        item?.employeeAvatarUrl ||
        item?.avatarUrl;

    if (!avatar) return "";

    if (
        avatar.startsWith("blob:") ||
        avatar.startsWith("http://") ||
        avatar.startsWith("https://")
    ) {
        return avatar;
    }

    return `${API_BASE_URL}${
        avatar.startsWith("/") ? "" : "/"
    }${avatar}`;
};

const getInitials = (name = "NV") =>
    (name || "NV")
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(-2)
        .toUpperCase();

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ProviderLeaveRequests() {
    const { user } = useAuth();

    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedRequest, setSelectedRequest] =
        useState(null);

    const [reviewNote, setReviewNote] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const [statusFilter, setStatusFilter] =
        useState("ALL");
    const [search, setSearch] = useState("");

    const providerUserId =
        user?.authId ||
        localStorage.getItem("authId");

    // =================================================
    // LOAD REQUESTS
    // =================================================

    const loadRequests = useCallback(async () => {
        if (!providerUserId) return;

        try {
            setLoading(true);

            const data =
                await getProviderEmployeeLeaveRequests(
                    providerUserId
                );

            setRequests(
                Array.isArray(data) ? data : []
            );
        } catch (error) {
            console.error(
                "LOAD PROVIDER LEAVE REQUESTS ERROR",
                error
            );

            setRequests([]);
        } finally {
            setLoading(false);
        }
    }, [providerUserId]);

    useEffect(() => {
        loadRequests();
    }, [loadRequests]);

    // Có thông báo nghỉ phép mới (nhân viên xin nghỉ) thì tải lại danh sách
    useEffect(() => {
        const handler = () => {
            loadRequests();
        };

        window.addEventListener("ocean:leave-notification", handler);

        return () => {
            window.removeEventListener("ocean:leave-notification", handler);
        };
    }, [loadRequests]);

    // =================================================
    // COUNTS
    // =================================================

    const count = useMemo(
        () => ({
            all: requests.length,
            pending: requests.filter(
                (item) => item.status === "PENDING"
            ).length,
            approved: requests.filter(
                (item) => item.status === "APPROVED"
            ).length,
            rejected: requests.filter(
                (item) => item.status === "REJECTED"
            ).length,
        }),
        [requests]
    );

    const getFilterCount = (value) => {
        switch (value) {
            case "PENDING":
                return count.pending;
            case "APPROVED":
                return count.approved;
            case "REJECTED":
                return count.rejected;
            default:
                return count.all;
        }
    };

    // =================================================
    // FILTER REQUESTS
    // =================================================

    const filteredRequests = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return requests.filter((item) => {
            const matchStatus =
                statusFilter === "ALL" ||
                item.status === statusFilter;

            const matchSearch =
                !keyword ||
                (item.employeeName || "")
                    .toLowerCase()
                    .includes(keyword) ||
                String(item.employeeId || "")
                    .toLowerCase()
                    .includes(keyword) ||
                (item.reason || "")
                    .toLowerCase()
                    .includes(keyword);

            return matchStatus && matchSearch;
        });
    }, [requests, statusFilter, search]);

    // =================================================
    // SELECT / CLOSE
    // =================================================

    const handleSelectRequest = (item) => {
        setSelectedRequest(item);
        setReviewNote("");
    };

    const handleCloseDetail = () => {
        if (submitting) return;

        setSelectedRequest(null);
        setReviewNote("");
    };

    // =================================================
    // REVIEW REQUEST
    // =================================================

    const handleReview = async (status) => {
        if (
            !selectedRequest ||
            !status ||
            submitting
        ) {
            return;
        }

        const confirmMessage =
            status === "APPROVED"
                ? "Bạn có chắc muốn duyệt yêu cầu nghỉ này không?"
                : "Bạn có chắc muốn từ chối yêu cầu nghỉ này không?";

        if (!window.confirm(confirmMessage)) {
            return;
        }

        try {
            setSubmitting(true);

            await reviewEmployeeLeaveRequest(
                providerUserId,
                selectedRequest.leaveRequestId,
                {
                    status,
                    reviewNote:
                        reviewNote.trim() || null,
                }
            );

            setSelectedRequest(null);
            setReviewNote("");

            await loadRequests();
        } catch (error) {
            console.error(
                "REVIEW LEAVE REQUEST ERROR",
                error
            );

            alert(
                error.response?.data?.message ||
                    "Không thể xử lý yêu cầu nghỉ"
            );
        } finally {
            setSubmitting(false);
        }
    };

    // =================================================
    // RENDER
    // =================================================

    return (
        <div className="min-h-full bg-[#F5EFEB] px-4 pt-3 pb-5 xl:px-5">
            <div className="mx-auto max-w-[1440px] space-y-3.5">

                {/* PAGE HEADER */}

                <div className="flex flex-col gap-3 border-b border-[#CBD9E6] pb-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <CalendarDays
                                size={17}
                                className="text-[#587C8D]"
                            />

                            <h1 className="text-[18px] font-bold leading-tight text-[#2F416D]">
                                Yêu cầu nghỉ nhân viên
                            </h1>
                        </div>

                        <p className="mt-1 text-[10px] leading-relaxed text-[#587C8D]">
                            Xem, theo dõi và xử lý các yêu cầu nghỉ
                            của nhân viên trong cửa hàng.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={loadRequests}
                        disabled={loading || submitting}
                        className="inline-flex h-8 items-center justify-center gap-1.5 self-start rounded-md border border-[#CBD9E6] bg-white px-3 text-[10px] font-semibold text-[#587C8D] shadow-sm transition-colors hover:bg-[#F3F7FA] disabled:cursor-not-allowed disabled:opacity-50 md:self-auto"
                    >
                        <RefreshCcw
                            size={13}
                            className={
                                loading ? "animate-spin" : ""
                            }
                        />
                        Làm mới
                    </button>
                </div>

                {/* FILTER AND SEARCH */}

                <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {FILTERS.map((filter) => {
                            const active =
                                statusFilter === filter.value;

                            return (
                                <button
                                    key={filter.value}
                                    type="button"
                                    onClick={() =>
                                        setStatusFilter(filter.value)
                                    }
                                    className={`
                                        inline-flex h-8 items-center
                                        gap-1.5 rounded-md border
                                        px-3 text-[10px] font-semibold
                                        transition-colors
                                        ${
                                            active
                                                ? "border-[#2F416D] bg-[#2F416D] text-white"
                                                : "border-[#DDE5EC] bg-white text-[#587C8D] hover:bg-[#F8FAFC]"
                                        }
                                    `}
                                >
                                    {filter.label}

                                    <span
                                        className={`
                                            rounded px-1.5 py-0.5
                                            text-[9px]
                                            ${
                                                active
                                                    ? "bg-white/15 text-white"
                                                    : "bg-[#EEF3F7] text-[#587C8D]"
                                            }
                                        `}
                                    >
                                        {getFilterCount(filter.value)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex h-8 w-full items-center gap-2 rounded-md border border-[#DDE5EC] bg-white px-3 focus-within:border-[#587C8D] lg:w-[300px]">
                        <Search
                            size={14}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Tìm nhân viên, mã hoặc lý do..."
                            className="h-full min-w-0 flex-1 bg-transparent text-[10px] text-[#2F416D] outline-none placeholder:text-[#9AAEB8]"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                className="text-[#8AA0AC] hover:text-[#2F416D]"
                                aria-label="Xóa từ khóa"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>
                </div>

                {/* MAIN CONTENT */}

                <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-[minmax(0,1fr)_350px]">

                    {/* REQUEST LIST */}

                    <section className="min-w-0">
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <div>
                                <h2 className="text-[12px] font-semibold text-[#2F416D]">
                                    Danh sách yêu cầu nghỉ
                                </h2>

                                <p className="mt-0.5 text-[10px] text-[#587C8D]">
                                    Các yêu cầu nghỉ của nhân viên trong cửa hàng.
                                </p>
                            </div>

                            <span className="shrink-0 rounded-md border border-[#DDE5EC] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#587C8D]">
                                {filteredRequests.length} yêu cầu
                            </span>
                        </div>

                        {loading ? (
                            <div className="flex min-h-[250px] items-center justify-center rounded-lg border border-[#DDE5EC] bg-white text-[11px] text-[#587C8D]">
                                Đang tải yêu cầu nghỉ...
                            </div>
                        ) : requests.length === 0 ? (
                            <EmptyRequests />
                        ) : filteredRequests.length === 0 ? (
                            <div className="flex min-h-[250px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD9E6] bg-white px-5 text-center">
                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                                    <Search size={20} />
                                </div>

                                <h3 className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                                    Không tìm thấy yêu cầu
                                </h3>

                                <p className="mt-1 text-[10px] text-[#587C8D]">
                                    Thử thay đổi từ khóa hoặc bộ lọc trạng thái.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {filteredRequests.map((item) => (
                                    <LeaveRequestCard
                                        key={item.leaveRequestId}
                                        item={item}
                                        selected={
                                            selectedRequest?.leaveRequestId ===
                                            item.leaveRequestId
                                        }
                                        onClick={() =>
                                            handleSelectRequest(item)
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </section>

                    {/* DETAIL PANEL */}

                    <aside className="min-w-0">
                        {selectedRequest ? (
                            <LeaveRequestDetail
                                item={selectedRequest}
                                reviewNote={reviewNote}
                                setReviewNote={setReviewNote}
                                submitting={submitting}
                                onClose={handleCloseDetail}
                                onApprove={() =>
                                    handleReview("APPROVED")
                                }
                                onReject={() =>
                                    handleReview("REJECTED")
                                }
                            />
                        ) : (
                            <LeaveRequestEmpty />
                        )}
                    </aside>
                </div>
            </div>
        </div>
    );
}

// =====================================================
// FILTER BUTTON
// =====================================================

// =====================================================
// STATUS BADGE
// =====================================================

function LeaveStatusBadge({ status }) {
    const config = STATUS_CONFIG[status] || {
        label: status || "--",
        className:
            "border-[#DDE5EC] bg-[#F4F6F8] text-[#78909C]",
        dotClass: "bg-[#9BAAB5]",
    };

    return (
        <span
            className={`
                inline-flex shrink-0 items-center
                gap-1.5 rounded-full border
                px-2.5 py-1
                text-[9px] font-semibold
                ${config.className}
            `}
        >
            <span
                className={`h-1.5 w-1.5 rounded-full ${config.dotClass}`}
            />

            {config.label}
        </span>
    );
}

// =====================================================
// EMPLOYEE AVATAR
// =====================================================

function EmployeeAvatar({
    item,
    size = "card",
}) {
    const [imageError, setImageError] = useState(false);

    const avatarSrc = getEmployeeAvatarSrc(item);

    useEffect(() => {
        setImageError(false);
    }, [avatarSrc]);

    const sizeClass =
        size === "detail"
            ? "h-12 w-12 text-[14px]"
            : "h-10 w-10 text-[12px]";

    return (
        <div
            className={`
                flex shrink-0 items-center justify-center
                overflow-hidden rounded-full
                border-2 border-white
                bg-[#E8F0F6]
                font-semibold text-[#2F416D]
                shadow-sm
                ${sizeClass}
            `}
        >
            {avatarSrc && !imageError ? (
                <img
                    src={avatarSrc}
                    alt={item.employeeName || "Nhân viên"}
                    className="h-full w-full object-cover"
                    onError={() => setImageError(true)}
                />
            ) : (
                <span>
                    {getInitials(item.employeeName)}
                </span>
            )}
        </div>
    );
}

// =====================================================
// REQUEST CARD
// =====================================================

function LeaveRequestCard({
    item,
    selected,
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`
                group w-full rounded-lg border
                bg-white px-3.5 py-3
                text-left shadow-sm
                transition-all duration-200
                hover:border-[#B9CBD9]
                hover:shadow-md
                ${
                    selected
                        ? "border-[#587C8D] ring-1 ring-[#CBD9E6]"
                        : "border-[#DDE5EC]"
                }
            `}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                {/* EMPLOYEE */}

                <div className="flex min-w-0 items-center gap-2.5 sm:w-[31%]">
                    <EmployeeAvatar item={item} />

                    <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-[#2F416D]">
                            {item.employeeName || "--"}
                        </p>

                        <p className="mt-0.5 text-[9px] text-[#8AA0AC]">
                            NV{String(item.employeeId).padStart(3, "0")}
                        </p>
                    </div>
                </div>

                {/* DATE AND TIME */}

                <div className="min-w-0 space-y-1.5 sm:flex-1">
                    <div className="flex items-center gap-1.5">
                        <CalendarDays
                            size={12}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <span className="text-[10px] font-semibold text-[#2F416D]">
                            {getLeaveDateText(item)}
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                        <Clock3
                            size={12}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <span className="text-[10px] text-[#587C8D]">
                            {getLeaveTimeText(item)}
                        </span>
                    </div>
                </div>

                {/* STATUS */}

                <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                    <LeaveStatusBadge status={item.status} />

                    <ChevronRight
                        size={15}
                        className="text-[#8AA0AC] transition-transform group-hover:translate-x-0.5"
                    />
                </div>
            </div>

            {/* REASON */}

            <div className="mt-2.5 flex min-w-0 items-center gap-1.5 border-t border-[#EDF2F6] pt-2.5">
                <FileText
                    size={12}
                    className="shrink-0 text-[#587C8D]"
                />

                <span className="truncate text-[10px] text-[#587C8D]">
                    {item.reason || "Không có lý do"}
                </span>
            </div>
        </button>
    );
}

// =====================================================
// EMPTY STATES
// =====================================================

function LeaveRequestEmpty() {
    return (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD9E6] bg-white px-5 text-center xl:min-h-[470px]">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                <FileText size={21} />
            </div>

            <h3 className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                Chọn một yêu cầu
            </h3>

            <p className="mt-1.5 max-w-[220px] text-[10px] leading-relaxed text-[#587C8D]">
                Chọn yêu cầu nghỉ trong danh sách để xem
                thông tin chi tiết và xử lý.
            </p>
        </div>
    );
}

function EmptyRequests() {
    return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD9E6] bg-white px-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                <Users size={21} />
            </div>

            <h3 className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                Chưa có yêu cầu nghỉ
            </h3>

            <p className="mt-1 text-[10px] text-[#587C8D]">
                Hiện chưa có yêu cầu nghỉ nào từ nhân viên.
            </p>
        </div>
    );
}

// =====================================================
// DETAIL PANEL
// =====================================================

function LeaveRequestDetail({
    item,
    reviewNote,
    setReviewNote,
    submitting,
    onClose,
    onApprove,
    onReject,
}) {
    const isPending = item.status === "PENDING";

    return (
        <div className="overflow-hidden rounded-lg border border-[#DDE5EC] bg-white shadow-sm xl:sticky xl:top-4">
            <div className="flex flex-col xl:max-h-[calc(100vh-100px)]">

                {/* HEADER */}

                <div className="flex shrink-0 items-center justify-between border-b border-[#DDE5EC] bg-[#F8FAFC] px-4 py-3">
                    <div>
                        <h2 className="text-[13px] font-semibold text-[#2F416D]">
                            Chi tiết yêu cầu nghỉ
                        </h2>

                        <p className="mt-0.5 text-[10px] text-[#587C8D]">
                            Thông tin và trạng thái xử lý
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#587C8D] hover:bg-[#E8EFF5] disabled:opacity-50"
                        aria-label="Đóng chi tiết"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* CONTENT */}

                <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5">

                    {/* EMPLOYEE */}

                    <div className="flex items-center gap-2.5 border-b border-[#EDF2F6] pb-3">
                        <EmployeeAvatar
                            item={item}
                            size="detail"
                        />

                        <div className="min-w-0 flex-1">
                            <h3 className="truncate text-[12px] font-semibold text-[#2F416D]">
                                {item.employeeName || "--"}
                            </h3>

                            <p className="mt-0.5 text-[10px] text-[#8AA0AC]">
                                NV{String(item.employeeId).padStart(3, "0")}
                            </p>
                        </div>

                        <LeaveStatusBadge status={item.status} />
                    </div>

                    {/* REQUEST INFO */}

                    <DetailSection title="Thông tin yêu cầu">
                        <DetailRow
                            label="Loại nghỉ"
                            value={getLeaveTypeText(item)}
                        />

                        <DetailRow
                            label="Ngày nghỉ"
                            value={getLeaveDateText(item)}
                        />

                        <DetailRow
                            label="Thời gian"
                            value={getLeaveTimeText(item)}
                        />

                        <DetailRow
                            label="Ngày tạo"
                            value={formatDateTime(item.createdAt)}
                        />
                    </DetailSection>

                    {/* REASON */}

                    <DetailSection title="Lý do nghỉ">
                        <p className="px-3 py-3 text-[10px] leading-relaxed text-[#2F416D]">
                            {item.reason || "Không có lý do"}
                        </p>
                    </DetailSection>

                    {/* REVIEW RESULT */}

                    {!isPending && (
                        <DetailSection title="Phản hồi">
                            <div className="px-3 py-3">
                                <p className="whitespace-pre-wrap break-words text-[10px] leading-relaxed text-[#2F416D]">
                                    {item.reviewNote ||
                                        "Không có ghi chú phản hồi."}
                                </p>

                                {item.reviewedAt && (
                                    <p className="mt-2 text-[9px] text-[#8AA0AC]">
                                        Xử lý lúc:{" "}
                                        {formatDateTime(
                                            item.reviewedAt
                                        )}
                                    </p>
                                )}
                            </div>
                        </DetailSection>
                    )}

                    {/* REVIEW INPUT */}

                    {isPending && (
                        <DetailSection title="Phản hồi">
                            <div className="p-3">
                                <textarea
                                    rows={4}
                                    maxLength={1000}
                                    value={reviewNote}
                                    disabled={submitting}
                                    onChange={(event) =>
                                        setReviewNote(
                                            event.target.value
                                        )
                                    }
                                    placeholder="Nhập ghi chú phản hồi..."
                                    className="w-full resize-none rounded-md border border-[#CBD9E6] bg-white px-3 py-2.5 text-[10px] leading-relaxed text-[#2F416D] outline-none transition focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/10 disabled:bg-[#F4F6F8]"
                                />

                                <p className="mt-1 text-right text-[9px] text-[#8AA0AC]">
                                    {reviewNote.length}/1000
                                </p>
                            </div>
                        </DetailSection>
                    )}
                </div>

                {/* ACTIONS */}

                {isPending && (
                    <div className="shrink-0 border-t border-[#DDE5EC] bg-white p-3">
                        <div className="grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={onApprove}
                                disabled={submitting}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#3F8E67] px-2 text-[10px] font-semibold text-white transition hover:bg-[#347957] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Check size={13} />
                                {submitting
                                    ? "Đang xử lý..."
                                    : "Duyệt"}
                            </button>

                            <button
                                type="button"
                                onClick={onReject}
                                disabled={submitting}
                                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#D95C64] px-2 text-[10px] font-semibold text-white transition hover:bg-[#C84E57] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <X size={13} />
                                Từ chối
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// =====================================================
// DETAIL SECTION
// =====================================================

function DetailSection({ title, children }) {
    return (
        <div className="mt-3 overflow-hidden rounded-md border border-[#DDE5EC] bg-white">
            <div className="border-b border-[#EDF2F6] bg-[#FAFCFD] px-3 py-2">
                <h4 className="text-[11px] font-semibold text-[#2F416D]">
                    {title}
                </h4>
            </div>

            {children}
        </div>
    );
}

function DetailRow({ label, value }) {
    return (
        <div className="grid grid-cols-[100px_minmax(0,1fr)] gap-2 border-b border-[#EDF2F6] px-3 py-2.5 last:border-b-0">
            <span className="text-[10px] text-[#587C8D]">
                {label}
            </span>

            <span className="break-words text-[10px] font-semibold text-[#2F416D]">
                {value || "--"}
            </span>
        </div>
    );
}
