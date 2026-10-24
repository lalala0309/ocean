
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    AlertCircle,
    CalendarDays,
    FileText,
    Image as ImageIcon,
    LoaderCircle,
    MessageSquareText,
    ShoppingBag,
    X,
} from "lucide-react";

import apiClient, {
    API_BASE_URL,
    authHeaders,
} from "../../api/apiClient";

import {
    cancelComplaint,
    getComplaintDetail,
} from "../../api/ComplaintApi";

/* =========================================================
   CONSTANTS
========================================================= */

const HIGHLIGHT_DURATION = 4000;

const complaintTypeLabels = {
    BAD_SERVICE: "Dịch vụ kém",
    NO_SHOW: "Provider không đến",
    OVERCHARGE: "Thu phí quá mức",
    FRAUD: "Gian lận",
    HARASSMENT: "Quấy rối",
    SCAM: "Lừa đảo",
    OTHER: "Khác",
};

const priorityLabels = {
    LOW: "Thấp",
    MEDIUM: "Trung bình",
    HIGH: "Cao",
    URGENT: "Khẩn cấp",
};

const statusLabels = {
    PENDING: "Chờ xử lý",
    UNDER_REVIEW: "Đang xem xét",
    RESOLVED: "Đã giải quyết",
    REJECTED: "Từ chối",
    CANCELLED: "Đã hủy",
};

const responderRoleLabels = {
    SERVICE_PROVIDER_INDIVIDUAL: "Nhà cung cấp cá nhân",
    SERVICE_PROVIDER_ORGANIZATION: "Cửa hàng",
    STAFF: "Nhân viên",
    ADMIN: "Quản trị viên",
};

/* =========================================================
   BASIC HELPERS
========================================================= */

function firstValue(...values) {
    return (
        values.find(
            (value) =>
                typeof value === "string" &&
                value.trim().length > 0
        )?.trim() || ""
    );
}

function unwrapData(response) {
    const payload = response?.data ?? response;
    return payload?.data ?? payload ?? null;
}

function resolveImageUrl(path) {
    if (!path || typeof path !== "string") return "";

    const value = path.trim();

    if (!value) return "";

    if (
        /^https?:\/\//i.test(value) ||
        value.startsWith("data:") ||
        value.startsWith("blob:")
    ) {
        return value;
    }

    const baseUrl = String(API_BASE_URL || "").replace(
        /\/+$/,
        ""
    );

    return `${baseUrl}/${value.replace(/^\/+/, "")}`;
}

function extractImagePath(data) {
    if (!data || typeof data !== "object") return "";

    return firstValue(
        data.imageUrl,
        data.serviceImageUrl,
        data.serviceImage,
        data.thumbnailUrl,
        data.thumbnail,
        data.image,
        data.coverImageUrl,
        data.packageImageUrl,
        data.service?.imageUrl,
        data.service?.image,
        data.images?.[0]?.imageUrl,
        data.images?.[0]?.url,
        typeof data.images?.[0] === "string"
            ? data.images[0]
            : ""
    );
}

function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleString("vi-VN");
}

function getErrorMessage(error, fallback) {
    return (
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        fallback
    );
}

function getStatusStyles(status) {
    switch (status) {
        case "PENDING":
            return "bg-amber-50 text-amber-700";

        case "UNDER_REVIEW":
            return "bg-sky-50 text-sky-700";

        case "RESOLVED":
            return "bg-emerald-50 text-emerald-700";

        case "REJECTED":
            return "bg-rose-50 text-rose-700";

        case "CANCELLED":
            return "bg-slate-100 text-slate-600";

        default:
            return "bg-slate-100 text-slate-600";
    }
}

function getPriorityStyles(priority) {
    switch (priority) {
        case "URGENT":
            return "text-rose-600";

        case "HIGH":
            return "text-orange-600";

        case "MEDIUM":
            return "text-sky-600";

        default:
            return "text-slate-700";
    }
}

/* =========================================================
   NOTIFICATION HELPERS
========================================================= */

// Hỗ trợ cả thông báo riêng lẻ và thẻ thông báo
// đã được gộp theo complaintId.

function getActualNotification(notification) {
    if (!notification) return null;

    return (
        notification.latestNotification ||
        notification.notification ||
        notification
    );
}

function getNotificationData(notification) {
    const actual = getActualNotification(notification);

    if (!actual) return {};

    const raw = actual.data ?? actual.metadata ?? {};

    if (typeof raw === "string") {
        try {
            const parsed = JSON.parse(raw);

            return parsed &&
                typeof parsed === "object"
                ? parsed
                : {};
        } catch {
            return {};
        }
    }

    return raw &&
        typeof raw === "object"
        ? raw
        : {};
}

function getNotificationType(notification) {
    const actual = getActualNotification(notification);
    const data = getNotificationData(notification);

    return String(
        actual?.eventType ||
        actual?.notificationType ||
        actual?.type ||
        data.eventType ||
        data.notificationType ||
        ""
    )
        .trim()
        .toUpperCase();
}

function getFocusTarget(notification) {
    const actual = getActualNotification(notification);

    if (!actual) return null;

    const type = getNotificationType(actual);

    const title = String(
        actual.title ||
        actual.message ||
        ""
    ).toLowerCase();

    const isComplaint =
        type.includes("COMPLAINT") ||
        title.includes("khiếu nại");

    if (!isComplaint) {
        return null;
    }

    // Phản hồi mới.
    if (
        type.includes("RESPON") ||
        type.includes("REPLY") ||
        type.includes("FEEDBACK") ||
        title.includes("phản hồi")
    ) {
        return "response";
    }

    // Cập nhật trạng thái / kết quả xử lý.
    if (
        type.includes("RESOLV") ||
        type.includes("REJECT") ||
        type.includes("CANCEL") ||
        type.includes("CLOS") ||
        type.includes("REVIEW") ||
        title.includes("giải quyết") ||
        title.includes("từ chối") ||
        title.includes("đã hủy")
    ) {
        return "status";
    }

    // Tạo và tiếp nhận khiếu nại.
    if (
        type.includes("RECEIV") ||
        type.includes("CREAT") ||
        type.includes("SUBMIT") ||
        type.includes("ACCEPT") ||
        title.includes("tiếp nhận")
    ) {
        return "information";
    }

    return null;
}

function getNotificationResponseId(notification) {
    const actual = getActualNotification(notification);
    const data = getNotificationData(notification);

    return (
        data.responseId ??
        data.complaintResponseId ??
        actual?.responseId ??
        null
    );
}

function getNotificationTime(notification) {
    const actual = getActualNotification(notification);
    const data = getNotificationData(notification);

    return (
        data.responseCreatedAt ||
        data.responseTime ||
        actual?.occurredAt ||
        actual?.eventOccurredAt ||
        actual?.createdAt ||
        actual?.timestamp ||
        null
    );
}

function toTimestamp(value) {
    if (!value) return null;

    const time = new Date(value).getTime();

    return Number.isFinite(time) ? time : null;
}

function findFocusedResponseIndex(responses, notification) {
    if (!responses.length) return -1;

    // Ưu tiên responseId nếu Notification-Service cung cấp.
    const responseId = getNotificationResponseId(notification);

    if (responseId != null) {
        const exactIndex = responses.findIndex(
            (response) =>
                String(response?.responseId) ===
                String(responseId)
        );

        if (exactIndex !== -1) {
            return exactIndex;
        }
    }

    // Đối chiếu thời gian với thông báo.
    const notificationTime = toTimestamp(
        getNotificationTime(notification)
    );

    if (notificationTime !== null) {
        let closestIndex = -1;
        let smallestDifference = Infinity;

        responses.forEach((response, index) => {
            const responseTime = toTimestamp(
                response?.createdAt
            );

            if (responseTime === null) return;

            const difference = Math.abs(
                notificationTime - responseTime
            );

            if (difference < smallestDifference) {
                smallestDifference = difference;
                closestIndex = index;
            }
        });

        if (closestIndex !== -1) {
            return closestIndex;
        }
    }

    // Dự phòng: phản hồi mới nhất.
    let newestIndex = -1;
    let newestTime = -Infinity;

    responses.forEach((response, index) => {
        const responseTime = toTimestamp(
            response?.createdAt
        );

        if (
            responseTime !== null &&
            responseTime > newestTime
        ) {
            newestTime = responseTime;
            newestIndex = index;
        }
    });

    return newestIndex !== -1
        ? newestIndex
        : responses.length - 1;
}

/* =========================================================
   API
========================================================= */

async function getBookingInfo(bookingId, token) {
    if (!bookingId) return null;

    const response = await apiClient.get(
        `/api/bookings/${encodeURIComponent(bookingId)}`,
        {
            headers: authHeaders(token),
        }
    );

    return unwrapData(response);
}

async function getServiceInfoById(serviceId, token) {
    if (!serviceId) return null;

    // Giữ nguyên endpoint của file hiện tại.
    const response = await apiClient.get(
        `/api/services/${encodeURIComponent(serviceId)}`,
        {
            headers: authHeaders(token),
        }
    );

    return unwrapData(response);
}

/* =========================================================
   SMALL COMPONENTS
========================================================= */

function StatusBadge({ status }) {
    return (
        <span
            className={`
                inline-flex shrink-0 items-center
                rounded-full px-2.5 py-1
                text-[11px] font-bold
                ${getStatusStyles(status)}
            `}
        >
            {statusLabels[status] || status || "-"}
        </span>
    );
}

function ServiceImage({ src, name }) {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    return (
        <div
            className="
                flex h-[68px] w-[68px]
                shrink-0 items-center justify-center
                overflow-hidden rounded-xl bg-slate-100
            "
        >
            {src && !failed ? (
                <img
                    src={src}
                    alt={name}
                    className="h-full w-full object-cover"
                    onError={() => setFailed(true)}
                />
            ) : (
                <ShoppingBag
                    size={24}
                    className="text-slate-300"
                />
            )}
        </div>
    );
}

function SectionHeading({ icon: Icon, children, count }) {
    return (
        <div className="flex items-center gap-2">
            <span
                className="
                    flex h-7 w-7 shrink-0
                    items-center justify-center
                    rounded-lg bg-[#EDF2FA]
                    text-[#2F416D]
                "
            >
                <Icon size={14} />
            </span>

            <h3 className="text-[12px] font-extrabold text-[#253654]">
                {children}
            </h3>

            {count !== undefined && (
                <span className="text-[11px] text-slate-400">
                    ({count})
                </span>
            )}
        </div>
    );
}

/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function ComplaintDetailModal({
    complaintId,
    onClose,
    serviceInfo = null,
    focusNotification = null,
}) {
    const [loading, setLoading] = useState(true);
    const [complaint, setComplaint] = useState(null);

    const [booking, setBooking] = useState(null);
    const [serviceDetail, setServiceDetail] = useState(null);

    const [error, setError] = useState("");

    const [cancelling, setCancelling] = useState(false);
    const [cancelError, setCancelError] = useState("");

    const [previewImage, setPreviewImage] = useState(null);
    const [confirmCancel, setConfirmCancel] = useState(false);

    /* =====================================================
       SCROLL / HIGHLIGHT REFS
    ===================================================== */

    const contentScrollRef = useRef(null);
    const informationRef = useRef(null);
    const statusRef = useRef(null);
    const responsesRef = useRef(null);

    const responseRefs = useRef(new Map());

    const highlightTimeoutRef = useRef(null);
    const focusTimeoutRef = useRef(null);

    const lastFocusKeyRef = useRef(null);

    const [highlightTarget, setHighlightTarget] =
        useState(null);

    /* =====================================================
       LOAD DATA
    ===================================================== */

    const loadComplaint = useCallback(async () => {
        if (!complaintId) return;

        try {
            setLoading(true);
            setError("");

            setBooking(null);
            setServiceDetail(null);

            const token = localStorage.getItem("token");

            const response = await getComplaintDetail(
                token,
                complaintId
            );

            const complaintData = unwrapData(response);

            if (!complaintData) {
                throw new Error(
                    "Không tìm thấy thông tin khiếu nại."
                );
            }

            setComplaint(complaintData);

            if (complaintData.bookingId) {
                let bookingData = null;

                try {
                    bookingData = await getBookingInfo(
                        complaintData.bookingId,
                        token
                    );

                    setBooking(bookingData);
                } catch (bookingError) {
                    console.warn(
                        "Không thể tải Booking:",
                        bookingError
                    );
                }

                const serviceId =
                    bookingData?.serviceId ||
                    complaintData?.serviceId ||
                    null;

                if (serviceId) {
                    try {
                        const serviceData =
                            await getServiceInfoById(
                                serviceId,
                                token
                            );

                        setServiceDetail(serviceData);
                    } catch (serviceError) {
                        console.warn(
                            "Không thể tải Service:",
                            serviceError
                        );
                    }
                }
            }
        } catch (err) {
            console.error(
                "LOAD COMPLAINT ERROR:",
                err
            );

            setComplaint(null);

            setError(
                getErrorMessage(
                    err,
                    "Không thể tải thông tin khiếu nại."
                )
            );
        } finally {
            setLoading(false);
        }
    }, [complaintId]);

    useEffect(() => {
        loadComplaint();
    }, [loadComplaint]);

    /* =====================================================
       RESET WHEN COMPLAINT CHANGES
    ===================================================== */

    useEffect(() => {
        lastFocusKeyRef.current = null;

        responseRefs.current.clear();

        setHighlightTarget(null);

        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }

        if (focusTimeoutRef.current) {
            clearTimeout(focusTimeoutRef.current);
        }
    }, [complaintId]);

    /* =====================================================
       AUTO SCROLL TO NOTIFICATION

       Chỉ cuộn bên trong modal.
       Không cuộn cả trang web.
    ===================================================== */

    useEffect(() => {
        if (
            loading ||
            !complaint ||
            !focusNotification
        ) {
            return;
        }

        const actualNotification =
            getActualNotification(focusNotification);

        const focusType = getFocusTarget(
            actualNotification
        );

        if (!focusType) {
            console.warn(
                "Không nhận diện được loại thông báo:",
                actualNotification
            );
            return;
        }

        const notificationKey = [
            complaintId,
            actualNotification?.notificationId ?? "",
            getNotificationType(actualNotification),
            getNotificationResponseId(
                actualNotification
            ) ?? "",
            getNotificationTime(actualNotification) ?? "",
        ].join("|");

        if (
            lastFocusKeyRef.current ===
            notificationKey
        ) {
            return;
        }

        const scrollContainer =
            contentScrollRef.current;

        if (!scrollContainer) return;

        const responses = Array.isArray(
            complaint.responses
        )
            ? complaint.responses.filter(Boolean)
            : [];

        let targetElement = null;
        let targetKey = null;

        if (focusType === "information") {
            targetElement = informationRef.current;
            targetKey = "information";
        }

        if (focusType === "status") {
            targetElement = statusRef.current;
            targetKey = "status";
        }

        if (focusType === "response") {
            const index = findFocusedResponseIndex(
                responses,
                actualNotification
            );

            if (index >= 0) {
                targetElement =
                    responseRefs.current.get(index);

                targetKey = `response-${index}`;
            }

            if (!targetElement) {
                targetElement = responsesRef.current;
                targetKey = "responses";
            }
        }

        if (!targetElement) return;

        lastFocusKeyRef.current = notificationKey;

        if (focusTimeoutRef.current) {
            clearTimeout(focusTimeoutRef.current);
        }

        if (highlightTimeoutRef.current) {
            clearTimeout(highlightTimeoutRef.current);
        }

        // Tô sáng ngay.
        setHighlightTarget(targetKey);

        // Chờ DOM, kích thước modal và ảnh được bố trí.
        focusTimeoutRef.current = setTimeout(() => {
            const container =
                contentScrollRef.current;

            if (!container || !targetElement.isConnected) {
                return;
            }

            // Tính tọa độ theo chính vùng cuộn modal.
            const containerRect =
                container.getBoundingClientRect();

            const targetRect =
                targetElement.getBoundingClientRect();

            const targetTop =
                container.scrollTop +
                targetRect.top -
                containerRect.top;

            const maxScrollTop = Math.max(
                0,
                container.scrollHeight -
                    container.clientHeight
            );

            // Canh nội dung nổi bật vào khoảng giữa
            // vùng xem khi có đủ không gian cuộn.
            const preferredTop =
                targetTop -
                Math.max(
                    16,
                    (container.clientHeight -
                        targetRect.height) / 2
                );

            const nextScrollTop = Math.max(
                0,
                Math.min(
                    preferredTop,
                    maxScrollTop
                )
            );

            container.scrollTo({
                top: nextScrollTop,
                behavior: "smooth",
            });

            console.log(
                "COMPLAINT AUTO FOCUS:",
                {
                    focusType,
                    targetKey,
                    nextScrollTop,
                    maxScrollTop,
                    responseCount: responses.length,
                }
            );

            focusTimeoutRef.current = null;
        }, 120);

        highlightTimeoutRef.current = setTimeout(() => {
            setHighlightTarget(null);
            highlightTimeoutRef.current = null;
        }, HIGHLIGHT_DURATION);

        return () => {
            if (focusTimeoutRef.current) {
                clearTimeout(focusTimeoutRef.current);
                focusTimeoutRef.current = null;
            }

            if (highlightTimeoutRef.current) {
                clearTimeout(highlightTimeoutRef.current);
                highlightTimeoutRef.current = null;
            }
        };
    }, [
        loading,
        complaint,
        complaintId,
        focusNotification,
    ]);

    /* =====================================================
       CANCEL COMPLAINT
    ===================================================== */

    const handleCancelComplaint = async () => {
        if (!complaint?.complaintId || cancelling) {
            return;
        }

        try {
            setCancelling(true);
            setCancelError("");

            const token = localStorage.getItem("token");

            await cancelComplaint(
                token,
                complaint.complaintId
            );

            setConfirmCancel(false);

            await loadComplaint();
        } catch (err) {
            console.error(
                "CANCEL COMPLAINT ERROR:",
                err
            );

            setCancelError(
                getErrorMessage(
                    err,
                    "Hủy khiếu nại thất bại."
                )
            );

            setConfirmCancel(false);
        } finally {
            setCancelling(false);
        }
    };

    /* =====================================================
       ESC KEY
    ===================================================== */

    useEffect(() => {
        if (!complaintId) return;

        const handleKeyDown = (event) => {
            if (event.key !== "Escape") return;

            if (previewImage) {
                setPreviewImage(null);
                return;
            }

            if (confirmCancel) {
                setConfirmCancel(false);
                return;
            }

            onClose?.();
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [
        complaintId,
        previewImage,
        confirmCancel,
        onClose,
    ]);

    /* =====================================================
       CLEANUP
    ===================================================== */

    useEffect(() => {
        return () => {
            if (focusTimeoutRef.current) {
                clearTimeout(focusTimeoutRef.current);
            }

            if (highlightTimeoutRef.current) {
                clearTimeout(
                    highlightTimeoutRef.current
                );
            }
        };
    }, []);

    /* =====================================================
       DISPLAY DATA
    ===================================================== */

    const serviceName = firstValue(
        serviceInfo?.serviceName,
        booking?.serviceName,
        serviceDetail?.serviceName,
        serviceDetail?.name,
        complaint?.serviceName,
        "Dịch vụ đã đặt"
    );

    const packageName = firstValue(
        serviceInfo?.packageName,
        booking?.packageName,
        serviceDetail?.packageName,
        complaint?.packageName
    );

    const imagePath = firstValue(
        extractImagePath(serviceInfo),
        extractImagePath(booking),
        extractImagePath(serviceDetail),
        extractImagePath(complaint)
    );

    const imageUrl = resolveImageUrl(imagePath);

    const evidences = Array.isArray(
        complaint?.evidences
    )
        ? complaint.evidences.filter(Boolean)
        : [];

    const responses = Array.isArray(
        complaint?.responses
    )
        ? complaint.responses.filter(Boolean)
        : [];

    const canCancel =
        complaint?.status === "PENDING";

    if (!complaintId) return null;

    /* =====================================================
       RENDER
    ===================================================== */

    return (
        <div
            className="
                fixed inset-0 z-[9999]
                flex items-center justify-center
                bg-slate-950/45
                px-3 py-3
                backdrop-blur-[2px]
            "
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Chi tiết khiếu nại"
                className="
                    flex w-full max-w-[650px]
                    max-h-[88vh] flex-col
                    overflow-hidden
                    rounded-[18px]
                    bg-white shadow-2xl
                "
            >
                {/* HEADER */}

                <div
                    className="
                        flex shrink-0 items-center
                        justify-between gap-3
                        border-b border-slate-100
                        px-5 py-3.5
                    "
                >
                    <div className="min-w-0">
                        <h2
                            className="
                                text-[15px] font-extrabold
                                text-[#253654]
                            "
                        >
                            Chi tiết khiếu nại
                        </h2>

                        <p className="mt-0.5 text-[11px] text-slate-400">
                            Mã khiếu nại #{complaintId}

                            {complaint?.bookingId && (
                                <>
                                    <span className="mx-1.5">•</span>
                                    Đơn hàng #{complaint.bookingId}
                                </>
                            )}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng"
                        className="
                            flex h-8 w-8
                            items-center justify-center
                            rounded-full
                            text-slate-400
                            hover:bg-slate-100
                            hover:text-slate-700
                        "
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* LOADING / ERROR */}

                {loading ? (
                    <div
                        className="
                            flex min-h-[240px]
                            flex-col items-center
                            justify-center gap-2
                        "
                    >
                        <LoaderCircle
                            size={25}
                            className="animate-spin text-[#2F416D]"
                        />

                        <span className="text-[12px] text-slate-500">
                            Đang tải thông tin khiếu nại...
                        </span>
                    </div>
                ) : error || !complaint ? (
                    <div
                        className="
                            flex min-h-[220px]
                            flex-col items-center
                            justify-center gap-3
                            px-5 text-center
                        "
                    >
                        <AlertCircle
                            size={28}
                            className="text-rose-400"
                        />

                        <p className="text-[12px] text-slate-600">
                            {error ||
                                "Không tìm thấy khiếu nại."}
                        </p>

                        <button
                            type="button"
                            onClick={loadComplaint}
                            className="
                                rounded-lg bg-[#2F416D]
                                px-4 py-2
                                text-[12px]
                                font-semibold text-white
                            "
                        >
                            Thử lại
                        </button>
                    </div>
                ) : (
                    <>
                        {/* SCROLLABLE CONTENT */}

                        <div
                            ref={contentScrollRef}
                            className="
                                min-h-0 flex-1
                                space-y-3.5
                                overflow-y-auto
                                px-5 py-4
                                overscroll-contain
                                [scrollbar-width:thin]
                            "
                        >
                            {/* SERVICE CARD */}

                            <div
                                className="
                                    flex items-center gap-3
                                    rounded-xl
                                    border border-[#E8EDF5]
                                    bg-[#F8FAFD]
                                    p-2.5
                                "
                            >
                                <ServiceImage
                                    src={imageUrl}
                                    name={serviceName}
                                />

                                <div className="min-w-0 flex-1">
                                    <h3
                                        className="
                                            line-clamp-2
                                            text-[13px] font-extrabold
                                            leading-[1.5]
                                            text-[#2F416D]
                                        "
                                    >
                                        {serviceName}
                                    </h3>

                                    {packageName && (
                                        <p
                                            className="
                                                mt-0.5 text-[11px]
                                                leading-[1.5]
                                                text-slate-500
                                            "
                                        >
                                            {packageName}
                                        </p>
                                    )}

                                    <p
                                        className="
                                            mt-1 text-[11px]
                                            text-slate-400
                                        "
                                    >
                                        <ShoppingBag
                                            size={12}
                                            className="mr-1 inline"
                                        />

                                        Đơn hàng #
                                        {complaint.bookingId || "-"}
                                    </p>
                                </div>
                            </div>

                            {/* STATUS */}

                            <div
                                ref={statusRef}
                                className={`
                                    flex items-center
                                    justify-between gap-3
                                    rounded-lg border
                                    px-2.5 py-2
                                    transition-colors duration-700
                                    ${
                                        highlightTarget === "status"
                                            ? "border-[#9AB8EE] bg-[#EAF2FF]"
                                            : "border-transparent bg-transparent"
                                    }
                                `}
                            >
                                <span
                                    className="
                                        text-[12px] font-semibold
                                        text-slate-700
                                    "
                                >
                                    Trạng thái khiếu nại
                                </span>

                                <StatusBadge
                                    status={complaint.status}
                                />
                            </div>

                            <div className="h-px bg-slate-100" />

                            {/* COMPLAINT INFORMATION */}

                            <section
                                ref={informationRef}
                                className={`
                                    space-y-2.5 rounded-lg
                                    border px-2.5 py-2.5
                                    transition-colors duration-700
                                    ${
                                        highlightTarget === "information"
                                            ? "border-[#9AB8EE] bg-[#EAF2FF]"
                                            : "border-transparent bg-transparent"
                                    }
                                `}
                            >
                                <SectionHeading icon={FileText}>
                                    Thông tin khiếu nại
                                </SectionHeading>

                                <div className="space-y-1.5">
                                    <p
                                        className="
                                            break-words
                                            text-[12px]
                                            leading-[1.75]
                                            text-slate-700
                                        "
                                    >
                                        <span
                                            className="
                                                mr-1 font-bold
                                                text-slate-800
                                            "
                                        >
                                            Tiêu đề:
                                        </span>

                                        {complaint.title || "-"}
                                    </p>

                                    <p
                                        className="
                                            whitespace-pre-wrap
                                            break-words
                                            text-[12px]
                                            leading-[1.75]
                                            text-slate-700
                                        "
                                    >
                                        <span
                                            className="
                                                mr-1 font-bold
                                                text-slate-800
                                            "
                                        >
                                            Nội dung:
                                        </span>

                                        {complaint.description || "-"}
                                    </p>
                                </div>

                                <div
                                    className="
                                        flex flex-wrap
                                        items-center
                                        gap-x-4 gap-y-1.5
                                        pt-1 text-[11px]
                                        text-slate-500
                                    "
                                >
                                    <span>
                                        <span className="font-semibold text-slate-600">
                                            Loại:
                                        </span>{" "}

                                        {complaintTypeLabels[
                                            complaint.complaintType
                                        ] ||
                                            complaint.complaintType ||
                                            "-"}
                                    </span>

                                    <span>
                                        <span className="font-semibold text-slate-600">
                                            Ưu tiên:
                                        </span>{" "}

                                        <span
                                            className={getPriorityStyles(
                                                complaint.priority
                                            )}
                                        >
                                            {priorityLabels[
                                                complaint.priority
                                            ] ||
                                                complaint.priority ||
                                                "-"}
                                        </span>
                                    </span>

                                    <span className="inline-flex items-center gap-1">
                                        <CalendarDays size={12} />

                                        {formatDate(
                                            complaint.createdAt
                                        )}
                                    </span>
                                </div>
                            </section>

                            <div className="h-px bg-slate-100" />

                            {/* EVIDENCES */}

                            <section className="space-y-2.5">
                                <SectionHeading
                                    icon={ImageIcon}
                                    count={evidences.length}
                                >
                                    Hình ảnh minh chứng
                                </SectionHeading>

                                {evidences.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {evidences.map(
                                            (evidence, index) => {
                                                const evidenceUrl =
                                                    resolveImageUrl(
                                                        evidence.fileUrl
                                                    );

                                                return (
                                                    <button
                                                        key={
                                                            evidence.evidenceId ??
                                                            index
                                                        }
                                                        type="button"
                                                        disabled={!evidenceUrl}
                                                        onClick={() =>
                                                            evidenceUrl &&
                                                            setPreviewImage(
                                                                evidenceUrl
                                                            )
                                                        }
                                                        className="
                                                            relative
                                                            h-[72px] w-[72px]
                                                            overflow-hidden
                                                            rounded-lg
                                                            border border-slate-200
                                                            bg-slate-50
                                                            hover:border-[#2F416D]
                                                            disabled:cursor-default
                                                        "
                                                    >
                                                        {evidenceUrl ? (
                                                            <img
                                                                src={evidenceUrl}
                                                                alt={`Minh chứng ${index + 1}`}
                                                                className="
                                                                    h-full w-full
                                                                    object-cover
                                                                "
                                                            />
                                                        ) : (
                                                            <ImageIcon
                                                                size={18}
                                                                className="
                                                                    mx-auto
                                                                    text-slate-300
                                                                "
                                                            />
                                                        )}
                                                    </button>
                                                );
                                            }
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-[11px] text-slate-400">
                                        Chưa có ảnh minh chứng được tải lên.
                                    </p>
                                )}
                            </section>

                            <div className="h-px bg-slate-100" />

                            {/* RESPONSES */}

                            <section
                                ref={responsesRef}
                                className={`
                                    space-y-2.5 rounded-lg
                                    transition-colors duration-700
                                    ${
                                        highlightTarget === "responses"
                                            ? "bg-[#EAF2FF] px-2 py-2"
                                            : ""
                                    }
                                `}
                            >
                                <SectionHeading
                                    icon={MessageSquareText}
                                    count={responses.length}
                                >
                                    Phản hồi từ hệ thống/đối tác
                                </SectionHeading>

                                {responses.length > 0 ? (
                                    <div className="space-y-2">
                                        {responses.map(
                                            (response, index) => {
                                                const highlighted =
                                                    highlightTarget ===
                                                    `response-${index}`;

                                                return (
                                                    <div
                                                        key={
                                                            response.responseId ??
                                                            index
                                                        }
                                                        ref={(element) => {
                                                            if (element) {
                                                                responseRefs.current.set(
                                                                    index,
                                                                    element
                                                                );
                                                            } else {
                                                                responseRefs.current.delete(
                                                                    index
                                                                );
                                                            }
                                                        }}
                                                        className={`
                                                            rounded-lg
                                                            border px-3 py-2.5
                                                            transition-colors
                                                            duration-700
                                                            ${
                                                                highlighted
                                                                    ? "border-[#9AB8EE] bg-[#EAF2FF]"
                                                                    : "border-transparent bg-slate-50"
                                                            }
                                                        `}
                                                    >
                                                        <div
                                                            className="
                                                                flex flex-wrap
                                                                items-center
                                                                justify-between
                                                                gap-2
                                                            "
                                                        >
                                                            <span
                                                                className="
                                                                    text-[11px]
                                                                    font-bold
                                                                    text-slate-800
                                                                "
                                                            >
                                                                {responderRoleLabels[
                                                                    response.responderRole
                                                                ] ||
                                                                    response.responderRole ||
                                                                    "Người phản hồi"}
                                                            </span>

                                                            <span
                                                                className="
                                                                    text-[10px]
                                                                    text-slate-400
                                                                "
                                                            >
                                                                {formatDate(
                                                                    response.createdAt
                                                                )}
                                                            </span>
                                                        </div>

                                                        <p
                                                            className="
                                                                mt-1
                                                                whitespace-pre-wrap
                                                                break-words
                                                                text-[12px]
                                                                leading-[1.65]
                                                                text-slate-600
                                                            "
                                                        >
                                                            {response.message ||
                                                                "-"}
                                                        </p>
                                                    </div>
                                                );
                                            }
                                        )}
                                    </div>
                                ) : (
                                    <p className="text-[11px] text-slate-400">
                                        Chưa có phản hồi nào.
                                    </p>
                                )}
                            </section>

                            {/* CANCEL ERROR */}

                            {cancelError && (
                                <div
                                    className="
                                        rounded-lg bg-rose-50
                                        px-3 py-2
                                        text-[11px]
                                        text-rose-700
                                    "
                                >
                                    {cancelError}
                                </div>
                            )}
                        </div>

                        {/* FOOTER */}

                        <div
                            className="
                                flex shrink-0 items-center
                                justify-end gap-2
                                border-t border-slate-100
                                bg-white
                                px-5 py-3
                            "
                        >
                            {canCancel && (
                                <button
                                    type="button"
                                    disabled={cancelling}
                                    onClick={() => {
                                        setCancelError("");
                                        setConfirmCancel(true);
                                    }}
                                    className="
                                        inline-flex items-center
                                        justify-center gap-1.5
                                        rounded-lg
                                        border border-rose-200
                                        bg-white
                                        px-3.5 py-2
                                        text-[12px] font-semibold
                                        text-rose-600
                                        hover:bg-rose-50
                                        disabled:opacity-50
                                    "
                                >
                                    <X size={14} />

                                    {cancelling
                                        ? "Đang hủy..."
                                        : "Hủy khiếu nại"}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={onClose}
                                className="
                                    rounded-lg bg-[#2F416D]
                                    px-5 py-2
                                    text-[12px]
                                    font-semibold text-white
                                    hover:bg-[#243657]
                                "
                            >
                                Đóng
                            </button>
                        </div>
                    </>
                )}
            </div>

            {/* IMAGE PREVIEW */}

            {previewImage && (
                <div
                    className="
                        fixed inset-0 z-[10001]
                        flex items-center justify-center
                        bg-slate-950/85 p-5
                    "
                    onClick={() => setPreviewImage(null)}
                >
                    <button
                        type="button"
                        onClick={() => setPreviewImage(null)}
                        className="
                            absolute right-5 top-5
                            flex h-9 w-9
                            items-center justify-center
                            rounded-full
                            bg-white/15 text-white
                        "
                        aria-label="Đóng ảnh"
                    >
                        <X size={20} />
                    </button>

                    <img
                        src={previewImage}
                        alt="Ảnh minh chứng"
                        className="
                            max-h-[85vh] max-w-[94vw]
                            rounded-lg object-contain
                        "
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    />
                </div>
            )}

            {/* CANCEL CONFIRMATION */}

            {confirmCancel && (
                <div
                    className="
                        fixed inset-0 z-[10002]
                        flex items-center justify-center
                        bg-slate-950/50 px-4
                    "
                >
                    <div
                        className="
                            w-full max-w-[380px]
                            rounded-2xl bg-white
                            p-5 shadow-2xl
                        "
                    >
                        <h3 className="text-[14px] font-bold text-slate-800">
                            Xác nhận hủy khiếu nại
                        </h3>

                        <p
                            className="
                                mt-2 text-[12px]
                                leading-relaxed text-slate-500
                            "
                        >
                            Bạn có chắc chắn muốn hủy khiếu nại này không?
                        </p>

                        <div className="mt-4 flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={cancelling}
                                onClick={() =>
                                    setConfirmCancel(false)
                                }
                                className="
                                    rounded-lg
                                    border border-slate-200
                                    px-4 py-2
                                    text-[12px]
                                    font-semibold text-slate-600
                                    hover:bg-slate-50
                                "
                            >
                                Quay lại
                            </button>

                            <button
                                type="button"
                                disabled={cancelling}
                                onClick={handleCancelComplaint}
                                className="
                                    inline-flex items-center gap-2
                                    rounded-lg bg-rose-600
                                    px-4 py-2
                                    text-[12px]
                                    font-semibold text-white
                                    hover:bg-rose-700
                                    disabled:opacity-50
                                "
                            >
                                {cancelling && (
                                    <LoaderCircle
                                        size={13}
                                        className="animate-spin"
                                    />
                                )}

                                {cancelling
                                    ? "Đang hủy..."
                                    : "Xác nhận hủy"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
