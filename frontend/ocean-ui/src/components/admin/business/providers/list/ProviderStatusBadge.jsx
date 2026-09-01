const STATUS_CONFIG = {
    ACTIVE: {
        label: "Hoạt động",
        className: "bg-success-bg text-success-text",
    },
    LOCKED: {
        label: "Đã khóa",
        className: "bg-danger-bg text-danger-text",
    },
    SUSPENDED: {
        label: "Tạm ngưng",
        className: "bg-warning-bg text-warning-text",
    },
};

export default function ProviderStatusBadge({ status }) {
    const config = STATUS_CONFIG[status] || {
        label: status,
        className: "bg-slate-100 text-slate-600",
    };

    return (
        <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${config.className}`}
        >
            {config.label}
        </span>
    );
}
