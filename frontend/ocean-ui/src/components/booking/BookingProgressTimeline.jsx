
import { useMemo, useState } from "react";
import {
    ArrowRight,
    Check,
    CheckCircle2,
    ChevronDown,
    Clock3,
    MapPin,
    Navigation,
    PhoneCall,
    Play,
    ShieldCheck,
    XCircle,
} from "lucide-react";

const BLUE = "#2F416D";

const PROGRESS_STEPS = [
    {
        key: "CONFIRMED",
        label: "Xác nhận",
        description: "Đơn được tiếp nhận",
        icon: ShieldCheck,
    },
    {
        key: "ON_THE_WAY",
        label: "Đang đến",
        description: "Nhân viên di chuyển",
        icon: Navigation,
    },
    {
        key: "ARRIVAL_CONFIRMING",
        label: "Đã đến",
        description: "Xác nhận gặp nhân viên",
        icon: MapPin,
    },
    {
        key: "IN_PROGRESS",
        label: "Thực hiện",
        description: "Dịch vụ được tiến hành",
        icon: Play,
    },
    {
        key: "COMPLETED",
        label: "Hoàn tất",
        description: "Dịch vụ hoàn thành",
        icon: CheckCircle2,
    },
];

const TERMINAL_STATUSES = new Set([
    "CANCELLED",
    "REJECTED",
    "BOOM",
]);

function normalize(value) {
    return String(value || "")
        .trim()
        .toUpperCase();
}

function getProgressIndex(status) {
    switch (normalize(status)) {
        case "PENDING":
            return 0;

        case "CONFIRMED":
        case "ASSIGNED":
            return 0;

        case "ON_THE_WAY":
            return 1;

        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
        case "START_WORK_CONFIRMING":
            return 2;

        case "IN_PROGRESS":
        case "COMPLETION_CONFIRMING":
            return 3;

        case "COMPLETED":
            return 4;

        default:
            return 0;
    }
}

function getStatusInformation(booking) {
    const status = normalize(booking?.status);

    const map = {
        PENDING: {
            title: "Đang chờ xác nhận đơn",
            description:
                "Yêu cầu đặt dịch vụ đang chờ nhà cung cấp tiếp nhận.",
            color: "amber",
        },

        CONFIRMED: {
            title: "Đơn dịch vụ đã được xác nhận",
            description:
                "Nhà cung cấp đã tiếp nhận đơn của bạn.",
            color: "blue",
        },

        ASSIGNED: {
            title: "Đã phân công người thực hiện",
            description:
                "Đơn đã được phân công cho nhân viên.",
            color: "blue",
        },

        ON_THE_WAY: {
            title: "Nhân viên đang di chuyển",
            description:
                "Nhân viên đang đến địa điểm thực hiện dịch vụ.",
            color: "blue",
        },

        ARRIVAL_CONFIRMING: {
            title: "Nhân viên đã đến nơi",
            description:
                "Vui lòng kiểm tra và chỉ xác nhận khi bạn đã gặp nhân viên trực tiếp.",
            color: "amber",
        },

        ARRIVED: {
            title: "Đã xác nhận đến nơi",
            description:
                "Nhân viên đã đến địa điểm thực hiện dịch vụ.",
            color: "blue",
        },

        START_WORK_CONFIRMING: {
            title: "Chuẩn bị thực hiện dịch vụ",
            description:
                "Đơn đang trong bước xác nhận bắt đầu công việc.",
            color: "blue",
        },

        IN_PROGRESS: {
            title: "Dịch vụ đang được thực hiện",
            description:
                "Nhân viên đang tiến hành công việc của bạn.",
            color: "blue",
        },

        COMPLETION_CONFIRMING: {
            title: "Chờ xác nhận hoàn thành",
            description:
                "Vui lòng kiểm tra ảnh nghiệm thu trước khi xác nhận.",
            color: "amber",
        },

        COMPLETED: {
            title: "Dịch vụ đã hoàn thành",
            description:
                "Đơn dịch vụ đã được hoàn tất.",
            color: "green",
        },

        CANCELLED: {
            title: "Đơn dịch vụ đã bị hủy",
            description:
                "Đơn không tiếp tục được thực hiện.",
            color: "red",
        },

        REJECTED: {
            title: "Đơn dịch vụ bị từ chối",
            description:
                "Nhà cung cấp không tiếp nhận đơn này.",
            color: "red",
        },

        BOOM: {
            title: "Đơn kết thúc do khách không tiếp nhận",
            description:
                "Quy trình xử lý khách không tiếp nhận dịch vụ đã kết thúc.",
            color: "red",
        },
    };

    return (
        map[status] || {
            title: "Đang cập nhật trạng thái",
            description:
                "Vui lòng kiểm tra lại thông tin đơn dịch vụ.",
            color: "blue",
        }
    );
}

function formatHistoryTime(value) {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    return date.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function getHistoryItems(booking) {
    // Chỉ đọc lịch sử nếu backend có trả dữ liệu.
    const rawItems =
        booking?.statusHistory ??
        booking?.statusHistories ??
        booking?.statusLogs ??
        [];

    if (!Array.isArray(rawItems)) {
        return [];
    }

    return rawItems
        .map((item, index) => {
            const status = normalize(
                item?.toStatus ??
                item?.newStatus ??
                item?.status
            );

            // STAFF_NEARBY là thông báo vị trí,
            // không phải mốc nghiệp vụ chính.
            if (
                !status ||
                status === "BOOKING_STAFF_NEARBY" ||
                status === "STAFF_NEARBY"
            ) {
                return null;
            }

            const information = getStatusInformation({
                status,
            });

            const time =
                item?.occurredAt ??
                item?.changedAt ??
                item?.createdAt ??
                item?.eventOccurredAt ??
                null;

            return {
                id:
                    item?.id ??
                    item?.historyId ??
                    `${status}-${index}`,

                status,
                title: information.title,

                description:
                    item?.description ??
                    item?.message ??
                    information.description,

                time,
            };
        })
        .filter(Boolean)
        .sort((a, b) => {
            const aTime = a.time
                ? new Date(a.time).getTime()
                : 0;

            const bTime = b.time
                ? new Date(b.time).getTime()
                : 0;

            return bTime - aTime;
        });
}

function getAction(booking) {
    const status = normalize(booking?.status);

    switch (status) {
        case "ON_THE_WAY":
            return {
                label: "Theo dõi nhân viên",
                target: "booking-tracking",
            };

        case "ARRIVAL_CONFIRMING":
            return {
                label: "Xác nhận đã gặp nhân viên",
                target: "booking-arrival-actions",
            };

        case "COMPLETION_CONFIRMING":
            return {
                label: "Kiểm tra và xác nhận",
                target: "booking-completion-actions",
            };

        default:
            return null;
    }
}

export default function BookingProgressTimeline({
    booking,
    onOpenTracking,
}) {
    const [expanded, setExpanded] = useState(false);

    const status = normalize(booking?.status);

    const isTerminal = TERMINAL_STATUSES.has(status);

    const currentIndex = getProgressIndex(status);

    const statusInfo = getStatusInformation(booking);

    const action = getAction(booking);

    const historyItems = useMemo(
        () => getHistoryItems(booking),
        [booking]
    );

    const visibleHistory = expanded
        ? historyItems
        : historyItems.slice(0, 3);

    const scrollToSection = (id) => {
        if (
            id === "booking-tracking" &&
            typeof onOpenTracking === "function"
        ) {
            onOpenTracking();
            return;
        }

        document.getElementById(id)?.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });
    };

    return (
        <div className="space-y-3">
            {/* =========================================
                PROGRESS BAR
            ========================================= */}
            <section
                className="
                    overflow-hidden rounded-2xl
                    border border-[#D9E6F2]
                    bg-white p-4
                    shadow-sm sm:p-5
                "
            >
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-[14px] font-semibold text-[#2F416D]">
                            Tiến trình đơn dịch vụ
                        </h2>

                        <p className="mt-1 text-[11px] text-[#587C8D]">
                            Theo dõi quá trình thực hiện
                        </p>
                    </div>

                    <span
                        className={`
                            rounded-full px-3 py-1
                            text-[11px] font-medium
                            ${
                                statusInfo.color === "amber"
                                    ? "bg-amber-50 text-amber-700"
                                    : statusInfo.color === "green"
                                      ? "bg-emerald-50 text-emerald-700"
                                      : statusInfo.color === "red"
                                        ? "bg-rose-50 text-rose-600"
                                        : "bg-blue-50 text-[#2F416D]"
                            }
                        `}
                    >
                        {statusInfo.title}
                    </span>
                </div>

                <div className="overflow-x-auto pb-2">
                    <div className="relative mx-auto min-w-[480px] pt-2">
                        {/* Đường nối */}
                        <div
                            className="
                                absolute left-[10%] right-[10%]
                                top-[23px] h-[2px]
                                bg-[#D9E6F2]
                            "
                        />

                        {!isTerminal && (
                            <div
                                className="
                                    absolute left-[10%] top-[23px]
                                    h-[2px] bg-[#2F416D]
                                    transition-all duration-500
                                "
                                style={{
                                    width:
                                        `${Math.max(
                                            0,
                                            currentIndex
                                        ) * 20}%`,
                                }}
                            />
                        )}

                        <div className="relative z-10 grid grid-cols-5 gap-1">
                            {PROGRESS_STEPS.map(
                                (step, index) => {
                                    const isPast =
                                        !isTerminal &&
                                        (
                                            status === "COMPLETED"
                                                ? index < 4
                                                : index < currentIndex
                                        );

                                    const isCurrent =
                                        !isTerminal &&
                                        index === currentIndex;

                                    const isCompleted =
                                        !isTerminal &&
                                        (
                                            isPast ||
                                            (
                                                status === "COMPLETED" &&
                                                index === 4
                                            )
                                        );

                                    const isPending =
                                        status === "PENDING" &&
                                        index === 0;

                                    const StepIcon = step.icon;

                                    return (
                                        <div
                                            key={step.key}
                                            className="
                                                flex flex-col
                                                items-center text-center
                                            "
                                        >
                                            <div
                                                className={`
                                                    flex h-8 w-8
                                                    items-center justify-center
                                                    rounded-full border-2
                                                    transition-all
                                                    ${
                                                        isCompleted
                                                            ? "border-[#2F416D] bg-[#2F416D] text-white"
                                                            : isCurrent
                                                              ? "border-[#2F416D] bg-white text-[#2F416D] ring-4 ring-[#E8EFF7]"
                                                              : "border-[#D9E6F2] bg-white text-[#B4C3D2]"
                                                    }
                                                `}
                                            >
                                                {isCompleted ? (
                                                    <Check size={15} />
                                                ) : (
                                                    <StepIcon
                                                        size={14}
                                                        strokeWidth={1.8}
                                                    />
                                                )}
                                            </div>

                                            <span
                                                className={`
                                                    mt-2 text-[11px]
                                                    ${
                                                        isCurrent
                                                            ? "font-semibold text-[#2F416D]"
                                                            : isCompleted
                                                              ? "font-medium text-[#2F416D]"
                                                              : "font-normal text-[#9AABBA]"
                                                    }
                                                `}
                                            >
                                                {step.label}
                                            </span>

                                            <span
                                                className="
                                                    mt-0.5 max-w-[105px]
                                                    text-[9px]
                                                    leading-[14px]
                                                    text-[#8B9EAE]
                                                "
                                            >
                                                {isPending
                                                    ? "Chờ nhà cung cấp"
                                                    : step.description}
                                            </span>
                                        </div>
                                    );
                                }
                            )}
                        </div>
                    </div>
                </div>

                {/* =========================================
                    CURRENT STATUS / ACTION
                ========================================= */}
                <div
                    className={`
                        mt-4 flex flex-col gap-3
                        rounded-xl border p-3
                        sm:flex-row sm:items-center
                        sm:justify-between
                        ${
                            isTerminal
                                ? "border-rose-100 bg-rose-50/50"
                                : "border-[#D9E6F2] bg-[#F4F8FD]"
                        }
                    `}
                >
                    <div className="flex min-w-0 items-start gap-3">
                        <div
                            className="
                                flex h-9 w-9 shrink-0
                                items-center justify-center
                                rounded-full bg-white
                                text-[#2F416D]
                            "
                        >
                            {isTerminal ? (
                                <XCircle size={19} />
                            ) : status === "COMPLETED" ? (
                                <CheckCircle2 size={19} />
                            ) : status === "ARRIVAL_CONFIRMING" ? (
                                <MapPin size={19} />
                            ) : (
                                <Clock3 size={19} />
                            )}
                        </div>

                        <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-[#2F416D]">
                                {statusInfo.title}
                            </p>

                            <p className="mt-1 text-[11px] leading-5 text-[#587C8D]">
                                {statusInfo.description}
                            </p>
                        </div>
                    </div>

                    {action && (
                        <button
                            type="button"
                            onClick={() =>
                                scrollToSection(action.target)
                            }
                            className="
                                inline-flex shrink-0
                                items-center justify-center
                                gap-2 rounded-lg
                                bg-[#2F416D]
                                px-4 py-2.5
                                text-[11px] font-medium
                                text-white
                                transition-colors
                                hover:bg-[#24365C]
                            "
                        >
                            {action.label}
                            <ArrowRight size={14} />
                        </button>
                    )}
                </div>
            </section>

            {/* =========================================
                STATUS HISTORY
            ========================================= */}
            <section
                className="
                    rounded-2xl border
                    border-[#D9E6F2]
                    bg-white p-4
                    shadow-sm sm:p-5
                "
            >
                <div className="mb-4 flex items-center justify-between gap-3">
                    <div>
                        <h2 className="text-[14px] font-semibold text-[#2F416D]">
                            Lịch sử trạng thái
                        </h2>

                        <p className="mt-1 text-[11px] text-[#8B9EAE]">
                            Những cập nhật của đơn dịch vụ
                        </p>
                    </div>

                    {historyItems.length > 3 && (
                        <button
                            type="button"
                            onClick={() =>
                                setExpanded((previous) => !previous)
                            }
                            className="
                                flex items-center gap-1
                                text-[11px]
                                font-medium text-[#587C8D]
                                hover:text-[#2F416D]
                            "
                        >
                            {expanded
                                ? "Thu gọn"
                                : "Xem tất cả"}

                            <ChevronDown
                                size={15}
                                className={`
                                    transition-transform
                                    ${
                                        expanded
                                            ? "rotate-180"
                                            : ""
                                    }
                                `}
                            />
                        </button>
                    )}
                </div>

                {historyItems.length > 0 ? (
                    <div className="relative ml-2 border-l-2 border-[#D9E6F2]">
                        {visibleHistory.map((item, index) => (
                            <div
                                key={item.id}
                                className="
                                    relative pb-5 pl-6
                                    last:pb-0
                                "
                            >
                                <div
                                    className={`
                                        absolute -left-[7px]
                                        top-0 h-3 w-3
                                        rounded-full
                                        border-2 border-white
                                        ${
                                            index === 0
                                                ? "bg-[#2F416D] ring-2 ring-[#D9E6F2]"
                                                : "bg-[#9DB2C3]"
                                        }
                                    `}
                                />

                                <div
                                    className="
                                        flex flex-col gap-1
                                        sm:flex-row
                                        sm:items-start
                                        sm:justify-between
                                        sm:gap-4
                                    "
                                >
                                    <div className="min-w-0">
                                        <p
                                            className={`
                                                text-[12px]
                                                ${
                                                    index === 0
                                                        ? "font-semibold text-[#2F416D]"
                                                        : "font-medium text-[#587C8D]"
                                                }
                                            `}
                                        >
                                            {item.title}
                                        </p>

                                        {item.description && (
                                            <p className="mt-1 text-[11px] leading-5 text-[#8B9EAE]">
                                                {item.description}
                                            </p>
                                        )}
                                    </div>

                                    <span className="shrink-0 text-[10px] text-[#8B9EAE]">
                                        {formatHistoryTime(item.time) ||
                                            "Chưa có thời gian"}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="rounded-xl border border-dashed border-[#D9E6F2] bg-[#F8FAFC] p-4">
                        <p className="text-[12px] font-medium text-[#2F416D]">
                            {statusInfo.title}
                        </p>

                        <p className="mt-1 text-[11px] leading-5 text-[#587C8D]">
                            {statusInfo.description}
                        </p>

                        <p className="mt-2 text-[10px] text-[#8B9EAE]">
                            Chưa có dữ liệu lịch sử chuyển trạng thái
                            để hiển thị thời gian từng mốc.
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
