import {
    AlertTriangle,
    ArrowLeft,
    FileText,
    Flag,
    MessageSquareText,
    ShieldCheck,
    UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ChatPageHeader from "../../../../components/admin/support/chat/ChatPageHeader";
import ChatReportDecisionForm from "../../../../components/admin/support/chat/ChatReportDecisionForm";
import { ResolutionHistorySection } from "../../../../components/admin/support/chat/ChatRoomDetailSections";
import {
    ReportStatusBadge,
    SeverityBadge,
} from "../../../../components/admin/support/chat/ChatStatusBadge";
import {
    getChatReportDetail,
    submitChatReportDecision,
} from "../../../../api/admin/services/AdminChatApi";

function formatId(value) {
    if (!value) return "—";
    return value.startsWith("#") ? value : `#${value}`;
}

function DetailCard({ icon: Icon, title, children }) {
    return (
        <section className="rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-4 py-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#F8FAFC] text-[#587C8D]">
                    <Icon className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-[#172033]">{title}</h2>
            </div>
            <div className="p-4">{children}</div>
        </section>
    );
}

function MetaRow({ label, children }) {
    return (
        <div className="grid grid-cols-[135px_minmax(0,1fr)] gap-3 py-2 text-sm">
            <span className="text-[#64748B]">{label}</span>
            <div className="min-w-0 font-medium text-[#172033]">{children}</div>
        </div>
    );
}

export default function ChatReportDetailPage() {
    const navigate = useNavigate();
    const { reportId } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        async function loadDetail() {
            setLoading(true);
            const response = await getChatReportDetail(reportId);
            if (!active) return;
            setData(response);
            setLoading(false);
        }

        loadDetail();

        return () => {
            active = false;
        };
    }, [reportId]);

    if (loading) {
        return (
            <div className="min-h-full bg-[#F8FAFC] p-5">
                <div className="animate-pulse rounded-lg border border-[#E2E8F0] bg-white p-6">
                    <div className="h-5 w-40 rounded bg-slate-100" />
                    <div className="mt-3 h-4 w-72 rounded bg-slate-100" />
                </div>
            </div>
        );
    }

    if (!data?.report) {
        return (
            <div className="min-h-full bg-[#F8FAFC] p-5">
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center">
                    <p className="text-sm font-medium text-[#172033]">Không tìm thấy báo cáo</p>
                    <button
                        type="button"
                        onClick={() => navigate("/admin/support/chat/reports")}
                        className="mt-3 text-sm font-medium text-[#2F416D] hover:underline"
                    >
                        Quay lại danh sách
                    </button>
                </div>
            </div>
        );
    }

    const { report, history, decisionActions } = data;
    const evidence = report.evidence ?? [];

    return (
        <div className="min-h-full bg-[#F8FAFC] px-4 py-4 lg:px-5">
            <button
                type="button"
                onClick={() => navigate("/admin/support/chat/reports")}
                className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#587C8D] hover:text-[#2F416D]"
            >
                <ArrowLeft className="h-4 w-4" />
                Danh sách báo cáo
            </button>

            <ChatPageHeader
                title={formatId(report.code)}
                description={`Báo cáo ${report.violationLabel.toLowerCase()} trong ${formatId(report.roomCode)}.`}
                actions={<ReportStatusBadge status={report.status} />}
            />

            <div className="grid gap-2 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,0.85fr)]">
                <div className="grid content-start gap-2">
                    <DetailCard icon={MessageSquareText} title="Nội dung bị báo cáo">
                        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
                            <div className="flex items-start gap-2">
                                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                                <div className="min-w-0">
                                    <p className="text-sm leading-6 text-[#172033]">{report.content}</p>
                                    {report.contextNote ? (
                                        <p className="mt-2 text-xs leading-5 text-amber-800">
                                            {report.contextNote}
                                        </p>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </DetailCard>

                    <DetailCard icon={Flag} title="Thông tin vi phạm">
                        <div className="grid gap-2 md:grid-cols-2">
                            <div className="rounded-md border border-[#E2E8F0] p-3">
                                <p className="text-xs text-[#64748B]">Loại vi phạm</p>
                                <p className="mt-1 text-sm font-semibold text-[#172033]">{report.violationLabel}</p>
                                <p className="mt-1 text-xs text-[#64748B]">{report.violationCategory}</p>
                            </div>
                            <div className="rounded-md border border-[#E2E8F0] p-3">
                                <p className="text-xs text-[#64748B]">Mức độ</p>
                                <div className="mt-2">
                                    <SeverityBadge severity={report.severity} />
                                </div>
                            </div>
                        </div>

                        {evidence.length ? (
                            <div className="mt-3">
                                <p className="text-xs font-medium text-[#475569]">Bằng chứng liên quan</p>
                                <div className="mt-2 grid gap-2">
                                    {evidence.map((item, index) => (
                                        <div
                                            key={`${item}-${index}`}
                                            className="flex items-center gap-2 rounded-md border border-[#E2E8F0] px-3 py-2 text-sm text-[#475569]"
                                        >
                                            <FileText className="h-4 w-4 shrink-0 text-[#587C8D]" />
                                            <span className="min-w-0 break-words">{item}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : null}
                    </DetailCard>

                    <ChatReportDecisionForm
                        report={report}
                        actions={decisionActions}
                        onSubmit={async (payload) => {
                            await submitChatReportDecision(report.id, payload);
                        }}
                    />
                </div>

                <div className="grid content-start gap-2">
                    <DetailCard icon={ShieldCheck} title="Thông tin báo cáo">
                        <div className="divide-y divide-slate-100">
                            <MetaRow label="Mã báo cáo">{formatId(report.code)}</MetaRow>
                            <MetaRow label="Phòng chat">
                                <button
                                    type="button"
                                    onClick={() => navigate(`/admin/support/chat/rooms/${report.roomId}`)}
                                    className="text-[#2F416D] hover:underline"
                                >
                                    {formatId(report.roomCode)}
                                </button>
                            </MetaRow>
                            <MetaRow label="Đối tượng">
                                {report.targetType === "ROOM" ? "Phòng chat" : formatId(report.targetId)}
                            </MetaRow>
                            <MetaRow label="Tác giả">{report.targetAuthor || "—"}</MetaRow>
                            <MetaRow label="Ngày báo cáo">{report.createdAt}</MetaRow>
                            <MetaRow label="Người xử lý">{report.assignedTo || "Chưa phân công"}</MetaRow>
                        </div>
                    </DetailCard>

                    <DetailCard icon={UserRound} title="Người báo cáo">
                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF4F7] text-sm font-semibold text-[#587C8D]">
                                {report.reporter?.trim().charAt(0).toUpperCase() || "?"}
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#172033]">{report.reporter}</p>
                                <p className="mt-0.5 text-xs text-[#64748B]">{formatId(report.reporterCode)}</p>
                            </div>
                        </div>
                    </DetailCard>

                    {report.decision ? (
                        <DetailCard icon={ShieldCheck} title="Kết quả giải quyết">
                            <p className="text-sm font-semibold text-[#172033]">{report.decision.label}</p>
                            <p className="mt-2 text-sm leading-6 text-[#64748B]">{report.decision.note}</p>
                            <div className="mt-3 border-t border-[#E2E8F0] pt-3 text-xs text-[#64748B]">
                                <p>
                                    Xử lý bởi <span className="font-medium text-[#475569]">{report.decision.actor}</span>
                                </p>
                                <p className="mt-1">{report.decision.decidedAt}</p>
                            </div>
                        </DetailCard>
                    ) : null}

                    <ResolutionHistorySection history={history} />
                </div>
            </div>
        </div>
    );
}
