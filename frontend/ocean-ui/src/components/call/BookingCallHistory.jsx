import {
    Clock3,
    Phone,
    PhoneCall,
    PhoneIncoming,
    PhoneMissed,
    PhoneOff,
    RefreshCcw,
    History,
    X,
} from "lucide-react";
import { createPortal } from "react-dom";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    getBookingCallHistory,
} from "../../api/CallApi";

const REFRESH_INTERVAL_MS = 3000;

const STATUS_CONFIG = {
    RINGING: {
        label: "Đang đổ chuông",
        icon: PhoneCall,
        className:
            "border-blue-200 bg-blue-50 text-blue-700",
    },

    ACCEPTED: {
        label: "Đang gọi",
        icon: PhoneCall,
        className:
            "border-emerald-200 bg-emerald-50 text-emerald-700",
    },

    ENDED: {
        label: "Đã kết thúc",
        icon: Phone,
        className:
            "border-slate-200 bg-slate-100 text-slate-700",
    },

    MISSED: {
        label: "Cuộc gọi nhỡ",
        icon: PhoneMissed,
        className:
            "border-rose-200 bg-rose-50 text-rose-700",
    },

    REJECTED: {
        label: "Đã từ chối",
        icon: PhoneOff,
        className:
            "border-orange-200 bg-orange-50 text-orange-700",
    },

    CANCELLED: {
        label: "Đã hủy",
        icon: PhoneOff,
        className:
            "border-slate-200 bg-slate-50 text-slate-600",
    },
};

const normalizeId = (value) => {
    if (value == null || value === "") {
        return null;
    }

    const numberValue = Number(value);

    return Number.isSafeInteger(numberValue) &&
        numberValue > 0
        ? numberValue
        : null;
};

const formatDateTime = (value) => {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }
    );
};

const formatDuration = (value) => {
    const totalSeconds = Math.max(
        0,
        Number(value) || 0
    );

    const hours = Math.floor(
        totalSeconds / 3600
    );

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds =
        totalSeconds % 60;

    if (hours > 0) {
        return (
            `${hours} giờ `
            + `${minutes} phút `
            + `${seconds} giây`
        );
    }

    if (minutes > 0) {
        return (
            `${minutes} phút `
            + `${seconds} giây`
        );
    }

    return `${seconds} giây`;
};

const sortNewestFirst = (data) => {
    if (!Array.isArray(data)) {
        return [];
    }

    return [...data].sort(
        (first, second) => {
            const firstTime = new Date(
                first?.startedAt
                || first?.createdAt
                || 0
            ).getTime();

            const secondTime = new Date(
                second?.startedAt
                || second?.createdAt
                || 0
            ).getTime();

            return secondTime - firstTime;
        }
    );
};

export default function BookingCallHistory({
    bookingId,
    className = "",
    compact = false,
    viewerId = null,
}) {
    const [historyOpen, setHistoryOpen] =
        useState(false);

    const [hasLoaded, setHasLoaded] =
        useState(false);
    const [calls, setCalls] =
        useState([]);

    const [loading, setLoading] =
        useState(false);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    /*
     * Ngăn interval và nút "Làm mới"
     * gọi API chồng lên nhau.
     */
    const requestRunningRef =
        useRef(false);

    const currentUserId = useMemo(() => {
        const possibleIds = [
            viewerId,
            localStorage.getItem("authId"),
            localStorage.getItem("userId"),
            localStorage.getItem("staffUserId"),
        ];

        for (const value of possibleIds) {
            const id = normalizeId(value);

            if (id !== null) {
                return id;
            }
        }

        return null;
    }, [viewerId]);

    const loadHistory =
        useCallback(
            async ({
                showLoading = false,
                showRefreshing = false,
            } = {}) => {
                if (!bookingId) {
                    setCalls([]);
                    setError("");
                    return;
                }

                if (
                    requestRunningRef.current
                ) {
                    return;
                }

                try {
                    requestRunningRef.current =
                        true;

                    if (showLoading) {
                        setLoading(true);
                    }

                    if (showRefreshing) {
                        setRefreshing(true);
                    }

                    const data =
                        await getBookingCallHistory(
                            bookingId
                        );

                    setCalls(
                        sortNewestFirst(data)
                    );
                    setHasLoaded(true);
                    setError("");
                } catch (requestError) {
                    console.error(
                        "LOAD CALL HISTORY ERROR",
                        requestError
                    );

                    /*
                     * Giữ danh sách cũ nếu polling lỗi tạm thời.
                     * Chỉ hiện lỗi rõ khi chưa có dữ liệu.
                     */
                    setCalls((currentCalls) => {
                        if (
                            currentCalls.length === 0
                        ) {
                            setError(
                                requestError
                                    ?.response
                                    ?.data
                                    ?.message
                                || requestError
                                    ?.response
                                    ?.data
                                    ?.error
                                || requestError
                                    ?.message
                                || "Không thể tải lịch sử cuộc gọi."
                            );
                        }

                        return currentCalls;
                    });
                } finally {
                    requestRunningRef.current =
                        false;

                    if (showLoading) {
                        setLoading(false);
                    }

                    if (showRefreshing) {
                        setRefreshing(false);
                    }
                }
            },
            [bookingId]
        );

    /*
     * Tải lần đầu khi mở component
     * hoặc khi bookingId thay đổi.
     */
    useEffect(() => {
        loadHistory({
            showLoading: true,
        });
    }, [loadHistory]);

    /*
     * Luôn tải lại mỗi 3 giây.
     * Không phụ thuộc việc đã có cuộc gọi đang hoạt động hay chưa.
     * Nhờ vậy cuộc gọi mới tự xuất hiện mà không cần tải lại trang.
     */
    useEffect(() => {
        if (!bookingId) {
            return undefined;
        }

        const intervalId =
            window.setInterval(() => {
                if (
                    document.visibilityState
                    !== "visible"
                ) {
                    return;
                }

                loadHistory();
            }, REFRESH_INTERVAL_MS);

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        bookingId,
        loadHistory,
    ]);

    /*
     * Khi quay lại tab hoặc cửa sổ,
     * tải lịch sử ngay, không chờ thêm 3 giây.
     */
    useEffect(() => {
        if (!bookingId) {
            return undefined;
        }

        const handleRefreshHistory =
            () => {
                if (
                    document.visibilityState
                    === "visible"
                ) {
                    loadHistory();
                }
            };

        window.addEventListener(
            "focus",
            handleRefreshHistory
        );

        document.addEventListener(
            "visibilitychange",
            handleRefreshHistory
        );

        return () => {
            window.removeEventListener(
                "focus",
                handleRefreshHistory
            );

            document.removeEventListener(
                "visibilitychange",
                handleRefreshHistory
            );
        };
    }, [
        bookingId,
        loadHistory,
    ]);

    /*
     * Cho phép CallContext/CallModal yêu cầu
     * làm mới ngay sau khi kết thúc,
     * hủy hoặc từ chối cuộc gọi.
     */
    useEffect(() => {
        if (!bookingId) {
            return undefined;
        }

        const handleCallHistoryChanged =
            (event) => {
                const changedBookingId =
                    Number(
                        event?.detail
                            ?.bookingId
                    );

                if (
                    Number(bookingId)
                    !== changedBookingId
                ) {
                    return;
                }

                loadHistory();
            };

        window.addEventListener(
            "booking-call-history-changed",
            handleCallHistoryChanged
        );

        return () => {
            window.removeEventListener(
                "booking-call-history-changed",
                handleCallHistoryChanged
            );
        };
    }, [
        bookingId,
        loadHistory,
    ]);

    const totalCalls = calls.length;

    const missedCalls = useMemo(() => {
        if (currentUserId === null) {
            return null;
        }

        return calls.filter((call) => {
            const status = String(
                call?.status || ""
            ).toUpperCase();

            return (
                status === "MISSED" &&
                normalizeId(call?.receiverId) === currentUserId
            );
        }).length;

    }, [calls, currentUserId]);

    useEffect(() => {
    if (!historyOpen) return;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
        if (event.key === "Escape") {
            setHistoryOpen(false);
        }
    };

    document.addEventListener(
        "keydown",
        handleKeyDown
    );

    return () => {
        document.body.style.overflow =
            previousOverflow;

        document.removeEventListener(
            "keydown",
            handleKeyDown
        );

        previousFocus?.focus?.();
    };
}, [historyOpen]);

    const getDirection = (call) => {
        const callerId =
            normalizeId(
                call?.callerId
            );

        const receiverId =
            normalizeId(
                call?.receiverId
            );

        if (
            currentUserId !== null
            && callerId === currentUserId
        ) {
            return {
                label: "Cuộc gọi đi",
                icon: PhoneCall,
            };
        }

        if (
            currentUserId !== null
            && receiverId === currentUserId
        ) {
            return {
                label: "Cuộc gọi đến",
                icon: PhoneIncoming,
            };
        }

        return {
            label: "Cuộc gọi",
            icon: Phone,
        };
    };

    const historyContent = (
        <section
            className={`
                flex min-w-0
                flex-col overflow-hidden
                rounded-lg border
                border-[#CBD9E6]
                bg-white shadow-sm
                ${compact ? "h-full border-0 shadow-none" : className}
            `}
        >
            <div
                className="
                    flex h-[56px]
                    shrink-0 items-center
                    justify-between gap-3
                    border-b border-[#CBD9E6]
                    bg-white
                    px-4
                "
            >
                <div
                    className="
                        flex min-w-0
                        items-center gap-2
                    "
                >
                    <div
                        className="
                            flex h-8 w-8
                            shrink-0 items-center
                            justify-center rounded-lg
                            bg-[#2F416D]/10
                            text-[#2F416D]
                        "
                    >
                        <Phone size={15} />
                    </div>

                    <div className="min-w-0">
                        <p
                            className="
                               truncate text-[13px]
                                font-bold text-[#2F416D]
                            "
                        >
                            Lịch sử cuộc gọi
                        </p>

                        <p
                            className="
                                truncate text-[10px]
                                text-[#587C8D]
                            "
                        >
                            Đơn #{bookingId}
                            {" • "}
                            {calls.length} cuộc gọi
                        </p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() =>
                        loadHistory({
                            showRefreshing: true,
                        })
                    }
                    disabled={
                        loading
                        || refreshing
                    }
                    className="
                        flex shrink-0 items-center
                        gap-1 rounded-lg border
                        border-[#CBD9E6]
                        bg-white px-2 py-1.5
                        text-[10px] font-bold
                        text-[#2F416D]
                        transition hover:bg-slate-50
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    <RefreshCcw
                        size={11}
                        className={
                            refreshing
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Làm mới
                </button>
            </div>

            <div
                className="
                    flex-1
                    overflow-y-auto
                    px-3 py-2
                "
            >
                {loading && (
                    <div
                        className="
                            flex min-h-[140px]
                            items-center justify-center
                            text-xs text-slate-500
                        "
                    >
                        <RefreshCcw
                            size={14}
                            className="
                                mr-2 animate-spin
                            "
                        />

                        Đang tải...
                    </div>
                )}

                {!loading
                    && error
                    && calls.length === 0 && (
                        <div
                            className="
                                rounded-lg border
                                border-rose-200
                                bg-rose-50 p-3
                                text-[11px]
                                text-rose-700
                            "
                        >
                            {error}
                        </div>
                    )}

                {!loading
                    && !error
                    && calls.length === 0 && (
                        <div
                            className="
                                flex min-h-[140px]
                                flex-col items-center
                                justify-center text-center
                            "
                        >
                            <div
                                className="
                                    flex h-9 w-9
                                    items-center justify-center
                                    rounded-full bg-slate-100
                                    text-slate-400
                                "
                            >
                                <Phone size={16} />
                            </div>

                            <p
                                className="
                                    mt-2 text-xs
                                    font-bold text-slate-600
                                "
                            >
                                Chưa có cuộc gọi
                            </p>
                        </div>
                    )}

                {!loading
                    && calls.length > 0 && (
                        <div className="space-y-1.5">
                            {calls.map(
                                (
                                    call,
                                    index
                                ) => {
                                    const status =
                                        String(
                                            call?.status
                                            || ""
                                        ).toUpperCase();

                                    const statusInfo =
                                        STATUS_CONFIG[
                                            status
                                        ] || {
                                            label:
                                                status
                                                || "Không xác định",
                                            icon: Phone,
                                            className:
                                                "border-slate-200 bg-slate-50 text-slate-600",
                                        };

                                    const direction =
                                        getDirection(
                                            call
                                        );

                                    const DirectionIcon =
                                        direction.icon;

                                    const StatusIcon =
                                        statusInfo.icon;

                                    return (
                                        <article
                                            key={
                                                call
                                                    ?.callSessionId
                                                || `${bookingId}-${index}`
                                            }
                                            className="
                                                rounded-lg border
                                                border-slate-200
                                                bg-white
                                                px-3 py-1.5
                                                transition
                                                hover:border-slate-300
                                                hover:shadow-sm
                                            "
                                        >
                                            <div
                                                className="
                                                    flex items-center
                                                    gap-2
                                                "
                                            >
                                                <div
                                                    className="
                                                        flex h-7 w-7
                                                        shrink-0 items-center
                                                        justify-center
                                                        rounded-full
                                                        bg-slate-100
                                                        text-[#2F416D]
                                                    "
                                                >
                                                    <DirectionIcon
                                                        size={12}
                                                    />
                                                </div>

                                                <div
                                                    className="
                                                        min-w-0
                                                        flex-1
                                                    "
                                                >
                                                    <div
                                                        className="
                                                            flex flex-wrap
                                                            items-center
                                                            gap-1.5
                                                        "
                                                    >
                                                        <p
                                                            className="
                                                                text-[11px]
                                                                font-extrabold
                                                                text-[#2F416D]
                                                            "
                                                        >
                                                            {
                                                                direction.label
                                                            }
                                                        </p>

                                                        <span
                                                            className={`
                                                                inline-flex
                                                                items-center
                                                                gap-1 rounded-full
                                                                border px-2
                                                                py-0.5 text-[9px]
                                                                font-bold
                                                                ${statusInfo.className}
                                                            `}
                                                        >
                                                            <StatusIcon
                                                                size={9}
                                                            />

                                                            {
                                                                statusInfo.label
                                                            }
                                                        </span>
                                                    </div>

                                                    {/*
                                                     * Không hiển thị:
                                                     * "Bạn gọi #..."
                                                     * "Người dùng #... gọi cho bạn"
                                                     */}

                                                    <div
                                                        className="
                                                            mt-0.5
                                                            flex flex-wrap
                                                            items-center
                                                            gap-x-3
                                                            gap-y-0.5
                                                            text-[10px]
                                                            text-slate-500
                                                        "
                                                    >
                                                        <span
                                                            className="
                                                                flex
                                                                items-center
                                                                gap-1
                                                            "
                                                        >
                                                            <Clock3
                                                                size={10}
                                                            />

                                                            {formatDateTime(
                                                                call
                                                                    ?.startedAt
                                                            )}
                                                        </span>

                                                        <span>
                                                            Thời lượng:{" "}

                                                            <strong
                                                                className="
                                                                    text-[#2F416D]
                                                                "
                                                            >
                                                                {formatDuration(
                                                                    call
                                                                        ?.durationSeconds
                                                                )}
                                                            </strong>
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                }
                            )}
                        </div>
                    )}
            </div>
        </section>
    );

        // Các trang khác vẫn sử dụng giao diện cũ.
    if (!compact) {
        return historyContent;
    }

    // Giao diện thu gọn dành cho trang chi tiết đơn.
    return (
        <>
            <button
                type="button"
                onClick={() => {
                    setHistoryOpen(true);
                    loadHistory();
                }}
                aria-haspopup="dialog"
                aria-expanded={historyOpen}
                title={
                    hasLoaded
                        ? `${totalCalls} cuộc gọi${
                            missedCalls > 0
                                ? ` · ${missedCalls} cuộc gọi nhỡ`
                                : ""
                        }`
                        : "Lịch sử cuộc gọi"
                }
                className="
                    flex h-10 min-h-10 max-h-10
                    w-full min-w-0
                    items-center justify-center gap-1.5
                    rounded-lg border border-[#DCE5F1]
                    bg-white px-2
                    text-[11px] font-bold text-[#2F416D]
                    transition-colors
                    hover:border-[#B8C8DE]
                    hover:bg-[#F4F7FC]
                "
            >
                <History
                    size={15}
                    className="shrink-0"
                />

                <span className="whitespace-nowrap">
                    Lịch sử
                </span>

                {hasLoaded && totalCalls > 0 && (
                    <span
                        className={`
                            inline-flex h-[17px] min-w-[17px]
                            shrink-0 items-center justify-center
                            rounded-full px-1
                            text-[9px] font-bold tabular-nums
                            ${missedCalls > 0
                                ? "bg-rose-600 text-white"
                                : "bg-[#EEF2F7] text-[#2F416D]"
                            }
                        `}
                    >
                        {missedCalls > 0
                            ? missedCalls > 99
                                ? "99+"
                                : missedCalls
                            : totalCalls > 99
                                ? "99+"
                                : totalCalls}
                    </span>
                )}
            </button>

            {/* MODAL LỊCH SỬ CUỘC GỌI */}

            {historyOpen && createPortal(
                <div
                    className="
                        fixed inset-0 z-[9999]
                        flex items-center justify-center
                        bg-black/40 p-4 backdrop-blur-sm
                    "
                    onClick={(event) => {
                        if (
                            event.target ===
                            event.currentTarget
                        ) {
                            setHistoryOpen(false);
                        }
                    }}
                >
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-label="Lịch sử cuộc gọi"
                        className="
                            flex w-full max-w-[480px]
                            max-h-[calc(100dvh-32px)]
                            flex-col overflow-hidden
                            rounded-2xl bg-white
                            shadow-2xl
                        "
                    >
                        {/* MODAL HEADER */}

                        <div className="
                            flex shrink-0 items-center
                            justify-between gap-3
                            border-b border-[#E8EEF6]
                            px-4 py-3
                        ">
                            <div className="
                                flex items-center gap-2.5
                            ">
                                <div className="
                                    flex h-9 w-9
                                    items-center justify-center
                                    rounded-xl bg-[#EAF0F9]
                                    text-[#2F416D]
                                ">
                                    <History size={19} />
                                </div>

                                <div>
                                    <h2 className="
                                        text-[14px] font-bold
                                        text-[#2F416D]
                                    ">
                                        Lịch sử cuộc gọi
                                    </h2>

                                    <p className="
                                        mt-0.5 text-[10px]
                                        text-[#8292AB]
                                    ">
                                        Đơn dịch vụ #{bookingId}
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                autoFocus
                                onClick={() =>
                                    setHistoryOpen(false)
                                }
                                aria-label="Đóng"
                                className="
                                    flex h-8 w-8
                                    items-center justify-center
                                    rounded-lg text-slate-500
                                    hover:bg-slate-100
                                "
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* THỐNG KÊ */}

                        <div className="
                            grid shrink-0 grid-cols-2
                            gap-2 px-4 pt-4 pb-2
                        ">
                            <div className="
                                rounded-xl bg-[#F4F7FC]
                                px-3 py-2.5
                            ">
                                <p className="
                                    text-[10px] text-[#71829E]
                                ">
                                    Tổng cuộc gọi
                                </p>

                                <p className="
                                    mt-1 text-xl font-bold
                                    tabular-nums text-[#2F416D]
                                ">
                                    {hasLoaded
                                        ? totalCalls
                                        : "—"}
                                </p>
                            </div>

                            <div className={`
                                rounded-xl px-3 py-2.5
                                ${missedCalls > 0
                                    ? "bg-rose-50"
                                    : "bg-[#F4F7FC]"}
                            `}>
                                <p className={`
                                    text-[10px]
                                    ${missedCalls > 0
                                        ? "text-rose-600"
                                        : "text-[#71829E]"}
                                `}>
                                    Cuộc gọi nhỡ đến bạn
                                </p>

                                <p className={`
                                    mt-1 text-xl font-bold
                                    tabular-nums
                                    ${missedCalls > 0
                                        ? "text-rose-600"
                                        : "text-[#2F416D]"}
                                `}>
                                    {hasLoaded &&
                                    missedCalls !== null
                                        ? missedCalls
                                        : "—"}
                                </p>
                            </div>
                        </div>

                        {/* DANH SÁCH CUỘC GỌI */}

                        <div className="
                            min-h-0 h-[300px]
                            max-h-[45dvh]
                            overflow-hidden
                            px-1
                        ">
                            {historyContent}
                        </div>

                        {/* FOOTER */}

                        <div className="
                            shrink-0 border-t
                            border-[#E8EEF6] p-3
                        ">
                            <button
                                type="button"
                                onClick={() =>
                                    setHistoryOpen(false)
                                }
                                className="
                                    flex h-9 w-full
                                    items-center justify-center
                                    rounded-lg bg-[#2F416D]
                                    text-[11px] font-bold
                                    text-white
                                    hover:bg-[#24365C]
                                "
                            >
                                Đóng
                            </button>
                        </div>
                    </section>
                </div>,
                document.body
            )}
        </>
    );
}