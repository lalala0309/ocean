import { Inbox } from "lucide-react";

export default function AdminEmptyState({
    title = "Không có dữ liệu",
    description,
    actionLabel,
    onPressAction,
    compact = false,
}) {
    return (
        <div
            className={[
                "flex w-full flex-col items-center justify-center",
                "rounded-xl border border-border bg-white text-center",
                compact ? "px-5 py-8" : "px-6 py-12",
            ].join(" ")}
        >
            <div
                className={[
                    "flex items-center justify-center rounded-full bg-slate-100",
                    compact ? "h-10 w-10" : "h-12 w-12",
                ].join(" ")}
            >
                <Inbox
                    size={compact ? 20 : 22}
                    strokeWidth={1.8}
                    className="text-text-secondary"
                />
            </div>

            <p
                className={[
                    "text-text",
                    compact
                        ? "mt-3 text-sm font-semibold"
                        : "mt-4 text-base font-semibold",
                ].join(" ")}
            >
                {title}
            </p>

            {description && (
                <p className="mt-1 max-w-md text-sm leading-5 text-text-secondary">
                    {description}
                </p>
            )}

            {actionLabel && onPressAction && (
                <button
                    type="button"
                    onClick={onPressAction}
                    className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition hover:opacity-90"
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}
