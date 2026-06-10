import {
    Briefcase,
    CalendarDays,
    Camera,
    Check,
    Mail,
    Pencil,
    Phone,
    ShieldCheck,
    Star,
    UserRound,
    Users,
    X,
} from "lucide-react";
import { useEffect, useState } from "react";

import {
    updateProfile,
    uploadAvatar,
    uploadCover,
} from "../../api/UserApi";

import { getMyEmployeeProfile } from "../../api/ProviderApi";
const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=300&auto=format&fit=crop";

const DEFAULT_COVER =
    "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?w=1200&auto=format&fit=crop";

const getImageUrl = (url, fallback) => {
    if (!url) return fallback;
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http")) return url;
    return `http://localhost:8081${url}`;
};

const mapGender = (gender) =>
    ({
        MALE: "Nam",
        FEMALE: "Nữ",
        OTHER: "Khác",
        Nam: "Nam",
        Nữ: "Nữ",
        Khác: "Khác",
    }[gender] || "");

export default function StaffProfile() {
    const [loading, setLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [avatarFile, setAvatarFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);

    const [staff, setStaff] = useState({
        fullName: "Nhân viên",
        email: "",
        phone: "",
        gender: "",
        dateOfBirth: "",
        avatarUrl: DEFAULT_AVATAR,
        coverUrl: DEFAULT_COVER,
        status: "ACTIVE",
        joinedAt: "",
        updatedAt: "",
        lastLoginAt: "",
        employeeCode: "NV001",
        shopName: "Chưa cập nhật",
        rating: "4.8",
        completedOrders: 128,
    });

    const [form, setForm] = useState(staff);

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const token = localStorage.getItem("token");
                const authId = localStorage.getItem("authId");

                if (!token) {
                    console.warn("Không có token nhân viên");
                    return;
                }

                if (!authId) {
                    console.warn("Không tìm thấy authId nhân viên");
                    return;
                }

                const data = await getMyEmployeeProfile(authId);

                const updated = {
                    ...staff,
                    fullName: data.fullName || "Nhân viên",
                    email: data.email || "",
                    phone: data.phone || "",
                    gender: mapGender(data.gender),
                    dateOfBirth: data.dateOfBirth || "",
                    avatarUrl: data.avatarUrl || DEFAULT_AVATAR,
                    coverUrl: data.coverUrl || DEFAULT_COVER,
                    status: data.isActive ? "ACTIVE" : "INACTIVE",

                    joinedAt: data.joinedAt || "",
                    shopName: data.shopName || "Chưa cập nhật",
                    updatedAt: data.updatedAt || "",
                    lastLoginAt: data.lastLoginAt || "",

                    employeeCode: data.employeeId
                        ? `NV${String(data.employeeId).padStart(3, "0")}`
                        : "NV001",
                };

                setStaff(updated);
                setForm(updated);
            } catch (error) {
                console.error("Lỗi tải hồ sơ nhân viên:", error);
            }
        };

        loadProfile();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleFileChange = (e, type) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const previewUrl = URL.createObjectURL(file);

        if (type === "avatar") {
            setAvatarFile(file);
            setForm((prev) => ({
                ...prev,
                avatarUrl: previewUrl,
            }));
        }

        if (type === "cover") {
            setCoverFile(file);
            setForm((prev) => ({
                ...prev,
                coverUrl: previewUrl,
            }));
        }
    };

    const handleOpenEdit = () => {
        setForm(staff);
        setAvatarFile(null);
        setCoverFile(null);
        setIsEditing(true);
    };

    const handleCancel = () => {
        setForm(staff);
        setAvatarFile(null);
        setCoverFile(null);
        setIsEditing(false);
    };

    const handleSave = async () => {
        try {
            const token = localStorage.getItem("token");

            if (!token) {
                alert("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
                return;
            }

            setLoading(true);

            const payload = {
                fullName: form.fullName,
                email: form.email,
                phone: form.phone,
                gender: form.gender,
                dateOfBirth: form.dateOfBirth,
            };

            const updatedProfile = await updateProfile(token, payload);

            let avatarResult = null;
            let coverResult = null;

            if (avatarFile) {
                avatarResult = await uploadAvatar(token, avatarFile);
            }

            if (coverFile) {
                coverResult = await uploadCover(token, coverFile);
            }

            const updatedStaff = {
                ...staff,
                ...form,
                fullName: updatedProfile.fullName || form.fullName,
                email: updatedProfile.email || form.email,
                phone: updatedProfile.phone || form.phone,
                gender: mapGender(updatedProfile.gender || form.gender),
                dateOfBirth: updatedProfile.dateOfBirth || form.dateOfBirth,
                avatarUrl:
                    avatarResult?.avatarUrl ||
                    updatedProfile.avatarUrl ||
                    form.avatarUrl,
                coverUrl:
                    coverResult?.coverUrl ||
                    updatedProfile.coverUrl ||
                    form.coverUrl,
                updatedAt: new Date().toISOString(),
            };

            setStaff(updatedStaff);
            setForm(updatedStaff);

            localStorage.setItem("fullName", updatedStaff.fullName || "");
            localStorage.setItem("userName", updatedStaff.fullName || "");

            if (updatedStaff.avatarUrl) {
                localStorage.setItem("avatarUrl", updatedStaff.avatarUrl);
                localStorage.setItem("userAvatar", updatedStaff.avatarUrl);
            }

            window.dispatchEvent(new Event("storage"));

            setAvatarFile(null);
            setCoverFile(null);
            setIsEditing(false);
        } catch (error) {
            console.error("Lỗi cập nhật hồ sơ nhân viên:", error);
            alert(
                error.response?.data?.message ||
                    error.response?.data?.error ||
                    "Cập nhật hồ sơ thất bại"
            );
        } finally {
            setLoading(false);
        }
    };

    const displayData = isEditing ? form : staff;

    return (
        <div className="max-w-7xl mx-auto p-3 space-y-4">
<div className="border-b border-sky/30 pb-1">
    <h1 className="text-base font-extrabold text-navy tracking-tight uppercase">
        Hồ sơ nhân viên
    </h1>
    <p className="text-xs text-teal mt-0.5">
        Xem và cập nhật thông tin cá nhân, ảnh đại diện và ảnh bìa.
    </p>
</div>

            <div className="grid gap-4 xl:grid-cols-[1fr_300px]">
                <section className="rounded-2xl border border-sky/40 bg-white p-4 sm:p-5 shadow-xs">
                    <div className="relative mb-16">
                        <div className="h-40 sm:h-52 rounded-2xl overflow-hidden border border-sky/30 bg-sky/10 relative">
                            <img
                                src={getImageUrl(displayData.coverUrl, DEFAULT_COVER)}
                                alt="Ảnh bìa"
                                className="w-full h-full object-cover"
                            />

                            {isEditing && (
                                <label className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg bg-navy/85 px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer hover:bg-navy transition">
                                    <Camera size={13} />
                                    Đổi ảnh bìa
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) =>
                                            handleFileChange(e, "cover")
                                        }
                                    />
                                </label>
                            )}
                        </div>

                        <div className="absolute -bottom-12 left-5 sm:left-6 flex items-end gap-4">
                            <div className="relative">
                                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full border-4 border-white bg-white overflow-hidden shadow-lg">
                                    <img
                                        src={getImageUrl(
                                            displayData.avatarUrl,
                                            DEFAULT_AVATAR
                                        )}
                                        alt="Avatar"
                                        className="w-full h-full object-cover"
                                    />
                                </div>

                                {isEditing && (
                                    <label className="absolute bottom-1 right-1 h-8 w-8 rounded-full bg-teal text-white flex items-center justify-center cursor-pointer shadow-md hover:bg-navy transition">
                                        <Camera size={13} />
                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) =>
                                                handleFileChange(e, "avatar")
                                            }
                                        />
                                    </label>
                                )}
                            </div>

                            <div className="pb-2">
                                <h2 className="text-xl sm:text-2xl font-bold text-navy">
                                    {displayData.fullName || "Chưa cập nhật"}
                                </h2>

                                <p className="text-sm text-teal">
                                    Nhân viên tại{" "}
                                    <span className="font-semibold text-navy">
                                        {displayData.shopName || "Chưa cập nhật"}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6">
                        {!isEditing && (
                            <div className="flex justify-end mb-3">
                                <button
                                    onClick={handleOpenEdit}
                                    className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#44598A] transition"
                                >
                                    <Pencil size={15} />
                                    Chỉnh sửa thông tin
                                </button>
                            </div>
                        )}

                        {isEditing ? (
                            <>
                                <EditForm form={form} onChange={handleChange} />

                                <div className="flex justify-end gap-2 mt-4">
                                    <button
                                        onClick={handleCancel}
                                        disabled={loading}
                                        className="inline-flex items-center gap-2 rounded-xl border border-sky/40 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-beige/30 transition disabled:opacity-60"
                                    >
                                        <X size={15} />
                                        Hủy
                                    </button>

                                    <button
                                        onClick={handleSave}
                                        disabled={loading}
                                        className="inline-flex items-center gap-2 rounded-xl bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-[#4B6E7F] transition disabled:opacity-60"
                                    >
                                        <Check size={15} />
                                        {loading ? "Đang lưu..." : "Lưu thay đổi"}
                                    </button>
                                </div>
                            </>
                        ) : (
                            <ProfileInfo data={displayData} />
                        )}
                    </div>
                </section>

                <aside className="space-y-4">
                    <div className="rounded-2xl border border-sky/40 bg-white p-4 shadow-xs">
                        <h3 className="text-sm font-bold text-navy mb-4">
                            Thống kê hoạt động
                        </h3>

                        <div className="grid gap-3">
                            <StatCard
                                icon={
                                    <Star
                                        size={18}
                                        fill="currentColor"
                                        className="text-amber-500"
                                    />
                                }
                                value={displayData.rating || "0"}
                                label="Điểm đánh giá"
                            />

                            <StatCard
                                icon={<Users size={18} className="text-navy" />}
                                value={displayData.completedOrders || 0}
                                label="Đơn hoàn thành"
                            />

                            <StatCard
                                icon={
                                    <ShieldCheck
                                        size={18}
                                        className="text-emerald-600"
                                    />
                                }
                                value={
                                    displayData.status === "ACTIVE"
                                        ? "An toàn"
                                        : "Tạm khóa"
                                }
                                label="Trạng thái tài khoản"
                            />
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}

function ProfileInfo({ data }) {
    return (
        <div className="rounded-2xl border border-sky/40 bg-white p-5 shadow-xs">
            <div className="grid gap-6 lg:grid-cols-2">
                <section>
                    <h3 className="text-sm font-extrabold text-navy mb-3">
                        Thông tin cá nhân
                    </h3>

                    <div className="space-y-3">
                        <InfoRow icon={Mail} label="Email" value={data.email} />
                        <InfoRow
                            icon={Phone}
                            label="Số điện thoại"
                            value={data.phone}
                        />
                        <InfoRow
                            icon={CalendarDays}
                            label="Ngày sinh"
                            value={formatDate(data.dateOfBirth)}
                        />
                        <InfoRow
                            icon={UserRound}
                            label="Giới tính"
                            value={data.gender}
                        />
                    </div>
                </section>

                <section>
                    <h3 className="text-sm font-extrabold text-navy mb-3">
                        Thông tin làm việc
                    </h3>

                    <div className="space-y-3">
                        <InfoRow
                            icon={Briefcase}
                            label="Mã nhân viên"
                            value={data.employeeCode}
                        />
                        <InfoRow
                            icon={Briefcase}
                            label="Cửa hàng"
                            value={data.shopName}
                        />
                        <InfoRow
                            icon={ShieldCheck}
                            label="Trạng thái"
                            value={
                                data.status === "ACTIVE"
                                    ? "Đang hoạt động"
                                    : "Tạm khóa"
                            }
                        />
                        <InfoRow
                            icon={CalendarDays}
                            label="Ngày vào làm"
                            value={formatDate(data.joinedAt)}
                        />
                        <InfoRow
                            icon={CalendarDays}
                            label="Cập nhật lần cuối"
                            value={formatDateTime(data.updatedAt)}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}

function EditForm({ form, onChange }) {
    return (
        <div className="rounded-2xl border border-sky/40 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-extrabold text-navy mb-4">
                Chỉnh sửa thông tin cá nhân
            </h3>

            <div className="grid gap-4 lg:grid-cols-2">
                <Input
                    label="Họ và tên"
                    name="fullName"
                    value={form.fullName || ""}
                    onChange={onChange}
                />

                <Input
                    label="Email"
                    name="email"
                    type="email"
                    value={form.email || ""}
                    onChange={onChange}
                />

                <Input
                    label="Số điện thoại"
                    name="phone"
                    value={form.phone || ""}
                    onChange={onChange}
                />

                <div>
                    <label className="text-[11px] font-bold text-teal uppercase block mb-1">
                        Giới tính
                    </label>

                    <select
                        name="gender"
                        value={form.gender || ""}
                        onChange={onChange}
                        className="w-full h-10 rounded-xl border border-sky/40 bg-slate-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
                    >
                        <option value="">Chọn giới tính</option>
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                        <option value="Khác">Khác</option>
                    </select>
                </div>

                <Input
                    label="Ngày sinh"
                    name="dateOfBirth"
                    type="date"
                    value={form.dateOfBirth || ""}
                    onChange={onChange}
                />
            </div>
        </div>
    );
}

function Input({ label, ...props }) {
    return (
        <div>
            <label className="text-[11px] font-bold text-teal uppercase block mb-1">
                {label}
            </label>

            <input
                {...props}
                className="w-full h-10 rounded-xl border border-sky/40 bg-slate-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
            />
        </div>
    );
}

function InfoRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-start gap-3 rounded-xl bg-beige/20 px-3 py-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-teal border border-sky/20">
                {Icon && <Icon size={14} />}
            </div>

            <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase text-teal">
                    {label}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-navy break-words">
                    {value || "Chưa cập nhật"}
                </p>
            </div>
        </div>
    );
}

function StatCard({ icon, value, label }) {
    return (
        <div className="rounded-xl border border-sky/30 bg-beige/20 p-4">
            <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-sky/20">
                    {icon}
                </div>

                <div>
                    <p className="text-lg font-extrabold text-navy">
                        {value}
                    </p>
                    <p className="text-xs font-medium text-teal">
                        {label}
                    </p>
                </div>
            </div>
        </div>
    );
}

function formatDate(date) {
    if (!date) return "Chưa cập nhật";

    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "Chưa cập nhật";

    return d.toLocaleDateString("vi-VN");
}

function formatDateTime(date) {
    if (!date) return "Chưa cập nhật";

    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return "Chưa cập nhật";

    return d.toLocaleString("vi-VN");
}