import {
    Camera,
    Check,
    Clock,
    Eye,
    EyeOff,
    Mail,
    Phone,
    ShieldCheck
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
    getProfile,
    updateProfile,
    uploadAvatar,
    uploadCover,
    getRefundAccount,
    updateRefundAccount
} from "../../api/UserApi";

import {
    refreshRefundBankAccount,
    refreshMyRefundBankAccounts,
} from "../../api/PaymentRefundApi";

export default function UserProfile() {
    const navigate = useNavigate();
    const mapGender = (g) => ({
        "MALE": "Nam",
        "FEMALE": "Nữ",
        "OTHER": "Khác",
        "Nam": "Nam",
        "Nữ": "Nữ",
        "Khác": "Khác",
    }[g] || "");
    /*
      * Nhận biết tài khoản Google qua avatar URL
      * googleusercontent.com → ảnh Google → tài khoản Google
      */
    const isGoogleAccount = localStorage.getItem("userAvatar")
        ?.includes("googleusercontent.com") ?? false;
    const DEFAULT_AVATAR =
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80";

    const DEFAULT_COVER =
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80";

    const getImageUrl = (url, fallback) => {
        if (!url) return fallback;
        if (url.startsWith("blob:")) return url;
        if (url.startsWith("http")) return url;

        return `http://localhost:8081${url}`;
    };

    const [userData, setUserData] = useState({
        // ĐỌC từ localStorage thay vì hardcode
        full_name: localStorage.getItem("userName") || "Người dùng",
        email: localStorage.getItem("userEmail") || "",
        avatar_url: localStorage.getItem("userAvatar") || DEFAULT_AVATAR,
        cover_url: DEFAULT_COVER,
        role_id: localStorage.getItem("userRoleDisplay") || "Khách hàng",

        // User tự cập nhật sau
        phone: "",
        gender: "",
        date_of_birth: "",

        // Giữ nguyên
        created_at: "24/01/2025",
        status: "HOẠT ĐỘNG",
        email_verified: true,
        phone_verified: false,
        last_login_at: "27/05/2026 00:15",
        stats: {
            total_bookings: 48,
            total_spending: "18.450.000đ",
            total_reviews: 12,
            total_favorites: 9,
            reputation_score: 95,
            cancellation_rate: "2%"
        },
        violations: [
            {
                id: 1,
                severity: "Nhẹ",
                reason: "Từ chối tiếp nhận dịch vụ Làm nail tại nhà",
                action: "Cảnh cáo toàn hệ thống & Trừ 5 điểm uy tín",
                unlock_at: "Không áp dụng",
                is_active: false
            },
            {
                id: 2,
                severity: "Vừa",
                reason: "Sử dụng ngôn từ không phù hợp trong khu vực bình luận của Dịch vụ nấu ăn.",
                action: "Khóa quyền bình luận và đánh giá dịch vụ trong 7 ngày",
                unlock_at: "03/06/2026 12:00",
                is_active: true
            }
        ]
    });

    // Các trạng thái quản lý giao diện cá nhân
    const [activeTab, setActiveTab] = useState("account");
    const [isEditingBasic, setIsEditingBasic] = useState(false);
    const [showFullPhone, setShowFullPhone] = useState(false);
    const [basicForm, setBasicForm] = useState({ ...userData });
    const [loading, setLoading] = useState(false);
    const [refundForm, setRefundForm] = useState({bankCode: "", accountNumber: "", accountName: "",});
    const [avatarFile, setAvatarFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);

    /*
 * Load profile từ API khi component mount
 * Ghi đè localStorage bằng data thật từ DB
 */
    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const token = localStorage.getItem("token");
                if (!token) {
                    navigate("/login");
                    return;
                }

                const d = await getProfile(token);

                const authId = Number(localStorage.getItem("authId"));

                const refund = await getRefundAccount(
                    token,
                    authId
                );

                const updated = {
                    full_name: d.fullName || localStorage.getItem("userName") || "",
                    email: d.email || localStorage.getItem("userEmail") || "",
                    avatar_url:
                        d.avatarUrl ||
                        localStorage.getItem("userAvatar") ||
                        DEFAULT_AVATAR,

                    cover_url:
                        d.coverUrl ||
                        DEFAULT_COVER,
                    phone: d.phone || "",
                    gender: mapGender(d.gender),
                    date_of_birth: d.dateOfBirth || "",
                    status: d.status === "ACTIVE" ? "HOẠT ĐỘNG" : (d.status || "HOẠT ĐỘNG"),
                    created_at: d.createdAt
                        ? new Date(d.createdAt).toLocaleDateString("vi-VN", {
                            day: "2-digit", month: "2-digit", year: "numeric"
                        })
                        : "Chưa xác định",
                };

                setUserData(prev => ({
                    ...prev,
                    ...updated,

                    stats: {
                        ...prev.stats,

                        reputation_score:
                            d.reputationScore ?? 100,
                    },
                }));
                setBasicForm(prev => ({ ...prev, ...updated }));

                setRefundForm({
                    bankCode: refund.bankCode || "",
                    accountNumber: refund.accountNumber || "",
                    accountName: refund.accountName || "",
                });
                
            } catch (err) {
                if (err.response?.status === 401 || err.response?.status === 403) {
                    localStorage.clear();
                    navigate("/login");
                    return;
                }
                console.error("Lỗi load profile:", err);
            }
        };
        fetchProfile();
    }, []);

    // Thay đổi Avatar & Ảnh bìa
    const handleFileChange = (e, field) => {
        if (isGoogleAccount && field === "avatar_url") return;

        const file = e.target.files[0];
        if (!file) return;

        const previewUrl = URL.createObjectURL(file);

        setUserData(prev => ({
            ...prev,
            [field]: previewUrl
        }));

        if (field === "avatar_url") {
            setAvatarFile(file);
        }

        if (field === "cover_url") {
            setCoverFile(file);
        }
    };

    // Hàm tính tuổi từ ngày sinh
    const calculateAge = (dateString) => {
        const today = new Date();
        const birthDate = new Date(dateString);
        let age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        return age;
    };

    // Định dạng ẩn/hiện số điện thoại bảo mật
    const formatPhone = (phoneStr) => {
        if (!phoneStr) return "";
        if (showFullPhone) return phoneStr;
        return phoneStr.replace(/(\d{4})(\d{3})(\d{3})/, "$1***$3");
    };

    const handleSaveBasicInfo = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem("token");

            /*
             * Tài khoản LOCAL → gửi tất cả field có giá trị
             * Tài khoản GOOGLE → chỉ gửi phone, gender, dateOfBirth
             * Field null/rỗng → không gửi → backend giữ nguyên
             */
            const payload = {};

            if (!isGoogleAccount) {
                if (basicForm.full_name) payload.fullName = basicForm.full_name;
                if (basicForm.email) payload.email = basicForm.email;
            }

            if (basicForm.phone) payload.phone = basicForm.phone;
            if (basicForm.gender) payload.gender = basicForm.gender;
            if (basicForm.date_of_birth) payload.dateOfBirth = basicForm.date_of_birth;

            const d = await updateProfile(token, payload);
            let avatarResult = null;
            let coverResult = null;

            if (avatarFile) {
                avatarResult = await uploadAvatar(token, avatarFile);
            }

            if (coverFile) {
                coverResult = await uploadCover(token, coverFile);
            }
            setUserData(prev => ({
                ...prev,
                full_name: d.fullName || prev.full_name,
                email: d.email || prev.email,
                phone: d.phone || prev.phone,
                gender: d.gender || prev.gender,
                date_of_birth: d.dateOfBirth || prev.date_of_birth,
                avatar_url: avatarResult?.avatarUrl || d.avatarUrl || prev.avatar_url,
                cover_url: coverResult?.coverUrl || d.coverUrl || prev.cover_url,
            }));

            const finalAvatarUrl =
                avatarResult?.avatarUrl || d.avatarUrl || userData.avatar_url;

            if (finalAvatarUrl) {
                localStorage.setItem("userAvatar", finalAvatarUrl);
            }

            setAvatarFile(null);
            setCoverFile(null);

            // Thêm vào handleSaveBasicInfo sau khi setUserData:
            if (d.fullName) {
                localStorage.setItem("fullName", d.fullName);
                localStorage.setItem("userName", d.fullName);
            }


            window.dispatchEvent(new Event("storage")); // ← thông báo Topbar cập nhật
            if (d.email) localStorage.setItem("userEmail", d.email);

            setIsEditingBasic(false);

        } catch (error) {
            if (error.response?.status === 401 || error.response?.status === 403) {
                localStorage.clear();
                navigate("/login");
                return;
            }
            console.error("Lỗi cập nhật:", error);
            alert(error.response?.data?.error || "Cập nhật thất bại!");
        } finally {
            setLoading(false);
        }
    };

    const handleSaveRefundAccount = async () => {
        try {
            const token = localStorage.getItem("token");

            await updateRefundAccount(token, {
                bankCode: refundForm.bankCode,
                accountNumber: refundForm.accountNumber,
                accountName: refundForm.accountName,
            });

            // Đồng bộ tất cả refund đang WAITING_BANK_INFO
            await refreshMyRefundBankAccounts();

            alert("Đã cập nhật tài khoản hoàn tiền thành công.");
        } catch (error) {
            console.error(error);

            alert(
                error.response?.data?.message ||
                "Cập nhật thất bại."
            );
        }
    };

    return (
        <div className="w-full min-h-screen bg-[#f8fafc] text-navy pb-12">

            {/* TẦNG ẢNH BÌA */}
            <div className="w-full h-52 md:h-64 relative bg-navy/20 select-none group">
                <img
                    src={getImageUrl(userData.cover_url, DEFAULT_COVER)}
                    alt="Ảnh bìa"
                    className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy/40 to-transparent"></div>

                <label className="absolute bottom-3 right-4 bg-navy/70 hover:bg-navy text-[11px] font-bold text-white px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-all shadow-sm backdrop-blur-xs">
                    <Camera size={13} />
                    <span>Thay đổi ảnh bìa</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, "cover_url")} />
                </label>
            </div>

            {/* KHÔNG GIAN NỘI DUNG CHÍNH (GIẢM TỶ LỆ KHOẢNG CÁCH -MT VỪA PHẢI) */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-16 relative z-20">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                    {/* ================= BỐ CỤC BÊN TRÁI: HÌNH ẢNH VÀ THÔNG TIN CƠ BẢN + NÚT ĐIỀU HƯỚNG CHUNG KHUNG ================= */}
                    <div className="lg:col-span-4 bg-white border border-sky/15 rounded-xl p-5 shadow-lg relative">

                        {/* Hình ảnh Avatar lớn nằm trên, gọn gàng */}
                        <div className="relative w-28 h-28 mx-auto -mt-14 mb-3 select-none">
                            <img
                                src={getImageUrl(userData.avatar_url, DEFAULT_AVATAR)}
                                alt="Ảnh đại diện"
                                referrerPolicy="no-referrer"
                                className="w-full h-full rounded-full object-cover border-4 border-white shadow-md"
                            />
                            {/* ← Chỉ hiện khi đang edit VÀ không phải Google */}
                            {isEditingBasic && !isGoogleAccount && (
                                <label className="absolute bottom-0 right-0 bg-teal text-white p-2 rounded-full cursor-pointer hover:bg-navy transition-colors shadow-md">
                                    <Camera size={12} />
                                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleFileChange(e, "avatar_url")} />
                                </label>
                            )}
                        </div>

                        {/* HIỂN THỊ THÔNG TIN CƠ BẢN Ở DƯỚI */}
                        {!isEditingBasic ? (
                            <div>
                                <div className="flex items-center justify-center gap-1.5">
                                    <h2 className="text-lg font-extrabold text-navy tracking-tight">{userData.full_name}</h2>
                                </div>
                                {isGoogleAccount && (
                                    <p className="text-[9px] text-amber-500 font-semibold text-center mt-1">
                                        Tài khoản Google
                                    </p>
                                )}

                                <div className="mt-2 space-y-3 text-left text-[11px] border-t border-sky/10 pt-4">
                                    <div className="flex flex-col gap-1">
                                        <span className="text-[10px] font-semibold  text-navy/40">Email</span>
                                        <div className="flex items-center gap-2 text-navy/80 font-semibold bg-slate-50 p-2 rounded-lg border border-sky/5">
                                            <Mail size={13} className="text-teal shrink-0" />
                                            <span className="truncate flex-1">{userData.email}</span>
                                            {userData.email_verified && (
                                                <span className="bg-emerald-50 text-emerald-600 font-bold text-[8px] px-1 py-0.5 rounded border border-emerald-200 flex items-center shrink-0">
                                                    Đã xác thực
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1">
                                        <span className="text-[10px] font-semibold text-navy/40">Số điện thoại</span>
                                        <div className="flex items-center gap-2 text-navy/80 font-semibold bg-slate-50 p-2 rounded-lg border border-sky/5">
                                            <Phone size={13} className="text-teal shrink-0" />
                                            <span className="flex-1">{formatPhone(userData.phone)}</span>
                                            <button
                                                onClick={() => setShowFullPhone(!showFullPhone)}
                                                className="text-teal hover:text-navy p-0.5"
                                            >
                                                {showFullPhone ? <EyeOff size={13} /> : <Eye size={13} />}
                                            </button>
                                            {userData.phone_verified && (
                                                <span className="bg-emerald-50 text-emerald-600 font-bold text-[8px] px-1 py-0.5 rounded border border-emerald-200 flex items-center shrink-0">
                                                    Đã xác thực
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <span className="text-[10px] font-semibold text-navy/40">Giới tính</span>
                                            <span className="font-bold text-navy/80 bg-slate-50 border border-sky/5 p-2 rounded-lg block text-center">{userData.gender}</span>
                                        </div>
                                        <div>
                                            <span className="text-[10px] font-semibold  text-navy/40 block mb-0.5">Ngày sinh</span>
                                            <span className="font-bold text-navy/80 bg-slate-50 border border-sky/5 p-2 rounded-lg block text-center">{userData.date_of_birth}</span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 text-navy/50 text-[11px] border-t border-sky/10 pt-3 justify-center">
                                        <Clock size={11} />
                                        <span>Tham gia: {userData.created_at}</span>
                                    </div>
                                </div>

                                {/* NÚT ĐIỀU HƯỚNG: Có nền, gắn liền vào phần dưới thông tin cơ bản, không lấn lên ảnh bìa */}
                                <div className="mt-4 pt-1">
                                    <button
                                        onClick={() => {
                                            setBasicForm({ ...userData });
                                            setIsEditingBasic(true);
                                        }}
                                        className="w-full bg-teal hover:bg-navy text-white text-[11px] font-bold py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-xs"
                                    >
                                        <span>Chỉnh sửa thông tin cá nhân</span>
                                    </button>
                                </div>
                            </div>
                        ) : (
                            // CHẾ ĐỘ FORM CHỈNH SỬA THÔNG TIN CƠ BẢN
                            <div className="space-y-3 text-[11px] animate-fadeIn">
                                <div className="border-b border-sky/10 pb-1.5 mb-1">
                                    <h3 className="font-black text-xs text-teal">Chỉnh sửa thông tin</h3>
                                    {isGoogleAccount && (
                                        <p className="text-[9px] text-amber-500 font-semibold mt-1">
                                            ⚠️ Tài khoản Google không thể thay đổi tên, email và ảnh đại diện.
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">Họ và tên</label>
                                    <input
                                        type="text"
                                        value={basicForm.full_name}
                                        onChange={e => !isGoogleAccount && setBasicForm({ ...basicForm, full_name: e.target.value })}
                                        disabled={isGoogleAccount}
                                        className={`w-full bg-slate-50 border border-sky/20 rounded-lg p-2 text-navy font-semibold focus:outline-none focus:border-teal ${isGoogleAccount ? "opacity-50 cursor-not-allowed" : ""}`}
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">Email liên hệ</label>
                                    <input
                                        type="email"
                                        value={basicForm.email}
                                        onChange={e => !isGoogleAccount && setBasicForm({ ...basicForm, email: e.target.value })}
                                        disabled={isGoogleAccount}
                                        className={`w-full bg-slate-50 border border-sky/20 rounded-lg p-2 text-navy font-semibold focus:outline-none focus:border-teal ${isGoogleAccount ? "opacity-50 cursor-not-allowed" : ""}`}
                                    />
                                </div>
                                <div>
                                    <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">Số điện thoại</label>
                                    <input
                                        type="text"
                                        value={basicForm.phone}
                                        onChange={e => setBasicForm({ ...basicForm, phone: e.target.value })}
                                        className="w-full bg-slate-50 border border-sky/20 rounded-lg p-2 text-navy font-semibold focus:outline-none focus:border-teal"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">Giới tính</label>
                                        <select
                                            value={basicForm.gender}
                                            onChange={e => setBasicForm({ ...basicForm, gender: e.target.value })}
                                            className="w-full bg-slate-50 border border-sky/20 rounded-lg p-2 text-navy font-semibold focus:outline-none cursor-pointer"
                                        >
                                            <option value="">-- Chọn --</option>
                                            <option value="Nam">Nam</option>
                                            <option value="Nữ">Nữ</option>
                                            <option value="Khác">Khác</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">Ngày sinh</label>
                                        <input
                                            type="date"
                                            value={basicForm.date_of_birth}
                                            onChange={e => setBasicForm({ ...basicForm, date_of_birth: e.target.value })}
                                            className="w-full bg-slate-50 border border-sky/20 rounded-lg p-2 text-navy font-semibold focus:outline-none cursor-pointer"
                                        />
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-2 border-t border-sky/10">
                                    <button
                                        onClick={() => setIsEditingBasic(false)}
                                        disabled={loading}
                                        className="flex-1 border border-teal/20 text-teal hover:bg-slate-50 font-bold py-2 rounded-lg transition-colors"
                                    >
                                        Hủy
                                    </button>
                                    <button
                                        onClick={handleSaveBasicInfo}
                                        className="flex-1 bg-navy hover:bg-teal text-white font-bold py-2 rounded-lg transition-colors flex items-center justify-center gap-1"
                                    >
                                        {loading ? "Đang lưu..." : <><Check size={12} /> Lưu lại</>}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ================= BỐ CỤC BÊN PHẢI: CÁC NỘI DUNG TABS THÔNG TIN KHÁC ================= */}
                    <div className="mt-10 lg:col-span-8 space-y-2">

                        {/* Thanh chọn Tab điều hướng */}
                        <div className="flex border-b border-sky/15 gap-1 overflow-x-auto bg-white p-1 rounded-lg border shadow-2xs">
                            <button
                                onClick={() => setActiveTab("account")}
                                className={`py-2 px-3.5 font-bold text-xs transition-all rounded-md whitespace-nowrap ${activeTab === "account" ? "bg-navy text-white shadow-xs" : "text-teal hover:bg-sky/5"}`}
                            >
                                Trạng thái tài khoản
                            </button>
                            <button
                                onClick={() => setActiveTab("stats")}
                                className={`py-2 px-3.5 font-bold text-xs transition-all rounded-md whitespace-nowrap ${activeTab === "stats" ? "bg-navy text-white shadow-xs" : "text-teal hover:bg-sky/5"}`}
                            >
                                Thống kê hoạt động
                            </button>
                            <button
                                onClick={() => setActiveTab("violations")}
                                className={`py-2 px-3.5 font-bold text-xs transition-all rounded-md whitespace-nowrap ${activeTab === "violations" ? "bg-navy text-white shadow-xs" : "text-teal hover:bg-sky/5"}`}
                            >
                                Vi phạm & Cảnh báo
                            </button>

                            <button
                                onClick={() => setActiveTab("refund")}
                                className={`py-2 px-3.5 font-bold text-xs transition-all rounded-md whitespace-nowrap ${
                                    activeTab === "refund"
                                        ? "bg-navy text-white shadow-xs"
                                        : "text-teal hover:bg-sky/5"
                                }`}
                            >
                                Tài khoản hoàn tiền
                            </button>
                        </div>

                        {/* --- TAB 1: TRẠNG THÁI TÀI KHOẢN --- */}
                        {activeTab === "account" && (
                            <div className="bg-white border border-sky/15 rounded-xl p-5 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-3 animate-fadeIn text-[11px]">
                                <div className="p-3 bg-slate-50/70 rounded-lg flex justify-between items-center border border-sky/5">
                                    <div>
                                        <span className="text-[10px] font-semibold text-teal tracking-wider">Trạng thái hệ thống</span>
                                        <p className="text-[10px] font-bold mt-0.5 text-navy flex items-center gap-1">
                                            <span className={`w-1.5 h-1.5 rounded-full ${userData.status === "HOẠT ĐỘNG" ? "bg-emerald-500 animate-pulse" : "bg-red-500"}`}></span>
                                            {userData.status}
                                        </p>
                                    </div>
                                </div>
                                <div className="p-3 bg-slate-50/70 rounded-lg border border-sky/5">
                                    <span className="text-[10px] font-semibold text-teal tracking-wider">Đăng nhập gần nhất</span>
                                    <p className="text-xs font-bold mt-0.5 text-navy/80">{userData.last_login_at}</p>
                                </div>
                                <div className="p-3 bg-slate-50/70 rounded-lg flex justify-between items-center border border-sky/5">
                                    <div>
                                        <span className="text-[10px] font-semibold text-teal tracking-wider">Xác thực Email</span>
                                        <p className="text-xs font-semibold mt-0.5 text-navy/60 truncate max-w-[170px]">{userData.email}</p>
                                    </div>
                                    <ShieldCheck className={userData.email_verified ? "text-emerald-500" : "text-navy/20"} size={18} />
                                </div>
                                <div className="p-3 bg-slate-50/70 rounded-lg flex justify-between items-center border border-sky/5">
                                    <div>
                                        <span className="text-[10px] font-semibold text-teal tracking-wider">Xác thực số điện thoại</span>
                                        <p className="text-xs font-semibold mt-0.5 text-navy/60">{userData.phone}</p>
                                    </div>
                                    <ShieldCheck className={userData.phone_verified ? "text-emerald-500" : "text-navy/20"} size={18} />
                                </div>
                            </div>
                        )}

                        {/* --- TAB 2: THỐNG KÊ HOẠT ĐỘNG --- */}
                        {activeTab === "stats" && (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 animate-fadeIn text-[11px]">
                                <div className="bg-white border border-sky/10 p-3.5 rounded-xl shadow-2xs">
                                    <div className="flex justify-between items-start text-teal"><span className="text-[11px] font-bold">Tổng dịch vụ đã đặt</span></div>
                                    <p className="text-sm font-bold mt-0.5 text-navy">{userData.stats.total_bookings} đơn đặt</p>

                                </div>
                                <div className="bg-white border border-sky/10 p-3.5 rounded-xl shadow-2xs">
                                    <div className="flex justify-between items-start text-teal"><span className="text-[11px] font-bold">Tổng chi tiêu</span></div>
                                    <p className="text-sm font-bold mt-0.5 text-navy">{userData.stats.total_spending}</p>

                                </div>
                                <div className="bg-white border border-sky/10 p-3.5 rounded-xl shadow-2xs">
                                    <div className="flex justify-between items-start text-teal"><span className="text-[11px] font-bold">Số đánh giá</span></div>
                                    <p className="text-sm font-bold mt-0.5 text-navy">{userData.stats.total_reviews} phản hồi</p>

                                </div>
                                <div className="bg-white border border-sky/10 p-3.5 rounded-xl shadow-2xs">
                                    <div className="flex justify-between items-start text-teal"><span className="text-[11px] font-bold">Dịch vụ yêu thích</span></div>
                                    <p className="text-sm font-bold mt-0.5 text-red-500">{userData.stats.total_favorites} mục lưu</p>

                                </div>
                                <div className="bg-white border border-sky/10 p-3.5 rounded-xl shadow-2xs">
                                    <div className="flex justify-between items-start text-teal"><span className="text-[11px] font-bold">Điểm uy tín</span></div>
                                    <p className="text-sm font-bold mt-0.5 text-emerald-600">{userData.stats.reputation_score} / 100</p>

                                </div>
                                <div className="bg-white border border-sky/10 p-3.5 rounded-xl shadow-2xs">
                                    <div className="flex justify-between items-start text-teal"><span className="text-[11px] font-bold">Tỉ lệ hủy</span></div>
                                    <p className="text-base font-black mt-0.5 text-red-600">{userData.stats.cancellation_rate}</p>

                                </div>
                            </div>
                        )}

                        {/* --- TAB 3: VI PHẠM & CẢNH BÁO (READ-ONLY - KHÔNG CHO THAY ĐỔI) --- */}
                        {activeTab === "violations" && (
                            <div className="space-y-3 animate-fadeIn text-[11px]">
                                <div className="flex justify-between items-center border-b border-sky/10 pb-1.5">
                                    <h4 className="text-xs mt-1 font-bold text-teal">Lịch sử vi phạm</h4>

                                </div>

                                <div className="space-y-2.5">
                                    {userData.violations.length === 0 ? (
                                        <div className="bg-white border border-sky/15 rounded-xl p-6 text-center text-navy/40 font-medium">
                                            Chưa ghi nhận vi phạm nào từ hệ thống.
                                        </div>
                                    ) : (
                                        userData.violations.map(violation => (
                                            <div
                                                key={violation.id}
                                                className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2 transition-all ${violation.is_active ? 'bg-red-50/30 border-red-200' : 'bg-white border-sky/10'}`}
                                            >
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className={`text-[9px] font-bold uppercase px-1.5 py-1 rounded ${violation.severity === 'Nghiêm trọng' ? 'bg-red-600 text-white' : violation.severity === 'Vừa' ? 'bg-amber-500 text-white' : 'bg-teal text-white'}`}>
                                                            Mức độ: {violation.severity}
                                                        </span>
                                                        <span className={`text-[9px] font-bold ${violation.is_active ? 'text-red-600' : 'text-teal/60'}`}>
                                                            {violation.is_active ? '• Còn hiệu lực' : '✓ Hết hiệu lực'}
                                                        </span>
                                                    </div>

                                                    <p className="text-navy font-bold leading-normal text-xs">{violation.reason}</p>

                                                    <div className="text-[10px] text-teal/80 flex gap-x-4 gap-y-0.5 flex-wrap font-medium border-t border-sky/5 pt-1.5 mt-1">
                                                        <span>Hình thức áp dụng: <strong className="text-navy/70">{violation.action}</strong></span>
                                                        <span>Hết hạn: <strong className="text-navy/70">{violation.unlock_at}</strong></span>
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}

                        {/* --- TAB 4: TÀI KHOẢN HOÀN TIỀN --- */}
                        {activeTab === "refund" && (
                            <div className="bg-white border border-sky/15 rounded-xl p-5 shadow-xs animate-fadeIn">
                                <div className="border-b border-sky/10 pb-3">
                                    <h3 className="text-sm font-black text-navy">
                                        Tài khoản nhận hoàn tiền
                                    </h3>

                                    <p className="text-[11px] text-navy/50 mt-1 leading-relaxed">
                                        Tài khoản này sẽ được Ocean sử dụng khi hoàn tiền cho
                                        các đơn đã thanh toán trực tuyến.
                                    </p>
                                </div>

                                <div className="mt-4 space-y-3 text-[11px]">
                                    <div>
                                        <label className="text-[9px] font-bold text-teal uppercase block mb-1">
                                            Ngân hàng
                                        </label>

                                        <input
                                            type="text"
                                            value={refundForm.bankCode}
                                            onChange={(e) =>
                                                setRefundForm({
                                                    ...refundForm,
                                                    bankCode: e.target.value,
                                                })
                                            }
                                            placeholder="Ví dụ: BIDV"
                                            className="w-full bg-slate-50 border border-sky/20 rounded-lg p-2.5 text-navy font-semibold focus:outline-none focus:border-teal"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[9px] font-bold text-teal uppercase block mb-1">
                                            Số tài khoản
                                        </label>

                                        <input
                                            type="text"
                                            value={refundForm.accountNumber}
                                            onChange={(e) =>
                                                setRefundForm({
                                                    ...refundForm,
                                                    accountNumber: e.target.value,
                                                })
                                            }
                                            placeholder="Nhập số tài khoản"
                                            className="w-full bg-slate-50 border border-sky/20 rounded-lg p-2.5 text-navy font-semibold focus:outline-none focus:border-teal"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[9px] font-bold text-teal uppercase block mb-1">
                                            Tên chủ tài khoản
                                        </label>

                                        <input
                                            type="text"
                                            value={refundForm.accountName}
                                            onChange={(e) =>
                                                setRefundForm({
                                                    ...refundForm,
                                                    accountName: e.target.value.toUpperCase(),
                                                })
                                            }
                                            placeholder="NGUYEN VAN A"
                                            className="w-full bg-slate-50 border border-sky/20 rounded-lg p-2.5 text-navy font-semibold uppercase focus:outline-none focus:border-teal"
                                        />
                                    </div>

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="button"
                                            onClick={handleSaveRefundAccount}
                                            className="bg-navy hover:bg-teal text-white text-[11px] font-bold px-5 py-2.5 rounded-lg transition-colors"
                                        >
                                            Lưu tài khoản
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
