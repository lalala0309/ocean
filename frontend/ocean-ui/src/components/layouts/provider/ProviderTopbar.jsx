import {
    Bell,
    UserRound,
    ChevronDown,
    MessageCircle,
} from "lucide-react";

export default function ProviderTopbar() {
    return (
        <header className="h-16 px-8 bg-[#F5EFEB]/90 border-b border-[#C8D9E6] sticky top-0 z-30 backdrop-blur flex items-center justify-between">

            {/* LEFT */}
            <div>
                <p className="text-[12px] font-semibold text-[#567C8D]">
                    Provider Center
                </p>
            </div>


            {/* RIGHT */}
            <div className="flex items-center gap-1">

                {/* MESSAGE */}
                <button className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition">

                    <MessageCircle
                        size={20}
                        className="text-[#2F4156]"
                    />

                    <span className="absolute top-[6px] right-[6px] min-w-[16px] h-[16px] px-1 rounded-full bg-blue-500 text-white text-[9px] flex items-center justify-center">
                        2
                    </span>

                </button>


                {/* NOTIFICATION */}
                <button className="relative w-10 h-10 rounded-xl hover:bg-white/60 flex items-center justify-center transition">

                    <Bell
                        size={20}
                        className="text-[#2F4156]"
                    />

                    <span className="absolute top-[8px] right-[8px] w-[8px] h-[8px] rounded-full bg-red-500" />

                </button>


                {/* USER */}
                <button className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-white/60 transition">

                    <div className="w-10 h-10 rounded-full bg-[#C8D9E6] flex items-center justify-center">

                        <UserRound
                            size={20}
                            className="text-[#2F4156]"
                        />

                    </div>

                    <div className="text-left">

                        <div className="text-[14px] font-bold text-[#2F4156]">
                            Hoàng Trâm
                        </div>

                        <div className="text-[11px] text-[#567C8D]">
                            Nhà cung cấp
                        </div>

                    </div>

                    <ChevronDown
                        size={15}
                        className="text-[#567C8D]"
                    />

                </button>

            </div>

        </header>
    );
}