import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import ChatModuleNav from "../../../../components/admin/support/chat/ChatModuleNav";
import ChatPageHeader from "../../../../components/admin/support/chat/ChatPageHeader";
import ChatRoomTable from "../../../../components/admin/support/chat/ChatRoomTable";
import ChatSummaryStrip from "../../../../components/admin/support/chat/ChatSummaryStrip";
import ChatToolbar from "../../../../components/admin/support/chat/ChatToolbar";
import { getChatRoomList } from "../../../../api/admin/services/AdminChatApi";

const PAGE_SIZE = 5;

export default function ChatRoomsPage() {
    const navigate = useNavigate();
    const [keyword, setKeyword] = useState("");
    const [roomType, setRoomType] = useState("ALL");
    const [status, setStatus] = useState("ALL");
    const [rooms, setRooms] = useState([]);
    const [total, setTotal] = useState(0);
    const [summary, setSummary] = useState(null);
    const [options, setOptions] = useState({ roomTypes: [], roomStatuses: [] });
    const [nextCursor, setNextCursor] = useState(null);
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const loadMoreRef = useRef(null);
    const requestIdRef = useRef(0);

    useEffect(() => {
        let active = true;
        const requestId = ++requestIdRef.current;

        async function loadRooms() {
            setIsInitialLoading(true);

            const response = await getChatRoomList({
                keyword,
                roomType,
                status,
                cursor: 0,
                size: PAGE_SIZE,
            });

            if (!active || requestId !== requestIdRef.current) return;

            setRooms(response.items);
            setTotal(response.total);
            setSummary(response.summary);
            setOptions(response.options);
            setNextCursor(response.nextCursor);
            setIsInitialLoading(false);
        }

        loadRooms();

        return () => {
            active = false;
        };
    }, [keyword, roomType, status]);

    const handleLoadMore = useCallback(async () => {
        if (nextCursor === null || isLoadingMore || isInitialLoading) return;

        setIsLoadingMore(true);

        const response = await getChatRoomList({
            keyword,
            roomType,
            status,
            cursor: nextCursor,
            size: PAGE_SIZE,
        });

        setRooms((current) => [...current, ...response.items]);
        setTotal(response.total);
        setSummary(response.summary);
        setOptions(response.options);
        setNextCursor(response.nextCursor);
        setIsLoadingMore(false);
    }, [isInitialLoading, isLoadingMore, keyword, nextCursor, roomType, status]);

    useEffect(() => {
        const target = loadMoreRef.current;
        if (!target || nextCursor === null) return undefined;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    handleLoadMore();
                }
            },
            { rootMargin: "160px 0px" },
        );

        observer.observe(target);
        return () => observer.disconnect();
    }, [handleLoadMore, nextCursor]);

    const summaryItems = summary
        ? [
              { label: "Tổng phòng", value: summary.total },
              { label: "Đang hoạt động", value: summary.active },
              { label: "Đã khóa", value: summary.locked },
              { label: "Đã chặn", value: summary.blocked },
              { label: "Đã đóng", value: summary.closed },
          ]
        : [];

    const filters = [
        {
            key: "roomType",
            value: roomType,
            defaultValue: "ALL",
            onChange: setRoomType,
            options: options.roomTypes,
        },
        {
            key: "status",
            value: status,
            defaultValue: "ALL",
            onChange: setStatus,
            options: options.roomStatuses,
        },
    ];

    return (
        <div className="min-h-full bg-[#F8FAFC] px-4 py-4 lg:px-5">
            <ChatPageHeader
                title="Quản lý phòng chat"
                description="Theo dõi các phòng chat trong hệ thống. Nội dung hội thoại thông thường không hiển thị tại danh sách quản lý."
            />

            <ChatModuleNav />
            <ChatSummaryStrip items={summaryItems} />

            <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
                <ChatToolbar
                    keyword={keyword}
                    onKeywordChange={setKeyword}
                    filters={filters}
                    onReset={() => {
                        setKeyword("");
                        setRoomType("ALL");
                        setStatus("ALL");
                    }}
                />

                <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-2.5">
                    <p className="text-xs text-[#64748B]">{total} phòng chat</p>
                    <p className="text-xs font-medium text-[#64748B]">Hoạt động mới nhất trước</p>
                </div>

                <ChatRoomTable
                    rooms={rooms}
                    isInitialLoading={isInitialLoading}
                    isLoadingMore={isLoadingMore}
                    onView={(room) => navigate(`/admin/support/chat/rooms/${room.id}`)}
                />

                <div ref={loadMoreRef} className="h-2" />

                {!isInitialLoading && nextCursor === null && total > 0 ? (
                    <div className="border-t border-[#E2E8F0] px-4 py-2.5 text-center text-xs text-[#94A3B8]">
                        Đã hiển thị toàn bộ phòng chat
                    </div>
                ) : null}
            </div>
        </div>
    );
}
