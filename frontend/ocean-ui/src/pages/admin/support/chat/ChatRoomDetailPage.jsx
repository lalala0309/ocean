import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ChatRoomDetailWorkspace from "../../../../components/admin/support/chat/ChatRoomDetailWorkspace";
import { getChatRoomDetail } from "../../../../api/admin/services/AdminChatApi";

export default function ChatRoomDetailPage() {
    const navigate = useNavigate();
    const { roomId } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        async function loadDetail() {
            setLoading(true);
            const response = await getChatRoomDetail(roomId);
            if (!active) return;
            setData(response);
            setLoading(false);
        }

        loadDetail();

        return () => {
            active = false;
        };
    }, [roomId]);

    if (loading) {
        return (
            <div className="min-h-full bg-[#F8FAFC] p-5">
                <div className="animate-pulse rounded-lg border border-[#E2E8F0] bg-white p-5">
                    <div className="h-5 w-40 rounded bg-slate-100" />
                    <div className="mt-3 h-4 w-72 rounded bg-slate-100" />
                    <div className="mt-5 grid gap-2 md:grid-cols-4">
                        {Array.from({ length: 4 }).map((_, index) => (
                            <div key={index} className="h-16 rounded-lg bg-slate-100" />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    if (!data?.room) {
        return (
            <div className="min-h-full bg-[#F8FAFC] p-5">
                <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 text-center">
                    <p className="text-sm font-medium text-[#172033]">Không tìm thấy phòng chat</p>
                    <button
                        type="button"
                        onClick={() => navigate("/admin/support/chat/rooms")}
                        className="mt-3 text-sm font-medium text-[#2F416D] hover:underline"
                    >
                        Quay lại danh sách
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-full bg-[#F8FAFC] px-4 py-4 lg:px-5">
            <div className="mx-auto max-w-[1600px]">
                <button
                    type="button"
                    onClick={() => navigate("/admin/support/chat/rooms")}
                    className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#587C8D] hover:text-[#2F416D]"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Quản lý phòng chat
                </button>

                <ChatRoomDetailWorkspace
                    room={data.room}
                    reports={data.reports}
                    history={data.history}
                    onOpenBooking={(id) => navigate(`/admin/business/bookings/${id}`)}
                    onOpenReport={(id) => navigate(`/admin/support/chat/reports/${id}`)}
                    onOpenHistory={() => navigate(`/admin/support/chat/history?room=${data.room.id}`)}
                />
            </div>
        </div>
    );
}
