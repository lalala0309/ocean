import { Bell, ChevronDown, MessageCircle, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const getImageUrl = (url) => {
    if (!url) return "";
    if (url.startsWith("http")) return url;
    return `http://localhost:8081${url}`;
};

export default function StaffTopbar() {
    const navigate = useNavigate();

    const [user, setUser] = useState({
        fullName: "Nhân viên",
        roleDisplay: "Nhân viên",
        avatarUrl: "",
    });

    useEffect(() => {
        const loadUser = () => {
            setUser({
                fullName:
                    localStorage.getItem("fullName") ||
                    localStorage.getItem("userName") ||
                    "Nhân viên",
                roleDisplay:
                    localStorage.getItem("roleDisplay") ||
                    "Nhân viên",
                avatarUrl:
                    localStorage.getItem("avatarUrl") ||
                    localStorage.getItem("userAvatar") ||
                    "",
            });
        };

        loadUser();

        window.addEventListener("storage", loadUser);
        return () => window.removeEventListener("storage", loadUser);
    }, []);

    return (
        <header className="h-16 px-8 bg-[#F5EFEB]/90 border-b border-[#C8D9E6] sticky top-0 z-30 backdrop-blur flex items-center justify-between">
            <div>
                <p className="text-[12px] font-semibold text-[#567C8D]"></p>
            </div>

            <div className="flex items-center gap-1">
                <button
                    type="button"
                    onClick={() => navigate("/staff/messages")}
                    className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition cursor-pointer"
                >
                    <MessageCircle size={20} className="text-[#2F4156]" />
                    <span className="absolute top-[6px] right-[6px] min-w-[16px] h-[16px] px-1 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center">
                        3
                    </span>
                </button>

                <button className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition">
                    <Bell size={20} className="text-[#2F4156]" />
                    <span className="absolute top-[8px] right-[8px] w-[8px] h-[8px] rounded-full bg-red-500" />
                </button>

                <button
                    onClick={() => navigate("/staff/profile")}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/60 transition"
                >
                    <div className="w-10 h-10 rounded-full bg-[#C8D9E6] flex items-center justify-center overflow-hidden">
                        {user.avatarUrl ? (
                            <img
                                src={getImageUrl(user.avatarUrl)}
                                alt={user.fullName}
                                className="w-full h-full object-cover"
                            />
                        ) : (
                            <UserRound size={20} className="text-[#2F4156]" />
                        )}
                    </div>

                    <div className="text-left">
                        <div className="text-[14px] font-bold text-[#2F4156]">
                            {user.fullName}
                        </div>
                        <div className="text-[11px] text-[#567C8D]">
                            Nhân viên
                        </div>
                    </div>

                    <ChevronDown size={15} className="text-[#567C8D]" />
                </button>
            </div>
        </header>
    );
}
