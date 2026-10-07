import { ChevronRight, Flag, MessageSquareWarning } from "lucide-react";
import { ReportStatusBadge, SeverityBadge } from "./ChatStatusBadge";

function formatId(value) {
    if (!value) return "—";
    return value.startsWith("#") ? value : `#${value}`;
}

export default function ChatReportsTable({ reports = [], onView }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[1180px] border-collapse">
                <thead className="bg-[#F8FAFC]">
                    <tr className="border-b border-[#E2E8F0] text-left">
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Báo cáo</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Phòng chat</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Đối tượng bị báo cáo</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Loại vi phạm</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Mức độ</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Trạng thái</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Người xử lý</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Thời gian</th>
                        <th className="w-12 px-4 py-2.5" />
                    </tr>
                </thead>

                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                    {reports.map((report) => (
                        <tr
                            key={report.id}
                            onClick={() => onView?.(report)}
                            className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                        >
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#587C8D]">
                                        <MessageSquareWarning className="h-4 w-4" />
                                    </div>
                                    <span className="text-sm font-semibold text-[#2F416D]">
                                        {formatId(report.code)}
                                    </span>
                                </div>
                            </td>
                            <td className="px-4 py-3 text-sm font-medium text-[#334155]">
                                {formatId(report.roomCode)}
                            </td>
                            <td className="px-4 py-3">
                                <p className="text-sm font-medium text-[#172033]">{report.targetAuthor}</p>
                                <p className="mt-0.5 text-xs text-[#64748B]">
                                    {report.targetType === "ROOM" ? "Phòng chat" : formatId(report.targetId)}
                                </p>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <Flag className="h-4 w-4 text-[#587C8D]" />
                                    <span className="text-sm text-[#334155]">{report.violationLabel}</span>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <SeverityBadge severity={report.severity} />
                            </td>
                            <td className="px-4 py-3">
                                <ReportStatusBadge status={report.status} />
                            </td>
                            <td className="px-4 py-3 text-sm text-[#475569]">
                                {report.assignedTo || "Chưa phân công"}
                            </td>
                            <td className="px-4 py-3 text-sm text-[#475569]">{report.createdAt}</td>
                            <td className="px-4 py-3">
                                <ChevronRight className="ml-auto h-4 w-4 text-slate-400" />
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
