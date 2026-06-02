import { Award, Briefcase, Mail, Pencil, Phone, ShieldCheck, Star, Users } from "lucide-react";
import { useState } from "react";

export default function StaffProfile() {
    const [imgError, setImgError] = useState(false);

    return (
        <div className="max-w-7xl mx-auto space-y-2 p-2">

            {/* Header Section */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-sky/30 pb-2">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-navy">Thông tin cá nhân</h1>
            </div>
                <button className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky/80 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-navy shadow-xs transition-all duration-150 hover:bg-beige/40 active:scale-[0.98] cursor-pointer">
                    <Pencil size={13} className="text-teal" /> Chỉnh sửa hồ sơ
                </button>
            </div>

            {/* Main Content Grid */}
            <div className="grid gap-2 md:grid-cols-[2fr_1fr]">

                {/* Left Column: Detailed Info */}
                <div className="rounded-2xl border border-sky/40 bg-white p-5 sm:p-6 shadow-xs hover:shadow-sm transition-shadow">

                    {/* Avatar & Name */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <div className="relative mx-auto sm:mx-0 flex-shrink-0">
                            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-full border-2 border-sky bg-sky/10 overflow-hidden shadow-xs flex items-center justify-center">
                                {!imgError ? (
                                    <img
                                        src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop"
                                        alt="Nguyễn Thị Ngọc Thảo"
                                        className="h-full w-full object-cover"
                                        onError={() => setImgError(true)}
                                    />
                                ) : (
                                    <span className="text-2xl font-bold text-navy">NT</span>
                                )}
                            </div>
                            <span className="absolute bottom-1 right-1 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" title="Đang hoạt động"></span>
                        </div>
                        <div className="text-center sm:text-left">

                            <h2 className="text-lg sm:text-xl font-bold text-navy mt-1 tracking-tight">Nguyễn Thị Ngọc Thảo</h2>
                            <p className="text-xs sm:text-sm font-medium text-teal mt-0.5">Nhân viên tại <span className="font-semibold text-navy">Ocean HomeCare</span></p>
                        </div>
                    </div>

                    {/* Information Grid */}
                    <div className="mt-6 grid gap-3 sm:grid-cols-2">

                        {/* Email */}
                        <div className="rounded-xl bg-beige/25 p-4 border border-sky/10 hover:border-sky/30 transition-colors">
                            <div className="flex items-center gap-1.5 text-teal">
                                <Mail size={12} />
                                <p className="text-[10px] font-bold">Email</p>
                            </div>
                            <p className="mt-1 text-xs sm:text-xs font-semibold text-navy break-all">thao.nguyen@ocean.com</p>
                        </div>

                        {/* Phone */}
                        <div className="rounded-xl bg-beige/25 p-4 border border-sky/10 hover:border-sky/30 transition-colors">
                            <div className="flex items-center gap-1.5 text-teal">
                                <Phone size={12} />
                                <p className="text-[10px] font-bold">Số điện thoại</p>
                            </div>
                            <p className="mt-1 text-xs sm:text-xs font-semibold text-navy">0909 123 456</p>
                        </div>

                        {/* Experience */}
                        <div className="rounded-xl bg-beige/25 p-4 border border-sky/10 hover:border-sky/30 transition-colors">
                            <div className="flex items-center gap-1.5 text-teal">
                                <Briefcase size={12} />
                                <p className="text-[10px] font-bold">Kinh nghiệm</p>
                            </div>
                            <p className="mt-1 text-xs sm:text-xs font-semibold text-navy">4 năm kinh nghiệm</p>
                        </div>

                        {/* Skills */}
                        <div className="rounded-xl bg-beige/25 p-4 border border-sky/10 hover:border-sky/30 transition-colors">
                            <div className="flex items-center gap-1.5 text-teal">
                                <Award size={12} />
                                <p className="text-[10px] font-bold text-xs">Kỹ năng</p>
                            </div>
                            <p className="mt-1 text-xs sm:text-xs font-semibold text-navy">Vệ sinh, sửa chữa, chăm sóc khách hàng</p>
                        </div>
                    </div>
                </div>

                {/* Right Column: Status & Stats */}
                <div className="space-y-2">

                    {/* Security Card */}
                    <div className="rounded-2xl border border-sky/40 bg-white p-4 shadow-xs">
                        <div className="flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
                                <ShieldCheck size={16} />
                            </div>
                            <div>
                                <h3 className="text-xs sm:text-sm font-bold text-navy">Trạng thái bảo mật</h3>
                                <p className="text-[11px] sm:text-xs font-medium text-teal leading-relaxed">Tài khoản an toàn và đã xác thực đầy đủ.</p>
                            </div>
                        </div>
                    </div>

                    {/* Stats Card */}
                    <div className="rounded-2xl border border-sky/40 bg-white p-4 shadow-xs">
                        <div className="space-y-3.5">
                            {/* Stat Item 1 */}
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-amber-50 text-amber-500 border border-amber-100">
                                    <Star size={16} fill="currentColor" />
                                </div>
                                <div>

                                    <p className="text-base font-bold text-navy mt-0.5">4.8 <span className="text-[10px] font-normal text-teal">/ 5 điểm</span></p>
                                </div>
                            </div>

                            <hr className="border-sky/20" />

                            {/* Stat Item 2 */}
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-sky/20 text-navy border border-sky/30">
                                    <Users size={16} />
                                </div>
                                <div>

                                    <p className="text-base font-bold text-navy mt-0.5">128 <span className="text-[10px] font-normal text-teal">đơn đã hoàn thành</span></p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
