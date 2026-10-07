export default function ChatSummaryStrip({ items = [] }) {
    return (
        <div className="mb-3 flex flex-wrap divide-x divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-white">
            {items.map((item) => (
                <div key={item.label} className="flex min-w-[150px] items-center gap-2 px-4 py-2.5">
                    <span className="text-xs text-[#64748B]">{item.label}</span>
                    <span className="text-sm font-semibold text-[#172033]">{item.value}</span>
                </div>
            ))}
        </div>
    );
}
