import { X } from "lucide-react";

export default function NotificationSidebar({ sidebarRef, isOpen, onClose, sections }) {
    return (
        <div
            ref={sidebarRef}
            className={`
                fixed
                /* Luôn cách topbar 64px trên cả mobile và desktop để không che topbar */
                top-[64px]
                right-0
                /* Chiều cao trừ đi 64px của topbar trên toàn bộ thiết bị */
                h-[calc(100vh-64px)]
                /* Mobile: Chiếm hết chiều rộng (w-full) | Desktop: Thu về 350px (sm:w-[350px]) */
                w-full sm:w-[350px]
                bg-beige
                shadow-2xl
                z-40
                flex
                flex-col
                transition-transform
                duration-300
                ease-in-out
                text-navy
                /* Mobile: bỏ border trái vì đã tràn màn hình | Desktop: hiện border trái */
                border-l-0 sm:border-l
                border-sky/20
                ${isOpen ? "translate-x-0" : "translate-x-full"}
            `}
        >
            {/* Header của Sidebar - Giảm py-2 xuống py-1.5 */}
            <div className="px-4 py-1.5 border-b border-sky/20 flex justify-between items-center bg-beige sticky top-0 z-10">
                <div>
                    <h3 className="font-black text-navy text-sm tracking-tight">Thông báo</h3>
                    <button className="text-[10px] font-bold text-teal hover:text-navy hover:underline block text-left">
                        Đánh dấu tất cả đã đọc
                    </button>
                </div>
                <button
                    onClick={onClose}
                    className="p-1 rounded-lg hover:bg-sky/20 text-teal hover:text-navy transition-colors"
                >
                    <X size={14} />
                </button>
            </div>

            {/* Danh sách thông báo */}
            <div className="flex-1 overflow-y-auto bg-white scrollbar-thin">
                {sections.map((section, sIdx) => (
                    <div key={sIdx} className="border-b border-sky/10 last:border-none">
                        {/* Section tiêu đề ngày tháng - Giảm py-2 xuống py-1 */}
                        <div className="px-4 py-1 bg-beige/40 text-[9px] font-bold text-teal tracking-wider sticky top-0 backdrop-blur-xs z-5 border-b border-sky/5">
                            {section.title}
                        </div>

                        {/* Khối danh sách thẻ */}
                        <div className="divide-y divide-sky/10">
                            {section.items.map((noti) => (
                                <div
                                    key={noti.id}
                                    className={`
                                        px-3.5
                                        py-1.5
                                        flex
                                        gap-3
                                        transition-all
                                        cursor-pointer
                                        relative
                                        items-start
                                        ${noti.isUnread
                                            ? 'bg-teal/10 hover:bg-teal/15' // CHƯA ĐỌC: Nền màu Teal nhạt của bạn
                                            : 'bg-white hover:bg-beige/30'  // ĐÃ ĐỌC: Nền màu Trắng nguyên bản
                                        }
                                    `}
                                >
                                    {/* Avatar & Badge thu nhỏ gọn gàng */}
                                    <div className="relative shrink-0 select-none mt-0.5">
                                        <img
                                            src={noti.avatar}
                                            alt="Avatar"
                                            className="w-9 h-9 rounded-full object-cover border border-sky/30"
                                        />
                                        <div className={`absolute -bottom-0.5 -right-0.5 p-0.5 rounded-full ${noti.badgeBg} border border-white shadow-xs`}>
                                            {noti.badgeIcon}
                                        </div>
                                    </div>

                                    {/* Nội dung thông báo - Giảm spacing, font đồng bộ hệ màu */}
                                    <div className="flex-1 min-w-0 pr-4"> {/* pr-4 giúp text không bị đè lên chấm đỏ */}
                                        <p className={`text-xs mb-0.5 text-navy tracking-tight leading-snug ${noti.isUnread ? 'font-black' : 'font-semibold text-navy/80'}`}>
                                            {noti.title}
                                        </p>
                                        <p className="text-[11px] leading-normal text-teal mb-0.5">
                                            {noti.content}
                                        </p>
                                        <span className="text-[10px] font-medium text-teal/60">
                                            {noti.time}
                                        </span>
                                    </div>

                                    {/* Chấm tròn báo hiệu chưa đọc phía sau (Đổi sang màu đỏ chuẩn) */}
                                    {noti.isUnread && (
                                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-red-500 rounded-full shrink-0"></span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {/* Footer cố định dưới đáy Sidebar - Giảm p-3 xuống p-2 */}
            <div className="p-2 border-t border-sky/20 bg-beige shrink-0 pb-safe"> {/* pb-safe tối ưu cho các máy có thanh điều hướng vuốt (như iPhone) */}
                <button className="text-xs font-bold bg-white hover:bg-sky/20 text-navy py-2 w-full rounded-xl border border-sky/20 shadow-xs transition-all block text-center">
                    Xem toàn bộ lịch sử
                </button>
            </div>
        </div>
    );
}
