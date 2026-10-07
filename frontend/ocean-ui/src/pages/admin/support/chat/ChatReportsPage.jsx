import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ChatModuleNav from "../../../../components/admin/support/chat/ChatModuleNav";
import ChatPageHeader from "../../../../components/admin/support/chat/ChatPageHeader";
import ChatReportsTable from "../../../../components/admin/support/chat/ChatReportsTable";
import ChatSummaryStrip from "../../../../components/admin/support/chat/ChatSummaryStrip";
import ChatToolbar from "../../../../components/admin/support/chat/ChatToolbar";
import { getChatReportList } from "../../../../api/admin/services/AdminChatApi";

export default function ChatReportsPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const roomFilter = searchParams.get("room");
    const [keyword, setKeyword] = useState("");
    const [status, setStatus] = useState("ALL");
    const [severity, setSeverity] = useState("ALL");
    const [reports, setReports] = useState([]);
    const [summary, setSummary] = useState(null);
    const [options, setOptions] = useState({ statuses: [], severities: [] });

    useEffect(() => {
        let active = true;

        async function loadReports() {
            const response = await getChatReportList({
                keyword,
                status,
                severity,
                roomId: roomFilter,
            });

            if (!active) return;

            setReports(response.items);
            setSummary(response.summary);
            setOptions(response.options);
        }

        loadReports();

        return () => {
            active = false;
        };
    }, [keyword, roomFilter, severity, status]);

    const summaryItems = summary
        ? [
              { label: "Tổng báo cáo", value: summary.total },
              { label: "Chờ xử lý", value: summary.open },
              { label: "Đang xử lý", value: summary.inProgress },
              { label: "Đã giải quyết", value: summary.resolved },
              { label: "Mức độ cao", value: summary.high },
          ]
        : [];

    return (
        <div className="min-h-full bg-[#F8FAFC] px-4 py-4 lg:px-5">
            <ChatPageHeader
                title="Báo cáo chat"
                description={
                    roomFilter
                        ? `Danh sách báo cáo liên quan đến phòng #ROOM-${roomFilter}.`
                        : "Theo dõi và xử lý các báo cáo phát sinh từ phòng chat hoặc tin nhắn được người dùng báo cáo."
                }
            />

            <ChatModuleNav />
            <ChatSummaryStrip items={summaryItems} />

            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
                <ChatToolbar
                    keyword={keyword}
                    onKeywordChange={setKeyword}
                    filters={[
                        {
                            key: "status",
                            value: status,
                            defaultValue: "ALL",
                            onChange: setStatus,
                            options: options.statuses,
                        },
                        {
                            key: "severity",
                            value: severity,
                            defaultValue: "ALL",
                            onChange: setSeverity,
                            options: options.severities,
                        },
                    ]}
                    onReset={() => {
                        setKeyword("");
                        setStatus("ALL");
                        setSeverity("ALL");
                    }}
                />

                <div className="border-b border-[#E2E8F0] px-4 py-2.5 text-xs text-[#64748B]">
                    {reports.length} báo cáo
                </div>

                <ChatReportsTable
                    reports={reports}
                    onView={(report) => navigate(`/admin/support/chat/reports/${report.id}`)}
                />
            </div>
        </div>
    );
}
