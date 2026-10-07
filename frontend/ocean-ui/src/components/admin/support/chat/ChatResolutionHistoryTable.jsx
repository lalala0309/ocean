import { ChevronRight, History } from "lucide-react";

function formatId(value) {
    if (!value) return "—";
    return value.startsWith("#") ? value : `#${value}`;
}

export default function ChatResolutionHistoryTable({
    items = [],
    onOpenRoom,
    onOpenReport,
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] border-collapse">
                <thead className="bg-[#F8FAFC]">
                    <tr className="border-b border-[#E2E8F0] text-left">
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Thời gian</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Hành động</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Phòng chat</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Báo cáo</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Người xử lý</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Kết quả</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Ghi chú</th>
                        <th className="w-12 px-4 py-2.5" />
                    </tr>
                </thead>

                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                    {items.map((item) => (
                        <tr key={item.id} className="transition-colors hover:bg-[#F8FAFC]">
                            <td className="whitespace-nowrap px-4 py-3 text-sm text-[#475569]">{item.time}</td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F8FAFC] text-[#587C8D]">
                                        <History className="h-4 w-4" />
                                    </div>
                                    <span className="text-sm font-medium text-[#172033]">{item.actionLabel}</span>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <button
                                    type="button"
                                    onClick={() => onOpenRoom?.(item.roomId)}
                                    className="text-sm font-semibold text-[#2F416D] hover:underline"
                                >
                                    {formatId(item.roomCode)}
                                </button>
                            </td>
                            <td className="px-4 py-3">
                                {item.reportId ? (
                                    <button
                                        type="button"
                                        onClick={() => onOpenReport?.(item.reportId)}
                                        className="text-sm font-medium text-[#587C8D] hover:underline"
                                    >
                                        {formatId(item.reportCode)}
                                    </button>
                                ) : (
                                    <span className="text-sm text-slate-400">Không có</span>
                                )}
                            </td>
                            <td className="px-4 py-3 text-sm text-[#475569]">{item.actor}</td>
                            <td className="px-4 py-3 text-sm font-medium text-[#334155]">{item.result}</td>
                            <td className="max-w-[320px] px-4 py-3 text-sm text-[#64748B]">{item.note}</td>
                            <td className="px-4 py-3">
                                <ChevronRight className="ml-auto h-4 w-4 text-slate-300" />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
