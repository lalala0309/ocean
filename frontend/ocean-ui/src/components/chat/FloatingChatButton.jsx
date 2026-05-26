import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, X, Send, Maximize2, User } from "lucide-react";

// Dữ liệu mẫu giả lập danh sách hội thoại nhanh
const mockConversations = [
    { id: 1, name: "Cơm quê Dượng Bầu", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80", role: "Dịch vụ nấu ăn tại nhà", active: true },
    { id: 2, name: "Nail TV", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80", role: "Làm nail tại nhà", active: false },
    { id: 3, name: "Pet shop", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80", role: "Spa thú cưng tại nhà", active: false }
];

const FloatingChatButton = () => {
    const navigate = useNavigate();
    const [position, setPosition] = useState({ x: window.innerWidth - 80, y: window.innerHeight - 100 });
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [activeChat, setActiveChat] = useState(mockConversations[0]);

    const isDragging = useRef(false);
    const dragStart = useRef({ x: 0, y: 0 });

    useEffect(() => {
        const handleResize = () => {
            setPosition((prev) => ({
                x: Math.min(prev.x, window.innerWidth - 75),
                y: Math.min(prev.y, window.innerHeight - 75),
            }));
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    const handleMouseDown = (e) => {
        const clientX = e.clientX || e.touches?.[0].clientX;
        const clientY = e.clientY || e.touches?.[0].clientY;
        isDragging.current = false;
        dragStart.current = { x: clientX - position.x, y: clientY - position.y };

        window.addEventListener("mousemove", handleMouseMove);
        window.addEventListener("mouseup", handleMouseUp);
        window.addEventListener("touchmove", handleMouseMove, { passive: false });
        window.addEventListener("touchend", handleMouseUp);
    };

    const handleMouseMove = (e) => {
        isDragging.current = true;
        const clientX = e.clientX || e.touches?.[0].clientX;
        const clientY = e.clientY || e.touches?.[0].clientY;

        let newX = clientX - dragStart.current.x;
        let newY = clientY - dragStart.current.y;

        newX = Math.max(16, Math.min(newX, window.innerWidth - 72));
        newY = Math.max(16, Math.min(newY, window.innerHeight - 72));
        setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
        window.removeEventListener("mousemove", handleMouseMove);
        window.removeEventListener("mouseup", handleMouseUp);
        window.removeEventListener("touchmove", handleMouseMove);
        window.removeEventListener("touchend", handleMouseUp);

        setPosition((prev) => {
            const margin = 16;
            const size = 56;

            const distances = {
                left: prev.x,
                right: window.innerWidth - prev.x - size,
                top: prev.y,
                bottom: window.innerHeight - prev.y - size,
            };

            const nearestEdge = Object.keys(distances).reduce((a, b) =>
                distances[a] < distances[b] ? a : b
            );

            switch (nearestEdge) {
                case "left":
                    return { x: margin, y: prev.y };

                case "right":
                    return {
                        x: window.innerWidth - size - margin,
                        y: prev.y,
                    };

                case "top":
                    return { x: prev.x, y: margin };

                case "bottom":
                    return {
                        x: prev.x,
                        y: window.innerHeight - size - margin,
                    };

                default:
                    return prev;
            }
        });
    };

    const handleButtonClick = (e) => {
        if (isDragging.current) { e.preventDefault(); return; }
        setIsChatOpen(!isChatOpen);
    };

    const handleMaximize = () => {
        setIsChatOpen(false);
        navigate("/user/chat"); // Di chuyển đến trang chat toàn màn hình
    };

    return (
        <>
            {/* NÚT CHAT DRAGGABLE */}
            <div
                onMouseDown={handleMouseDown}
                onTouchStart={handleMouseDown}
                onClick={handleButtonClick}
                style={{
                    left: `${position.x}px`,
                    top: `${position.y}px`,
                    position: "fixed",
                    zIndex: 9999,
                    touchAction: "none"
                }}
                className="w-14 h-14 rounded-full bg-gradient-to-tr from-navy to-teal text-white flex items-center justify-center shadow-lg cursor-pointer active:cursor-grabbing transition-all select-none group"
            >
                <div className="transition-transform duration-300 group-hover:rotate-12">
                    {isChatOpen ? <X size={24} /> : <MessageSquare size={24} />}
                </div>
            </div>

            {/* POPUP HỘP THOẠI CHAT MINI ĐA NĂNG */}
            {isChatOpen && (
                <div
                    style={{
                        left: position.x - 360 > 20 ? `${position.x - 360}px` : "20px",
                        top: position.y - 440 > 80 ? `${position.y - 440}px` : "80px",
                        position: "fixed", zIndex: 9998
                    }}
                    className="w-[400px] h-[420px] bg-white rounded-2xl shadow-2xl border border-sky/40 flex overflow-hidden animate-in fade-in zoom-in-95 duration-200"
                >
                    {/* THANH TRÁI: DANH SÁCH AVATAR ĐỂ ĐỔI CUỘC TRÒ CHUYỆN KHẨN CẤP */}
                    <div className="w-16 bg-beige/60 border-r border-sky/30 flex flex-col items-center py-4 gap-3">
                        <div className="text-[10px] uppercase font-bold text-navy/60 mb-1">Chat</div>
                        {mockConversations.map((chat) => (
                            <button
                                key={chat.id}
                                onClick={() => setActiveChat(chat)}
                                className={`relative group p-0.5 rounded-full transition-all duration-200 ${activeChat.id === chat.id ? 'ring-2 ring-navy' : 'opacity-70 hover:opacity-100'}`}
                                title={chat.name}
                            >
                                <img src={chat.avatar} alt={chat.name} className="w-10 h-10 rounded-full object-cover shadow-sm" />
                                <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white bg-emerald-500`}></span>
                            </button>
                        ))}
                    </div>

                    {/* KHU VỰC CHÍNH ĐOẠN CHAT */}
                    <div className="flex-1 flex flex-col bg-white">
                        {/* Header của Popup */}
                        <div className="bg-navy p-3 text-white flex justify-between items-center shadow-md">
                            <div>
                                <h4 className="font-semibold text-xs tracking-wide line-clamp-1">{activeChat.name}</h4>
                                <p className="text-[10px] text-sky/80 font-light">{activeChat.role}</p>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={handleMaximize}
                                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                                    title="Phóng to toàn màn hình"
                                >
                                    <Maximize2 size={14} />
                                </button>
                                <button
                                    onClick={() => setIsChatOpen(false)}
                                    className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        </div>

                        {/* Nội dung tin nhắn mini */}
                        <div className="flex-1 p-3 bg-beige/20 overflow-y-auto space-y-2 text-xs">
                            <div className="bg-sky/30 p-2.5 rounded-xl rounded-bl-sm text-navy max-w-[85%]">
                                Xin chào, tụi tao có thể giúp gì cho mày ?
                            </div>
                        </div>

                        {/* Ô nhập tin nhắn mini */}
                        <div className="p-2 bg-white border-t border-sky/30 flex gap-1.5 items-center">
                            <input
                                type="text"
                                placeholder="Nhập câu trả lời..."
                                className="flex-1 px-3 py-1.5 bg-beige/40 border border-sky/50 rounded-xl text-xs focus:outline-none focus:border-teal focus:bg-white"
                            />
                            <button className="w-8 h-8 bg-teal text-white rounded-xl flex items-center justify-center hover:bg-navy transition-colors shadow-sm">
                                <Send size={12} />
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default FloatingChatButton;