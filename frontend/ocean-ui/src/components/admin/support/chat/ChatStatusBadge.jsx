const ROOM_STATUS = {
    ACTIVE: {
        label: "Đang hoạt động",
        className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
        dotClassName: "bg-emerald-500",
    },
    LOCKED: {
        label: "Đã khóa",
        className: "bg-amber-50 text-amber-700 ring-amber-600/15",
        dotClassName: "bg-amber-500",
    },
    BLOCKED: {
        label: "Đã chặn",
        className: "bg-rose-50 text-rose-700 ring-rose-600/15",
        dotClassName: "bg-rose-500",
    },
    CLOSED: {
        label: "Đã đóng",
        className: "bg-slate-100 text-slate-600 ring-slate-500/10",
        dotClassName: "bg-slate-400",
    },
};

const REPORT_STATUS = {
    OPEN: {
        label: "Chờ xử lý",
        className: "bg-amber-50 text-amber-700 ring-amber-600/15",
        dotClassName: "bg-amber-500",
    },
    IN_PROGRESS: {
        label: "Đang xử lý",
        className: "bg-blue-50 text-blue-700 ring-blue-600/15",
        dotClassName: "bg-blue-500",
    },
    RESOLVED: {
        label: "Đã giải quyết",
        className: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
        dotClassName: "bg-emerald-500",
    },
    REJECTED: {
        label: "Không vi phạm",
        className: "bg-slate-100 text-slate-600 ring-slate-500/10",
        dotClassName: "bg-slate-400",
    },
};

const SEVERITY_CONFIG = {
    LOW: {
        label: "Thấp",
        className: "bg-slate-100 text-slate-600",
    },
    MEDIUM: {
        label: "Trung bình",
        className: "bg-amber-50 text-amber-700",
    },
    HIGH: {
        label: "Cao",
        className: "bg-rose-50 text-rose-700",
    },
    CRITICAL: {
        label: "Nghiêm trọng",
        className: "bg-red-50 text-red-700",
    },
};

export function RoomStatusBadge({ status }) {
    const config = ROOM_STATUS[status] ?? ROOM_STATUS.CLOSED;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${config.className}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${config.dotClassName}`} />
            {config.label}
        </span>
    );
}

export function ReportStatusBadge({ status }) {
    const config = REPORT_STATUS[status] ?? REPORT_STATUS.OPEN;

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${config.className}`}
        >
            <span className={`h-1.5 w-1.5 rounded-full ${config.dotClassName}`} />
            {config.label}
        </span>
    );
}

export function SeverityBadge({ severity }) {
    const config = SEVERITY_CONFIG[severity] ?? {
        label: severity || "Không xác định",
        className: "bg-slate-100 text-slate-600",
    };

    return (
        <span className={`inline-flex rounded-md px-2 py-1 text-xs font-medium ${config.className}`}>
            {config.label}
        </span>
    );
}
