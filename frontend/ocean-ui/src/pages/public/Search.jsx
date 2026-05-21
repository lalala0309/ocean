import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Star,
    Search,
    MapPin,
    Sparkles,
    User,
    Briefcase,
    Clock,
    X,
    Check,
    TrendingUp,
    DollarSign,
    SlidersHorizontal,
    ThumbsUp
} from "lucide-react";

// Định nghĩa dữ liệu mẫu cho hệ thống đặt dịch vụ
const MOCK_CATEGORIES = [
    { id: "cleaning", label: "Dọn dẹp nhà", icon: "" },
    { id: "plumbing", label: "Sửa điện nước", icon: "" },
    { id: "ac", label: "Sửa điều hòa", icon: "" },
    { id: "pet", label: "Chăm sóc thú cưng", icon: "" }
];

const MOCK_PROVIDERS = [
    {
        id: 1,
        name: "Nguyễn Văn Hùng",
        category: "plumbing",
        categoryLabel: "Sửa điện nước",
        rating: 4.9,
        reviews: 124,
        price: "250.000đ/giờ",
        experience: "5 năm kinh nghiệm",
        verified: true,
        avatar: "https://images.unsplash.com/photo-1540569014015-19a7be504e3a?auto=format&fit=crop&q=80&w=150",
        badges: ["Chuyên nghiệp", "Đúng hẹn"]
    },
    {
        id: 2,
        name: "Trần Thị Mai",
        category: "cleaning",
        categoryLabel: "Dọn dẹp nhà",
        rating: 4.8,
        reviews: 98,
        price: "150.000đ/giờ",
        experience: "3 năm kinh nghiệm",
        verified: true,
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=150",
        badges: ["Tỉ mỉ", "Thân thiện"]
    },
    {
        id: 3,
        name: "Phạm Minh Tuấn",
        category: "ac",
        categoryLabel: "Sửa điều hòa",
        rating: 5.0,
        reviews: 76,
        price: "300.000đ/thiết bị",
        experience: "7 năm kinh nghiệm",
        verified: true,
        avatar: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&q=80&w=150",
        badges: ["Tay nghề cao", "Giá tốt"]
    },
    {
        id: 4,
        name: "Lê Hoàng Yến",
        category: "pet",
        categoryLabel: "Chăm sóc thú cưng",
        rating: 4.7,
        reviews: 45,
        price: "180.000đ/giờ",
        experience: "2 năm kinh nghiệm",
        verified: false,
        avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=150",
        badges: ["Yêu động vật"]
    }
];

export default function App() {
    // Navigation & UI States
    const [currentPage, setCurrentPage] = useState("home"); // home, dashboard
    const [activeTab, setActiveTab] = useState("customer"); // customer, partner
    const [selectedCategory, setSelectedCategory] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");

    // Auth state
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userRole, setUserRole] = useState(null); // 'customer' or 'partner'
    const [userProfile, setUserProfile] = useState(null);
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [authType, setAuthType] = useState("login"); // login, register

    // Interactive Flow States
    const [selectedProvider, setSelectedProvider] = useState(null);
    const [bookingStep, setBookingStep] = useState(0); // 0: select, 1: details, 2: success
    const [bookingDetails, setBookingDetails] = useState({ date: "", time: "", address: "", note: "" });
    const [myBookings, setMyBookings] = useState([]);

    // Toast Notification
    const [toast, setToast] = useState(null);

    const triggerToast = (message, type = "success") => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    // Lọc thợ theo danh mục & ô tìm kiếm
    const filteredProviders = MOCK_PROVIDERS.filter(provider => {
        const matchCategory = selectedCategory === "all" || provider.category === selectedCategory;
        const matchQuery = provider.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            provider.categoryLabel.toLowerCase().includes(searchQuery.toLowerCase());
        return matchCategory && matchQuery;
    });

    return (
        <div className="min-h-screen bg-white text-slate-800 font-sans selection:bg-[#CBD9E6] selection:text-[#2F416D]">
            {/* TOAST NOTIFICATION */}
            <AnimatePresence>
                {toast && (
                    <motion.div
                        initial={{ opacity: 0, y: -50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.9 }}
                        className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-4 rounded-2xl shadow-xl flex items-center gap-3 border ${toast.type === "error"
                            ? "bg-red-50 border-red-200 text-red-800"
                            : "bg-emerald-50 border-emerald-200 text-emerald-800"
                            }`}
                    >
                        {toast.type === "error" ? (
                            <div className="w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center font-bold">!</div>
                        ) : (
                            <Check className="w-5 h-5 text-emerald-600" />
                        )}
                        <span className="font-semibold text-sm">{toast.message}</span>
                    </motion.div>
                )}
            </AnimatePresence>


            <>

                {/* DYNAMIC SEARCH & BOOKING SIMULATOR */}
                <section id="explore" className="py-20 bg-slate-50 border-y border-[#CBD9E6]/30">
                    <div className="max-w-7xl mx-auto px-6">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-12">
                            <div>
                                <h2 className="text-3xl font-extrabold text-[#2F416D]">Tìm kiếm dịch vụ quanh bạn</h2>
                                <p className="text-slate-600 mt-2">Khám phá hàng loạt dịch vụ chất lượng ngay quanh khu vực bạn đang ở</p>
                            </div>

                            {/* Search input */}
                            <div className="w-full md:w-150 relative">
                                <input
                                    type="text"
                                    placeholder="Tìm kiếm dịch vụ..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] bg-white text-sm"
                                />
                                <Search className="absolute left-3 top-3.5 w-4 h-4 text-slate-400" />
                            </div>
                        </div>

                        {/* Category Filter */}
                        <div className="flex flex-wrap gap-3 mb-8">
                            <button
                                onClick={() => setSelectedCategory("all")}
                                className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${selectedCategory === "all"
                                    ? "bg-[#2F416D] text-white"
                                    : "bg-[#F5EFEB] text-[#2F416D] hover:bg-[#CBD9E6]/50"
                                    }`}
                            >
                                Tất cả dịch vụ
                            </button>
                            {MOCK_CATEGORIES.map((cat) => (
                                <button
                                    key={cat.id}
                                    onClick={() => setSelectedCategory(cat.id)}
                                    className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 transition-all ${selectedCategory === cat.id
                                        ? "bg-[#2F416D] text-white"
                                        : "bg-[#F5EFEB] text-[#2F416D] hover:bg-[#CBD9E6]/50"
                                        }`}
                                >
                                    <span>{cat.icon}</span>
                                    {cat.label}
                                </button>
                            ))}
                        </div>

                        {/* Service Providers Grid */}
                        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                            <AnimatePresence>
                                {filteredProviders.length > 0 ? (
                                    filteredProviders.map((provider) => (
                                        <motion.div
                                            key={provider.id}
                                            layout
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                            className="bg-white rounded-2xl border border-[#CBD9E6]/40 p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                                        >
                                            <div>
                                                <div className="flex items-start justify-between">


                                                    <div className="w-14 h-14 rounded-full border border-[#CBD9E6] flex items-center justify-center bg-gray-100">
                                                        <User className="w-7 h-7 text-gray-500" />
                                                    </div>
                                                </div>

                                                <div className="mt-4">
                                                    <span className="text-[10px] font-bold text-[#587C8D] uppercase tracking-wider">{provider.categoryLabel}</span>
                                                    <h3 className="font-bold text-lg text-slate-900 mt-1">{provider.name}</h3>
                                                    <div className="flex items-center gap-1 text-amber-500 text-xs font-bold mt-1">
                                                        <Star className="w-3.5 h-3.5 fill-current" />
                                                        <span>{provider.rating}</span>
                                                        <span className="text-slate-400 font-normal">({provider.reviews} đánh giá)</span>
                                                    </div>
                                                </div>

                                                <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                                                    <div className="flex items-center gap-1.5">
                                                        <Clock className="w-3.5 h-3.5" />
                                                        <span>{provider.experience}</span>
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <MapPin className="w-3.5 h-3.5" />
                                                        <span>Hà Nội / TP. HCM</span>
                                                    </div>
                                                </div>

                                                {/* Badges */}
                                                <div className="flex flex-wrap gap-1 mt-4">
                                                    {provider.badges.map((b, i) => (
                                                        <span key={i} className="bg-[#F5EFEB] text-[#2F416D] text-[10px] font-semibold px-2 py-0.5 rounded">
                                                            {b}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                                                <div>
                                                    <span className="text-[10px] text-slate-400 block">Giá từ:</span>
                                                    <span className="font-bold text-[#2F416D] text-sm">{provider.price}</span>
                                                </div>

                                                <button
                                                    className="bg-[#2F416D] hover:bg-[#587C8D] text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors"
                                                >
                                                    Đặt lịch ngay
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))
                                ) : (
                                    <div className="col-span-full py-12 text-center text-slate-400">
                                        Không tìm thấy nhà cung cấp dịch vụ nào phù hợp với yêu cầu.
                                    </div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </section>
            </>

            {/* MODAL ĐẶT LỊCH THỢ (INTERACTIVE BOOKING MODAL) */}
            <AnimatePresence>
                {selectedProvider && (
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[80] p-4">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-6 relative overflow-hidden"
                        >
                            <button
                                onClick={() => setSelectedProvider(null)}
                                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 bg-[#F5EFEB] rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            {bookingStep === 0 && (
                                <div>
                                    <h3 className="text-xl font-bold text-[#2F416D] mb-4">Chi tiết và lịch hẹn thợ</h3>
                                    <div className="flex gap-4 bg-[#F5EFEB] p-4 rounded-2xl border border-[#CBD9E6] mb-6">
                                        <img src={selectedProvider.avatar} alt="avatar" className="w-14 h-14 rounded-full object-cover" />
                                        <div>
                                            <h4 className="font-bold text-slate-800">{selectedProvider.name}</h4>
                                            <p className="text-xs text-slate-500">{selectedProvider.experience}</p>
                                            <span className="text-xs font-bold text-[#2F416D] block mt-1">{selectedProvider.price}</span>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-xs font-bold text-slate-500 block mb-1">Chọn ngày hẹn *</label>
                                            <input
                                                type="date"
                                                required
                                                value={bookingDetails.date}
                                                onChange={(e) => setBookingDetails({ ...bookingDetails, date: e.target.value })}
                                                className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-bold text-slate-500 block mb-1">Chọn giờ hẹn *</label>
                                            <input
                                                type="time"
                                                required
                                                value={bookingDetails.time}
                                                onChange={(e) => setBookingDetails({ ...bookingDetails, time: e.target.value })}
                                                className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-bold text-slate-500 block mb-1">Địa chỉ thực hiện *</label>
                                            <input
                                                type="text"
                                                placeholder="Số nhà, Tên đường, Quận..."
                                                required
                                                value={bookingDetails.address}
                                                onChange={(e) => setBookingDetails({ ...bookingDetails, address: e.target.value })}
                                                className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                            />
                                        </div>

                                        <div>
                                            <label className="text-xs font-bold text-slate-500 block mb-1">Ghi chú sự cố (Tùy chọn)</label>
                                            <textarea
                                                rows="2"
                                                placeholder="Mô tả qua tình hình gặp phải để thợ chuẩn bị dụng cụ..."
                                                value={bookingDetails.note}
                                                onChange={(e) => setBookingDetails({ ...bookingDetails, note: e.target.value })}
                                                className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-6">
                                        <button
                                            onClick={handleConfirmBooking}
                                            className="w-full bg-[#2F416D] hover:bg-[#587C8D] text-white font-bold py-3.5 rounded-xl transition-all shadow-md"
                                        >
                                            Xác nhận thông tin & Đặt lịch
                                        </button>
                                    </div>
                                </div>
                            )}


                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* MODAL MÔ PHỎNG ĐĂNG NHẬP / ĐĂNG KÝ (AUTH MODAL) */}
            <AnimatePresence>
                {showAuthModal && (
                    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[80] p-4">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            className="bg-white w-full max-w-md rounded-3xl shadow-2xl p-8 relative"
                        >
                            <button
                                onClick={() => setShowAuthModal(false)}
                                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 bg-[#F5EFEB] rounded-full"
                            >
                                <X className="w-5 h-5" />
                            </button>

                            <div className="text-center mb-6">
                                <h3 className="text-2xl font-bold text-[#2F416D]">
                                    {authType === "login" ? "Chào mừng trở lại!" : "Tạo tài khoản bán dịch vụ"}
                                </h3>
                                <p className="text-xs text-slate-500 mt-1">
                                    {authType === "login" ? "Đăng nhập để đặt lịch thợ và theo dõi trạng thái nhanh chóng." : "Trở thành đối tác thợ lành nghề để tăng doanh thu."}
                                </p>
                            </div>

                            <form onSubmit={handleAuthSubmit} className="space-y-4">
                                {authType === "register" && (
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 block mb-1">Họ và tên của bạn</label>
                                        <input
                                            type="text"
                                            placeholder="Nguyễn Văn A"
                                            required
                                            className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="text-xs font-bold text-slate-500 block mb-1">Địa chỉ Email</label>
                                    <input
                                        type="email"
                                        placeholder="example@gmail.com"
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-bold text-slate-500 block mb-1">Mật khẩu</label>
                                    <input
                                        type="password"
                                        placeholder="••••••••"
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-[#CBD9E6] focus:outline-none focus:ring-2 focus:ring-[#587C8D] text-sm"
                                    />
                                </div>

                                {authType === "register" && (
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 block mb-1">Chọn vai trò tham gia</label>
                                        <div className="grid grid-cols-2 gap-3 mt-1">
                                            <label className="border border-[#CBD9E6] rounded-xl p-3 flex items-center gap-2 cursor-pointer hover:bg-slate-50">
                                                <input type="radio" name="role" defaultChecked />
                                                <span className="text-xs font-bold text-slate-700">Khách gọi dịch vụ</span>
                                            </label>
                                            <label className="border border-[#CBD9E6] rounded-xl p-3 flex items-center gap-2 cursor-pointer hover:bg-slate-50">
                                                <input type="radio" name="role" />
                                                <span className="text-xs font-bold text-slate-700">Thợ / Đối tác</span>
                                            </label>
                                        </div>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="w-full bg-[#2F416D] hover:bg-[#587C8D] text-white font-bold py-3.5 rounded-xl transition-all shadow-md mt-2 text-sm"
                                >
                                    {authType === "login" ? "Xác nhận đăng nhập" : "Đăng ký thành viên"}
                                </button>
                            </form>

                            <div className="text-center mt-6 text-xs text-slate-500">
                                {authType === "login" ? (
                                    <span>
                                        Chưa có tài khoản?{" "}
                                        <button onClick={() => setAuthType("register")} className="text-[#2F416D] font-bold hover:underline">
                                            Đăng ký ngay
                                        </button>
                                    </span>
                                ) : (
                                    <span>
                                        Đã có tài khoản sẵn?{" "}
                                        <button onClick={() => setAuthType("login")} className="text-[#2F416D] font-bold hover:underline">
                                            Đăng nhập tại đây
                                        </button>
                                    </span>
                                )}
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}