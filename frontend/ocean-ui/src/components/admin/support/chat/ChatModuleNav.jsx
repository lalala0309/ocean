import { History, MessageSquareWarning, MessagesSquare } from "lucide-react";
import { NavLink } from "react-router-dom";

const ITEMS = [
    { to: "/admin/support/chat/rooms", label: "Phòng chat", icon: MessagesSquare },
    { to: "/admin/support/chat/reports", label: "Báo cáo", icon: MessageSquareWarning },
    { to: "/admin/support/chat/history", label: "Lịch sử xử lý", icon: History },
];

export default function ChatModuleNav() {
    return (
        <div className="mb-3 flex items-center gap-1 border-b border-[#E2E8F0]">
            {ITEMS.map((item) => {
                const Icon = item.icon;

                return (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) => `
                            inline-flex h-10 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors
                            ${
                                isActive
                                    ? "border-[#2F416D] text-[#2F416D]"
                                    : "border-transparent text-[#64748B] hover:text-[#172033]"
                            }
                        `}
                    >
                        <Icon className="h-4 w-4" />
                        {item.label}
                    </NavLink>
                );
            })}
        </div>
    );
}
