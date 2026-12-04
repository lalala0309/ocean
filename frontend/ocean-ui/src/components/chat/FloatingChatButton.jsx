import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import ChatAvatar from "ChatAvatar";
import { Maximize2, MessageSquare, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyChatRoomsPage } from "../../api/ChatApi";
import { useAuth } from "../../context/AuthContext";
import { getChatPathByRole } from "../../utils/chatPaths";

const SIZE = 56;
const MARGIN = 16;
const PAGE_SIZE = 20;
const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max));
function constrain(x, y) {
    return {
        x: clamp(x, MARGIN, window.innerWidth - SIZE - MARGIN),
        y: clamp(y, MARGIN, window.innerHeight - SIZE - MARGIN),
    };
}
function snap({ x, y }) {
    const edges = [x, window.innerWidth - x - SIZE, y, window.innerHeight - y - SIZE];
    switch (edges.indexOf(Math.min(...edges))) {
        case 0: return constrain(MARGIN, y);
        case 1: return constrain(window.innerWidth - SIZE - MARGIN, y);
        case 2: return constrain(x, MARGIN);
        default: return constrain(x, window.innerHeight - SIZE - MARGIN);
    }
}

// Mini launcher dùng dữ liệu thật; gửi/nhận tin nhắn vẫn qua trang Chat chính.
// Không mount một WebSocket thứ hai hoặc giả lập gửi tin nhắn trong popup.
export default function FloatingChatButton() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user, token } = useAuth();
    const [position, setPosition] = useState(() => constrain(window.innerWidth - 80, window.innerHeight - 100));
    const [isChatOpen, setIsChatOpen] = useState(false);
    const dragRef = useRef(null);
    const rafRef = useRef(null);
    const skipClickRef = useRef(false);
    const pendingPosition = useRef(null);
    const positionRef = useRef(position);
    const userId = user?.authId;

    const roomsQuery = useInfiniteQuery({
        queryKey: ["chat", String(userId ?? ""), "rooms", "mini", PAGE_SIZE],
        enabled: Boolean(token && userId && isChatOpen),
        initialPageParam: 0,
        queryFn: async ({ pageParam, signal }) => (await getMyChatRoomsPage(token, userId, pageParam, PAGE_SIZE, signal)).data,
        getNextPageParam: last => last?.hasMore ? Number(last.page) + 1 : undefined,
        staleTime: 20_000,
        gcTime: 60_000,
        retry: false,
    });

    const rooms = Array.from(new Map((roomsQuery.data?.pages || [])
        .flatMap(page => page.rooms || []).map(room => [String(room.roomId), room])).values());

    useEffect(() => {
        const handleResize = () => {
            const next = constrain(positionRef.current.x, positionRef.current.y);
            positionRef.current = next;
            setPosition(next);
        };
        window.addEventListener("resize", handleResize);
        return () => {
            window.removeEventListener("resize", handleResize);
            if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
        };
    }, []);
    useEffect(() => { setIsChatOpen(false); }, [userId, token]);
    useEffect(() => {
        if (!isChatOpen) void queryClient.cancelQueries({ queryKey: ["chat", String(userId ?? ""), "rooms", "mini", PAGE_SIZE], exact: true });
    }, [isChatOpen, userId, queryClient]);
    if (!token || !userId) return null;

    function onPointerDown(event) {
        if (!event.isPrimary || event.button !== 0) return;
        skipClickRef.current = false;
        dragRef.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: positionRef.current, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
    }
    function onPointerMove(event) {
        const drag = dragRef.current;
        if (!drag || drag.id !== event.pointerId) return;
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        pendingPosition.current = constrain(drag.origin.x + dx, drag.origin.y + dy);
        // FE11: tối đa một cập nhật vị trí mỗi animation frame.
        if (rafRef.current == null) rafRef.current = requestAnimationFrame(() => {
            rafRef.current = null;
            if (pendingPosition.current) {
                positionRef.current = pendingPosition.current;
                setPosition(pendingPosition.current);
            }
        });
    }
    function finishDrag(event, canceled = false) {
        const drag = dragRef.current;
        if (!drag || drag.id !== event.pointerId) return;
        dragRef.current = null;
        if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        skipClickRef.current = drag.moved || canceled;
        if (drag.moved) {
            const next = snap(pendingPosition.current || positionRef.current);
            positionRef.current = next;
            setPosition(next);
        }
        pendingPosition.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }
    function openFullChat(roomId) {
        setIsChatOpen(false);
        navigate(getChatPathByRole(user?.role), roomId == null ? undefined : { state: { openedRoomId: roomId } });
    }
    const popupWidth = Math.min(400, Math.max(0, window.innerWidth - 32));
    const popupHeight = Math.min(420, Math.max(0, window.innerHeight - 32));
    const popupLeft = clamp(position.x > popupWidth + MARGIN ? position.x - popupWidth - 8 : position.x + SIZE + 8, MARGIN, window.innerWidth - popupWidth - MARGIN);
    const popupTop = clamp(position.y - popupHeight + SIZE, MARGIN, window.innerHeight - popupHeight - MARGIN);

    return <>
        <button type="button" aria-label={isChatOpen ? "Đóng Chat nhanh" : "Mở Chat nhanh"} aria-expanded={isChatOpen}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove}
            onPointerUp={event => finishDrag(event)} onPointerCancel={event => finishDrag(event, true)}
            onLostPointerCapture={event => finishDrag(event, true)}
            onClick={() => {
                if (skipClickRef.current) { skipClickRef.current = false; return; }
                setIsChatOpen(prev => !prev);
            }}
            style={{ left: position.x, top: position.y, position: "fixed", zIndex: 9999, touchAction: "none" }}
            className="w-14 h-14 rounded-full bg-gradient-to-tr from-navy to-teal text-white flex items-center justify-center shadow-lg cursor-pointer active:cursor-grabbing select-none group">
            {isChatOpen ? <X size={24} /> : <MessageSquare size={24} />}
        </button>
        {isChatOpen && <section aria-label="Danh sách Chat nhanh" style={{ left: popupLeft, top: popupTop, width: popupWidth, height: popupHeight, position: "fixed", zIndex: 9998 }}
            className="min-h-0 min-w-0 bg-white rounded-2xl shadow-2xl border border-sky/40 flex flex-col overflow-hidden">
            <div className="bg-navy p-3 text-white flex items-center justify-between shrink-0">
                <h4 className="font-semibold text-sm">Tin nhắn</h4>
                <div className="flex items-center gap-1">
                    <button type="button" onClick={() => openFullChat()} className="p-2 hover:bg-white/10 rounded-lg" aria-label="Mở Chat toàn màn hình"><Maximize2 size={15} /></button>
                    <button type="button" onClick={() => setIsChatOpen(false)} className="p-2 hover:bg-white/10 rounded-lg" aria-label="Đóng Chat nhanh"><X size={15} /></button>
                </div>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-sky/20">
                {roomsQuery.isPending && <p className="p-3 text-xs text-teal">Đang tải đoạn chat...</p>}
                {roomsQuery.isError && <p className="p-3 text-xs text-red-600">Không thể tải đoạn chat. <button type="button" className="underline" onClick={() => roomsQuery.refetch()}>Thử lại</button></p>}
                {!roomsQuery.isPending && !roomsQuery.isError && !rooms.length && <p className="p-3 text-xs text-teal">Chưa có đoạn chat.</p>}
                {rooms.map(room => {
                    const name = room.roomName || room.targetDisplayName || room.providerName || "Đoạn chat";
                    return <button type="button" key={room.roomId} onClick={() => openFullChat(room.roomId)} className="w-full p-3 text-left flex items-center gap-3 hover:bg-beige/40">
                        <ChatAvatar src={room.roomAvatar || room.targetAvatarUrl || room.avatarUrl} name={name} roomType={room.roomType} providerType={room.providerType} loading="lazy" />
                        <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-navy truncate">{name}</span><span className="block text-xs text-teal truncate">{room.lastMessage || "Chưa có tin nhắn"}</span></span>
                        {room.unreadCount > 0 && <span className="rounded-full bg-teal text-white px-2 py-1 text-[10px]">{room.unreadCount}</span>}
                    </button>;
                })}
                {roomsQuery.hasNextPage && <button type="button" disabled={roomsQuery.isFetchingNextPage} onClick={() => { if (!roomsQuery.isFetchingNextPage) void roomsQuery.fetchNextPage({ cancelRefetch: false }); }} className="w-full p-3 text-xs font-semibold text-teal disabled:opacity-50">{roomsQuery.isFetchingNextPage ? "Đang tải..." : "Tải thêm"}</button>}
            </div>
        </section>}
    </>;
}
