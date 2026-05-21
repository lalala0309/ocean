import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";

import IndexImage from "../../assets/images/index/index.png"
import ForCustomer from "../../assets/images/index/forCustomer.png"
import ForProvider from "../../assets/images/index/forProvider.png"
import {
    Calendar,
    ShieldCheck,
    Smartphone,
    ArrowRight,
    User,
    Briefcase,
    X,
    Menu,
    ChevronRight,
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
    const navigate = useNavigate();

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

    // Xử lý đăng nhập giả lập
    const handleAuthSubmit = (e) => {
        e.preventDefault();
        if (authType === "login") {
            setIsLoggedIn(true);
            setUserRole("customer");
            setUserProfile({ name: "Nguyễn Minh Anh", email: "minhanh@gmail.com", avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=150" });
            triggerToast("Chào mừng bạn quay trở lại với ServiceMarket!");
        } else {
            setIsLoggedIn(true);
            setUserRole("customer");
            setUserProfile({ name: "Thành viên mới", email: "newuser@gmail.com", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=150" });
            triggerToast("Đăng ký tài khoản thành công!");
        }
        setShowAuthModal(false);
    };

    // Hoàn tất đặt lịch
    const handleConfirmBooking = () => {
        if (!bookingDetails.date || !bookingDetails.time || !bookingDetails.address) {
            triggerToast("Vui lòng điền đầy đủ thông tin đặt lịch!", "error");
            return;
        }

        const newBooking = {
            id: Date.now(),
            provider: selectedProvider,
            ...bookingDetails,
            status: "Đang chờ thợ xác nhận",
            price: selectedProvider.price
        };

        setMyBookings([newBooking, ...myBookings]);
        setBookingStep(2);
        triggerToast("Yêu cầu đặt lịch của bạn đã được gửi!");
    };

    return (
        <div className="min-h-screen bg-white text-slate-800 font-sans selection:bg-[#CBD9E6] selection:text-[#2F416D]">
            {/* KHAI BÁO BẢNG MÀU DẠNG CSS VARIABLES ĐỂ DÙNG TRONG SUỐT APP */}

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


            {/* RENDER PAGES DYNAMICALLY */}
            {currentPage === "home" ? (
                <>
                    {/* HERO SECTION */}
                    <section className="relative max-w-7xl mx-auto py-16 lg:py-15 grid lg:grid-cols-12 gap-5 items-center overflow-hidden">
                        <div className="absolute top-20 right-0 w-72 h-72 bg-[#CBD9E6]/30 rounded-full blur-3xl -z-10" />
                        <div className="absolute bottom-10 left-10 w-96 h-96 bg-[#F5EFEB] rounded-full blur-3xl -z-10" />

                        <motion.div
                            className="lg:col-span-7 space-y-6"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.7, ease: "easeOut" }}
                        >
                            <h1 className="text-3xl md:text-3xl lg:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                                Kinh doanh dịch vụ cùng
                                <span className="text-teal font-black block mt-2 relative inline-block">
                                    Nền tảng Ocean
                                    <span className="absolute bottom-2 left-0 w-full h-[8px] bg-[#CBD9E6]/60 -z-10"></span>
                                </span>
                            </h1>

                            <p className="text-slate-600 text-lg md:text-base font-normal max-w-xl leading-relaxed">
                                Kết nối khách hàng và hàng trăm nhà cung cấp dịch vụ uy tín trong một nền tảng duy nhất. Đặt lịch nhanh chóng, quản lý dễ dàng và thanh toán minh bạch.
                            </p>

                            <div className="pt-4 flex flex-col sm:flex-row gap-4">
                                <a href="#explore">
                                    <button
                                        onClick={() => navigate("/service-registration")}
                                        className="w-full sm:w-auto rounded-xl px-8 py-4 bg-teal hover:bg-navy text-white font-semibold transition-all shadow-lg shadow-[#2F416D]/20 flex items-center justify-center gap-2 group">
                                        Đăng ký kinh doanh
                                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                    </button>
                                </a>

                                <a href="#how" className="w-full sm:w-auto text-center px-8 py-[14px] rounded-xl border-2 border-[#CBD9E6] text-[#2F416D] font-semibold hover:bg-[#F5EFEB] hover:border-[#F5EFEB] transition-all">
                                    Tìm hiểu thêm
                                </a>
                            </div>
                        </motion.div>

                        {/* Hero Visual Showcase */}
                        <motion.div
                            className="w-screen "
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.7, delay: 0.2 }}
                        >
                            <div className="grid grid-cols-3 gap-4 relative">
                                <img
                                    src={IndexImage}
                                    className="w-full"
                                />
                            </div>
                        </motion.div>
                    </section>

                    {/* FEATURES SECTION */}
                    <section id="features" className="py-24 bg-sky">
                        <div className="max-w-7xl mx-auto px-6">
                            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                                <h2 className="text-3xl md:text-3xl font-extrabold text-navy">
                                    Vì sao đối tác chọn chúng tôi?
                                </h2>
                                <p className="text-slate-600 text-sm md:text-base">Chúng tôi xây dựng hệ sinh thái công nghệ giúp tối ưu hóa quy trình vận hành và tiếp cận khách hàng hiệu quả.</p>
                            </div>

                            <div className="grid md:grid-cols-3 gap-8">
                                {[
                                    {
                                        t: "Nhanh chóng & Linh hoạt",
                                        d: "Nhận yêu cầu và kết nối dịch vụ chỉ trong vài giây trong bán kinh khu vực khách hàng.",
                                        icon: <Smartphone className="w-6 h-6 text-[#2F416D]" />,
                                        bg: "bg-[#CBD9E6]/40"
                                    },
                                    {
                                        t: "Minh bạch & Uy tín",
                                        d: "Hệ thống xác nhận hoành thành hai chiều, giúp xây dựng hồ sơ năng lực đáng tin cậy cho bạn.",
                                        icon: <ShieldCheck className="w-6 h-6 text-[#587C8D]" />,
                                        bg: "bg-[#587C8D]/10"
                                    },
                                    {
                                        t: "Tiện lợi tối đa",
                                        d: "Quản lý doanh thu, lịch hẹn, thông tin khách hàng toàn diện ngay trên một ứng dụng duy nhất.",
                                        icon: <Calendar className="w-6 h-6 text-slate-700" />,
                                        bg: "bg-[#587C8D]/10"
                                    },
                                ].map((item, i) => (
                                    <motion.div
                                        key={i}
                                        className="bg-white p-8 rounded-3xl shadow-sm border border-[#CBD9E6]/20 hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col items-start gap-4"
                                        whileInView={{ opacity: 1, y: 0 }}
                                        initial={{ opacity: 0, y: 20 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: i * 0.1 }}
                                    >
                                        <div className={`p-4 rounded-2xl ${item.bg}`}>
                                            {item.icon}
                                        </div>
                                        <h3 className="font-bold text-xl text-[#2F416D]">{item.t}</h3>
                                        <p className="text-slate-600 text-sm leading-relaxed">{item.d}</p>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* HOW IT WORKS */}
                    <section id="how" className="py-20 bg-white">
                        <div className="max-w-7xl mx-auto px-6">
                            <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                                <h2 className="text-3xl font-extrabold text-[#2F416D]">Cách Ocean vận hành</h2>
                                <p className="text-slate-600 text-sm">Chỉ mất 3 bước đơn giản để nhà cung cấp có việc và khách được đáp ứng nhu cầu</p>
                            </div>

                            <div className="grid md:grid-cols-3 gap-8 relative">
                                {/* Connecting line */}
                                <div className="hidden md:block absolute top-1/2 left-[15%] right-[15%] h-0.5 bg-[#CBD9E6] -z-10" />

                                {[
                                    { step: "01", t: "Tìm và Đặt dịch vụ", d: "Khách hàng lựa nhà cung cấp dịch vụ theo giá cả, đánh giá và khoảng cách địa lý." },
                                    { step: "02", t: "Thực hiện và Kiểm tra", d: "Nhà cung cấp dịch vụ xác nhận đơn trực tiếp địa điểm xử lý công việc theo khung giờ đã thống nhất." },
                                    { step: "03", t: "Thanh toán và Đánh giá", d: "Thanh toán trực tiếp hoặc trực tuyến và để lại phản hồi để nâng cao chất lượng." },
                                ].map((item, i) => (
                                    <div key={i} className="bg-white border border-[#CBD9E6]/40 p-8 rounded-2xl text-center shadow-sm relative hover:shadow-md transition-all">
                                        <span className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#2F416D] text-white flex items-center justify-center font-bold text-sm shadow-md">
                                            {item.step}
                                        </span>
                                        <h3 className="font-bold text-lg text-[#2F416D] mt-4 mb-2">{item.t}</h3>
                                        <p className="text-slate-500 text-sm">{item.d}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* DYNAMIC BENEFITS SECTION (LỢI ÍCH) */}
                    <section id="benefit" className="py-20 bg-gradient-to-b from-[#F5EFEB]/50 to-white">
                        <div className="max-w-7xl mx-auto px-6">
                            <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
                                <h2 className="text-3xl font-extrabold text-[#2F416D]">Giá trị to lớn cho cộng đồng người dùng</h2>
                            </div>

                            {/* Tab Switcher */}
                            <div className="flex justify-center mb-12">
                                <div className="bg-[#CBD9E6]/30 p-1.5 rounded-2xl inline-flex gap-2">
                                    <button
                                        onClick={() => setActiveTab("customer")}
                                        className={`px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${activeTab === "customer"
                                            ? "bg-teal text-white shadow"
                                            : "text-slate-600 hover:text-[#2F416D]"
                                            }`}
                                    >
                                        <User className="w-4 h-4" />
                                        Dành cho Khách hàng
                                    </button>
                                    <button
                                        onClick={() => setActiveTab("partner")}
                                        className={`px-6 py-3 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${activeTab === "partner"
                                            ? "bg-teal text-white shadow"
                                            : "text-slate-600 hover:text-[#2F416D]"
                                            }`}
                                    >
                                        <Briefcase className="w-4 h-4" />
                                        Dành cho Nhà cung cấp
                                    </button>
                                </div>
                            </div>

                            {/* Tab Content with animations */}
                            <AnimatePresence mode="wait">
                                {activeTab === "customer" ? (
                                    <motion.div
                                        key="customer"
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        transition={{ duration: 0.3 }}
                                        className="grid md:grid-cols-2 gap-10 items-center"
                                    >
                                        <div className="space-y-6">
                                            <h3 className="text-2xl font-extrabold text-teal">Trải nghiệm dịch vụ tiện nghi tại nhà</h3>
                                            <p className="text-slate-600">Không còn mất thời gian vì dịch vụ thiếu uy tín, Ocean cam kết mang đến trải nghiệm chất lượng và chuyên nghiệp cho bạn.</p>

                                            <div className="space-y-3">
                                                {[
                                                    "Đặt dịch vụ trong thời gian ngắn",
                                                    "Giá cả được báo công khai trước khi làm",
                                                    "Hỗ trợ xử lý khiếu nại khi có tranh chấp"
                                                ].map((txt, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                                                        <span className="w-5 h-5 rounded-full bg-[#587C8D]/20 text-[#587C8D] flex items-center justify-center">✓</span>
                                                        <span>{txt}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="bg-[#CBD9E6]/30 rounded-xl relative">

                                            <img
                                                src={ForCustomer}

                                                className="rounded-2xl w-full h-64 object-cover shadow-md"
                                            />
                                        </div>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="partner"
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        transition={{ duration: 0.3 }}
                                        className="grid md:grid-cols-2 gap-10 items-center"
                                    >
                                        <div className="bg-[#CBD9E6]/30 rounded-xl  relative order-last">

                                            <img
                                                src={ForProvider}
                                                alt="logo"
                                                className="rounded-2xl w-full h-64 object-cover shadow-md"
                                            />

                                        </div>
                                        <div className="space-y-6">
                                            <h3 className="text-2xl font-black text-teal">Tạo nguồn thu nhập ổn định và bền vững</h3>
                                            <p className="text-slate-600">Giúp các nhà cung cấp dịch vụ số hóa công việ. Bạn chỉ cần tập trung làm thật tốt chuyên môn, khách hàng hãy để Ocean kết nối.</p>

                                            <div className="space-y-3">
                                                {[
                                                    "Tiếp cận tập khách hàng liên tục",
                                                    "Thời gian làm việc tự do 100% theo nhu cầu",
                                                    "Sử dụng công cụ quản lý lịch, thu nhập chuyên nghiệp"
                                                ].map((txt, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 text-sm text-slate-700 font-medium">
                                                        <span className="w-5 h-5 rounded-full bg-[#587C8D]/20 text-[#587C8D] flex items-center justify-center">✓</span>
                                                        <span>{txt}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </section>

                    {/* CTA SECTION */}
                    <section className="py-20 max-w-7xl mx-auto px-6">
                        <div className="bg-teal rounded-[2.5rem] p-8 md:p-16 text-center text-white relative overflow-hidden shadow-2xl">
                            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_top_right,rgba(88,124,141,0.3),transparent_50%)]" />
                            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[#CBD9E6]/10 rounded-full blur-2xl" />

                            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
                                <h2 className="text-3xl md:text-4xl lg:text-4xl font-black tracking-tight">
                                    Sẵn sàng bứt phá doanh số ?
                                </h2>
                                <p className="text-[#CBD9E6]/90 text-sm md:text-base max-w-md mx-auto font-light leading-relaxed">
                                    Tham gia cộng đồng Ocean ngay hôm nay để nhận việc chất lượng cao xung quanh bạn
                                </p>

                                <div className="pt-4">
                                    <button
                                        onClick={() => navigate("/service-registration")}
                                        className="px-10 py-5 rounded-xl bg-white text-[#2F416D] font-bold hover:bg-[#CBD9E6] transition-all shadow-lg text-base hover:scale-105"
                                    >
                                        Đăng ký kinh doanh
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>
                </>
            ) : (
                /* VIRTUAL DASHBOARD PAGE - LỊCH SỬ ĐẶT CHỖ MÔ PHỎNG */
                <div className="max-w-4xl mx-auto px-6 py-12">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h1 className="text-2xl font-bold text-[#2F416D]">Lịch trình & Đặt dịch vụ của tôi</h1>
                            <p className="text-slate-500 text-sm">Theo dõi tiến trình hoặc thêm đánh giá mô phỏng cho người giúp việc của bạn.</p>
                        </div>
                        <button
                            onClick={() => setCurrentPage("home")}
                            className="px-4 py-2 border border-[#CBD9E6] rounded-xl text-xs font-semibold text-[#2F416D] hover:bg-[#F5EFEB] transition-colors"
                        >
                            Quay lại trang chủ
                        </button>
                    </div>

                    {myBookings.length === 0 ? (
                        <div className="bg-slate-50 border border-dashed border-[#CBD9E6] rounded-2xl p-12 text-center">
                            <Calendar className="w-12 h-12 text-[#587C8D]/50 mx-auto mb-4" />
                            <h3 className="font-bold text-[#2F416D] mb-1">Chưa có đặt chỗ nào</h3>
                            <p className="text-slate-400 text-sm mb-4">Bạn chưa hoàn tất quy trình đặt lịch nào với thợ sửa chữa.</p>
                            <button
                                onClick={() => setCurrentPage("home")}
                                className="bg-[#2F416D] hover:bg-[#587C8D] text-white text-xs font-bold px-4 py-2 rounded-lg"
                            >
                                Đặt thợ ngay
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {myBookings.map((b) => (
                                <div key={b.id} className="bg-white border border-[#CBD9E6]/50 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                    <div className="flex items-center gap-4">
                                        <img src={b.provider.avatar} alt={b.provider.name} className="w-16 h-16 rounded-full object-cover border border-[#CBD9E6]" />
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-[#587C8D] uppercase tracking-wider bg-[#F5EFEB] px-2 py-0.5 rounded">
                                                    {b.provider.categoryLabel}
                                                </span>
                                                <span className="text-xs bg-amber-50 text-amber-700 font-semibold px-2 py-0.5 rounded border border-amber-200">
                                                    {b.status}
                                                </span>
                                            </div>
                                            <h3 className="font-bold text-slate-800 mt-1">{b.provider.name}</h3>
                                            <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                                                <span>📅 Ngày hẹn: {b.date}</span>
                                                <span>⏰ Giờ: {b.time}</span>
                                            </div>
                                            <span className="text-xs text-slate-400 block mt-1">📍 Địa điểm: {b.address}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-end gap-2 w-full md:w-auto">
                                        <span className="font-bold text-[#2F416D]">{b.price}</span>
                                        <button
                                            onClick={() => {
                                                setMyBookings(myBookings.filter(x => x.id !== b.id));
                                                triggerToast("Đã hủy lịch đặt thợ thành công!");
                                            }}
                                            className="text-xs text-red-500 hover:underline"
                                        >
                                            Hủy dịch vụ
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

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

                            {bookingStep === 2 && (
                                <div className="text-center py-6 space-y-4">
                                    <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto text-2xl animate-bounce">
                                        ✓
                                    </div>
                                    <h3 className="text-xl font-bold text-[#2F416D]">Đặt lịch thành công!</h3>
                                    <p className="text-slate-500 text-sm max-w-xs mx-auto">
                                        Yêu cầu kết nối với **{selectedProvider.name}** đã được hệ thống truyền đi thành công.
                                    </p>
                                    <div className="bg-[#F5EFEB] p-4 rounded-xl text-left text-xs space-y-1.5 text-slate-600">
                                        <div>📅 Ngày hẹn: <span className="font-bold text-[#2F416D]">{bookingDetails.date}</span></div>
                                        <div>⏰ Thời gian: <span className="font-bold text-[#2F416D]">{bookingDetails.time}</span></div>
                                        <div>📍 Địa điểm: <span className="font-bold text-[#2F416D]">{bookingDetails.address}</span></div>
                                    </div>
                                    <div className="pt-4 flex gap-2">
                                        <button
                                            onClick={() => {
                                                setSelectedProvider(null);
                                                setBookingStep(0);
                                                setCurrentPage("dashboard");
                                            }}
                                            className="flex-1 py-3 bg-[#2F416D] hover:bg-[#587C8D] text-white font-bold text-sm rounded-xl"
                                        >
                                            Xem lịch trình của tôi
                                        </button>
                                        <button
                                            onClick={() => {
                                                setSelectedProvider(null);
                                                setBookingStep(0);
                                            }}
                                            className="px-4 py-3 border border-[#CBD9E6] text-slate-600 hover:bg-[#F5EFEB] font-bold text-sm rounded-xl"
                                        >
                                            Đóng
                                        </button>
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

        </div>
    );
}