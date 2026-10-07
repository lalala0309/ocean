import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ChatModuleNav from "../../../../components/admin/support/chat/ChatModuleNav";
import ChatPageHeader from "../../../../components/admin/support/chat/ChatPageHeader";
import ChatResolutionHistoryTable from "../../../../components/admin/support/chat/ChatResolutionHistoryTable";
import ChatSummaryStrip from "../../../../components/admin/support/chat/ChatSummaryStrip";
import ChatToolbar from "../../../../components/admin/support/chat/ChatToolbar";
import { getChatResolutionHistory } from "../../../../api/admin/services/AdminChatApi";

export default function ChatResolutionHistoryPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const roomFilter = searchParams.get("room");
    const [keyword, setKeyword] = useState("");
    const [action, setAction] = useState("ALL");
    const [actor, setActor] = useState("ALL");
    const [items, setItems] = useState([]);
    const [summary, setSummary] = useState(null);
    const [options, setOptions] = useState({ actions: [], actors: [] });

    useEffect(() => {
        let active = true;

        async function loadHistory() {
            const response = await getChatResolutionHistory({
                keyword,
                action,
                actor,
                roomId: roomFilter,
            });

            if (!active) return;

            setItems(response.items);
            setSummary(response.summary);
            setOptions(response.options);
        }

        loadHistory();

        return () => {
            active = false;
        };
    }, [action, actor, keyword, roomFilter]);

    const summaryItems = summary
        ? [
              { label: "Tổng bản ghi", value: summary.total },
              { label: "Xác nhận vi phạm", value: summary.confirmed },
              { label: "Đã khóa phòng", value: summary.locked },
              { label: "Đã chặn phòng", value: summary.blocked },
              { label: "Người xử lý", value: summary.actors },
          ]
        : [];

    return (
        <div className="min-h-full bg-[#F8FAFC] px-4 py-4 lg:px-5">
            <ChatPageHeader
                title="Lịch sử xử lý Chat"
                description={
                    roomFilter
                        ? `Lịch sử xử lý của phòng #ROOM-${roomFilter}.`
                        : "Theo dõi toàn bộ hành động xử lý báo cáo, vi phạm và thay đổi trạng thái liên quan đến Chat."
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
                            key: "action",
                            value: action,
                            defaultValue: "ALL",
                            onChange: setAction,
                            options: options.actions,
                        },
                        {
                            key: "actor",
                            value: actor,
                            defaultValue: "ALL",
                            onChange: setActor,
                            options: options.actors,
                        },
                    ]}
                    onReset={() => {
                        setKeyword("");
                        setAction("ALL");
                        setActor("ALL");
                    }}
                />

                <div className="border-b border-[#E2E8F0] px-4 py-2.5 text-xs text-[#64748B]">
                    {items.length} bản ghi
                </div>

                <ChatResolutionHistoryTable
                    items={items}
                    onOpenRoom={(id) => navigate(`/admin/support/chat/rooms/${id}`)}
                    onOpenReport={(id) => navigate(`/admin/support/chat/reports/${id}`)}
                />
            </div>
        </div>
    );
}
