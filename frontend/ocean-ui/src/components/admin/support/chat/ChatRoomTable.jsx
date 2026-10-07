import { ChevronRight, MessagesSquare, UsersRound } from "lucide-react";
import { RoomStatusBadge } from "./ChatStatusBadge";

const ROOM_TYPE_LABELS = {
    STORE_CUSTOMER: "Khách hàng · Cửa hàng",
    OWNER_STAFF: "Chủ cửa hàng · Nhân viên",
    BOOKING_STAFF_CUSTOMER: "Khách hàng · Nhân viên theo booking",
    INTERNAL_STORE: "Nhóm nội bộ cửa hàng",
};

function formatId(value) {
    if (!value) return "—";
    return value.startsWith("#") ? value : `#${value}`;
}

export function ChatRoomTableSkeleton({ rows = 6 }) {
    return (
        <tbody className="divide-y divide-[#E2E8F0]">
            {Array.from({ length: rows }).map((_, index) => (
                <tr key={index}>
                    {[96, 180, 150, 115, 90, 85, 26].map((width, cellIndex) => (
                        <td key={cellIndex} className="px-4 py-3">
                            <div
                                className="h-3 animate-pulse rounded bg-slate-100"
                                style={{ width: `${width}px`, maxWidth: "100%" }}
                            />
                        </td>
                    ))}
                </tr>
            ))}
        </tbody>
    );
}

export default function ChatRoomTable({
    rooms = [],
    onView,
    isInitialLoading = false,
    isLoadingMore = false,
}) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px] border-collapse">
                <thead className="sticky top-0 z-10 bg-[#F8FAFC]">
                    <tr className="border-b border-[#E2E8F0] text-left">
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Mã phòng</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Loại phòng</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Đối tượng liên quan</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Hoạt động gần nhất</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Trạng thái</th>
                        <th className="px-4 py-2.5 text-xs font-semibold text-[#64748B]">Tin nhắn</th>
                        <th className="w-12 px-4 py-2.5" />
                    </tr>
                </thead>

                {isInitialLoading ? (
                    <ChatRoomTableSkeleton rows={6} />
                ) : (
                    <tbody className="divide-y divide-[#E2E8F0] bg-white">
                        {rooms.map((room) => (
                            <tr
                                key={room.id}
                                onClick={() => onView?.(room)}
                                className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                            >
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#587C8D]">
                                            {room.type === "INTERNAL_STORE" ? (
                                                <UsersRound className="h-4 w-4" />
                                            ) : (
                                                <MessagesSquare className="h-4 w-4" />
                                            )}
                                        </div>
                                        <span className="text-sm font-semibold text-[#2F416D]">
                                            {formatId(room.code)}
                                        </span>
                                    </div>
                                </td>

                                <td className="px-4 py-3">
                                    <p className="text-sm font-medium text-[#334155]">
                                        {ROOM_TYPE_LABELS[room.type] ?? room.type}
                                    </p>
                                    {room.type === "INTERNAL_STORE" && room.groupName ? (
                                        <p className="mt-0.5 max-w-[220px] truncate text-xs text-[#64748B]">
                                            {room.groupName}
                                        </p>
                                    ) : null}
                                </td>

                                <td className="px-4 py-3">
                                    {room.booking ? (
                                        <div>
                                            <p className="text-sm font-medium text-[#172033]">
                                                {formatId(room.booking.code)}
                                            </p>
                                            <p className="mt-0.5 max-w-[220px] truncate text-xs text-[#64748B]">
                                                {room.booking.serviceName}
                                            </p>
                                        </div>
                                    ) : room.provider ? (
                                        <div>
                                            <p className="text-sm font-medium text-[#172033]">
                                                {room.provider.name}
                                            </p>
                                            <p className="mt-0.5 text-xs text-[#64748B]">
                                                {formatId(room.provider.code)}
                                            </p>
                                        </div>
                                    ) : (
                                        <span className="text-sm text-slate-400">Không có</span>
                                    )}
                                </td>

                                <td className="px-4 py-3 text-sm text-[#475569]">{room.lastActivityAt}</td>
                                <td className="px-4 py-3">
                                    <RoomStatusBadge status={room.status} />
                                </td>
                                <td className="px-4 py-3 text-sm font-medium text-[#475569]">
                                    {room.messageCount.toLocaleString("vi-VN")}
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <ChevronRight className="ml-auto h-4 w-4 text-slate-400" />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                )}

                {!isInitialLoading && isLoadingMore ? <ChatRoomTableSkeleton rows={4} /> : null}
            </table>
        </div>
    );
}
