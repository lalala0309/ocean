import React, { useState } from "react";
import {
    Users,
    User,
    Pin,
    Send,
    CheckCheck,
    Sparkles,
    MessageSquare,
} from "lucide-react";

// DỮ LIỆU GIẢ LẬP ĐÃ ĐƯỢC "KIM DUNG & HOẠT HÌNH HÓA" 
const mockChats = [
    {
        id: "internal-1",
        name: "Tổng Đà Cái Bang (Kênh Nội Bộ)",
        lastMessage: "Thông báo: Cập nhật bảng giá ship hàng bằng Thần Điêu dịp Tết 2026.",
        time: "10:45",
        type: "internal",
        status: "unread",
        category: "all"
    },
    {
        id: "staff-1",
        name: "Dương Quá (Nail Cụt Tay)",
        lastMessage: "Em đang cưỡi điêu phi thẳng đến nhà khách hàng Thủy Thủ Mặt Trăng rồi ạ.",
        time: "11:20",
        type: "staff",
        status: "unread",
    },
    {
        id: "staff-2",
        name: "Mickey Mouse (Vệ Sinh Chuột)",
        lastMessage: "Khách vừa feedback dọn sạch bóng hang động, em đã chụp ảnh nghiệm thu.",
        time: "Hôm qua",
        type: "staff",
        status: "read",
    },
    {
        id: "customer-1",
        name: "Thủy Thủ Mặt Trăng",
        lastMessage: "Shop ơi, mình muốn đổi lịch tắm combo cho bé mèo Luna sang 3h chiều nhé.",
        time: "11:30",
        type: "customer",
        status: "unread",
    },
    {
        id: "customer-2",
        name: "Độc Cô Cầu Bại",
        lastMessage: "Đặt gói dọn dẹp bang hội định kỳ 3 tháng thì có tặng thêm vò rượu nào không?",
        time: "09:15",
        type: "customer",
        status: "read",
    },
    {
        id: "customer-3",
        name: "Doraemon",
        lastMessage: "Mẫu móng đính đá có chịu được nhiệt khi tớ thò tay vào túi thần kỳ không bạn?",
        time: "2 ngày trước",
        type: "customer",
        status: "read",
    },
    {
        id: "customer-4",
        name: "Đào Hoa đảo chủ",
        lastMessage: "Mẫu móng đính đá có chịu được nhiệt khi tớ thò tay vào túi thần kỳ không bạn?",
        time: "2 ngày trước",
        type: "customer",
        status: "read",
    },
];

export default function Messages() {
    const [activeTab, setActiveTab] = useState("customer"); // 'customer' hoặc 'staff'
    const [subFilter, setSubFilter] = useState("all"); // 'all', 'unread', 'read'
    const [selectedChat, setSelectedChat] = useState(mockChats[0]);
    const [messageInput, setMessageInput] = useState("");

    // Tách biệt kênh chat nội bộ luôn ở trên cùng
    const internalChats = mockChats.filter((chat) => chat.type === "internal");

    // Lọc danh sách tin nhắn phía dưới theo tab và bộ lọc đã chọn
    const filteredChats = mockChats.filter((chat) => {
        if (chat.type === "internal") return false;
        if (chat.type !== activeTab) return false;

        if (subFilter === "unread") return chat.status === "unread";
        if (subFilter === "read") return chat.status === "read";
        return true;
    });

    return (
        <div className="h-[calc(100vh-120px)] flex bg-white rounded-2xl shadow-sm border border-sky/30 overflow-hidden">

            {/* ================= BÊN TRÁI: DANH SÁCH CHAT ================= */}
            <div className="w-85 md:w-96 flex flex-col border-r border-sky/40 bg-white shrink-0">

                {/* Tùy chọn lớn: Khách hàng & Nhân viên */}
                <div className="p-4 border-b border-sky/20 flex gap-2">
                    <button
                        onClick={() => { setActiveTab("customer"); setSubFilter("all"); }}
                        className={`flex-1 py-2.5 px-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTab === "customer"
                            ? "bg-teal text-white shadow-sm"
                            : "bg-beige text-teal hover:bg-sky/40"
                            }`}
                    >
                        <User className="w-4 h-4" />
                        Khách hàng
                    </button>
                    <button
                        onClick={() => { setActiveTab("staff"); setSubFilter("all"); }}
                        className={`flex-1 py-2.5 px-3 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTab === "staff"
                            ? "bg-teal text-white shadow-sm"
                            : "bg-beige text-teal hover:bg-sky/40"
                            }`}
                    >
                        <Users className="w-4 h-4" />
                        Nhân viên
                    </button>
                </div>

                {/* Bộ lọc con: Tất cả, Chưa đọc, Đã đọc */}
                <div className="px-4 py-2 border-b border-sky/20 flex gap-4 text-xs font-semibold text-teal/80 bg-beige/20">
                    <button
                        onClick={() => setSubFilter("all")}
                        className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === "all" ? "border-navy text-navy font-bold" : "border-transparent hover:text-navy"
                            }`}
                    >
                        Tất cả
                    </button>
                    <button
                        onClick={() => setSubFilter("unread")}
                        className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === "unread" ? "border-navy text-navy font-bold" : "border-transparent hover:text-navy"
                            }`}
                    >
                        Chưa đọc
                    </button>
                    <button
                        onClick={() => setSubFilter("read")}
                        className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === "read" ? "border-navy text-navy font-bold" : "border-transparent hover:text-navy"
                            }`}
                    >
                        Đã đọc
                    </button>
                </div>

                {/* Danh sách cuộn tin nhắn */}
                <div className="flex-1 overflow-y-auto divide-y divide-sky/10">

                    {/* TÁCH BIỆT: KÊNH CHAT NỘI BỘ (GHIM LÊN ĐẦU) */}
                    <div className="bg-beige/40 border-b border-sky/20">
                        <div className="px-4 pt-3 pb-1 flex items-center gap-1.5 text-[11px] font-bold text-black/70 uppercase">
                            <Pin className="w-3 h-3 text-teal rotate-45" />
                            Nhóm nội bộ
                        </div>
                        {internalChats.map((chat) => (
                            <div
                                key={chat.id}
                                onClick={() => setSelectedChat(chat)}
                                className={`p-4 flex items-center gap-3 cursor-pointer transition-all ${selectedChat.id === chat.id
                                    ? "bg-sky/40 text-navy"
                                    : "hover:bg-sky/20"
                                    }`}
                            >
                                <div className="w-10 h-10 rounded-xl bg-teal/20 text-teal flex items-center justify-center font-bold shrink-0">
                                    <Sparkles className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline">
                                        <h4 className="text-sm font-bold text-navy truncate">{chat.name}</h4>
                                        <span className="text-xs text-teal/70 font-medium">{chat.time}</span>
                                    </div>
                                    <p className="text-xs text-teal truncate mt-0.5 font-medium">{chat.lastMessage}</p>
                                </div>
                                {chat.status === "unread" && (
                                    <div className="w-2.5 h-2.5 bg-red-500 rounded-full shrink-0 shadow-sm"></div>
                                )}
                            </div>
                        ))}
                    </div>

                    {/* DANH SÁCH CHAT SAU KHI LỌC */}
                    <div className="px-4 pt-4 pb-1 text-[11px] font-bold text-teal/80 uppercase">
                        Sớ tin nhắn gần đây
                    </div>

                    {filteredChats.length > 0 ? (
                        filteredChats.map((chat) => (
                            <div
                                key={chat.id}
                                onClick={() => setSelectedChat(chat)}
                                className={`p-4 flex items-center gap-3 cursor-pointer transition-all ${selectedChat.id === chat.id
                                    ? "bg-sky/20 text-navy"
                                    : "hover:bg-beige/30"
                                    }`}
                            >
                                <div className="w-10 h-10 rounded-full bg-sky text-navy font-bold text-sm flex items-center justify-center uppercase shrink-0">
                                    {chat.name.charAt(0)}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline">
                                        <h4 className={`text-sm truncate ${chat.status === "unread" ? "font-bold text-navy" : "font-medium text-navy/80"}`}>
                                            {chat.name}
                                        </h4>
                                        <span className="text-xs text-teal/60">{chat.time}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-1.5 mt-1">
                                        <p className={`text-xs truncate flex-1 ${chat.status === "unread" ? "text-navy font-semibold" : "text-teal/80"}`}>
                                            {chat.lastMessage}
                                        </p>
                                    </div>
                                </div>

                                {chat.status === "unread" && (
                                    <div className="w-2.5 h-2.5 bg-red-500 rounded-full shrink-0 shadow-sm"></div>
                                )}
                            </div>
                        ))
                    ) : (
                        <div className="p-8 text-center text-sm text-teal/50 flex flex-col items-center gap-2">
                            <MessageSquare className="w-8 h-8 text-sky" />
                            Yên bình quá, không có ai gửi thư bồ câu cả.
                        </div>
                    )}
                </div>
            </div>

            {/* ================= BÊN PHẢI: KHUNG CHI TIẾT CHAT ================= */}
            <div className="flex-1 flex flex-col bg-beige/10">
                {selectedChat ? (
                    <>
                        {/* Header phòng chat */}
                        <div className="p-4 border-b border-sky/30 bg-white flex items-center justify-between shadow-xs">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-navy text-white flex items-center justify-center font-bold shadow-inner">
                                    {selectedChat.type === "internal" ? <Sparkles className="w-5 h-5" /> : selectedChat.name.charAt(0)}
                                </div>
                                <div>
                                    <h3 className="text-sm md:text-base font-bold text-navy">{selectedChat.name}</h3>
                                    <div className="flex items-center text-xs text-teal font-medium gap-1">
                                        <span>
                                            {selectedChat.type === "internal"
                                                ? "Hệ thống truyền tin mật"
                                                : selectedChat.type === "staff"
                                                    ? "Nhân viên"
                                                    : "Khách hàng"}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Vùng hội thoại hiển thị tin nhắn */}
                        <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-4">

                            {/* Tin nhắn từ người bên kia gửi tới */}
                            <div className="flex gap-3 max-w-[75%]">
                                <div className="w-8 h-8 rounded-full bg-sky shrink-0 flex items-center justify-center text-xs font-bold text-navy">
                                    {selectedChat.name.charAt(0)}
                                </div>
                                <div className="bg-white p-3 rounded-2xl rounded-tl-none border border-sky/20 shadow-xs">
                                    <p className="text-sm text-navy leading-relaxed">{selectedChat.lastMessage}</p>
                                    <span className="text-[10px] text-teal/50 block text-right mt-1 font-medium">{selectedChat.time}</span>
                                </div>
                            </div>

                            {/* Tin nhắn phản hồi của bạn (Tổng đài điều phối võ lâm) */}
                            <div className="flex gap-3 max-w-[75%] ml-auto flex-row-reverse">
                                <div className="w-8 h-8 rounded-full bg-navy shrink-0 flex items-center justify-center text-xs font-bold text-white shadow-sm">
                                    Ad
                                </div>
                                <div className="bg-teal text-white p-3 rounded-2xl rounded-tr-none shadow-md">
                                    <p className="text-sm leading-relaxed">
                                        Bọn tao có thể giúp gì cho anh chị ?                                    </p>
                                    <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-sky/70 font-medium">
                                        <span>Vừa xong</span>
                                        <CheckCheck className="w-3 h-3" />
                                    </div>
                                </div>
                            </div>

                        </div>

                        {/* Khung gửi tin nhắn nhanh */}
                        <div className="p-4 bg-white border-t border-sky/30 flex gap-3 items-center">
                            <input
                                type="text"
                                placeholder="Nhập mật thư trao đổi với các đồng chí..."
                                value={messageInput}
                                onChange={(e) => setMessageInput(e.target.value)}
                                className="flex-1 px-4 py-3 bg-beige/30 border border-sky/30 rounded-xl text-sm text-navy placeholder:text-teal/40 focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal transition-all"
                            />
                            <button className="p-3 bg-navy text-white rounded-xl hover:bg-navy/90 active:scale-95 transition-all shadow-md flex items-center justify-center cursor-pointer">
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-teal/50 gap-2">
                        <MessageSquare className="w-10 h-10 text-sky animate-pulse" />
                        <p className="text-sm font-medium">Chọn một bằng hữu để bắt đầu đàm đạo</p>
                    </div>
                )}
            </div>

        </div>
    );
}