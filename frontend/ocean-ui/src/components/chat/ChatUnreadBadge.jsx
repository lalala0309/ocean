export default function ChatUnreadBadge({ count = 0, active = false, className = "", showZero = false }) {
    const value = Number(count);
    const unread = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
    if (!unread && !showZero) return null;
    return (
        <span
            title={`${unread} tin nhắn chưa đọc`}
            aria-label={`${unread} tin nhắn chưa đọc`}
            className={`inline-flex min-w-[20px] h-5 px-1.5 items-center justify-center rounded-full shrink-0 text-[11px] leading-none font-bold tabular-nums ${unread > 0 ? "bg-red-500 text-white" : active ? "bg-white/25 text-white" : "bg-sky/30 text-teal"} ${className}`}
        >
            {unread > 99 ? "99+" : unread}
        </span>
    );
}
