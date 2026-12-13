import { parseApiDateTime, DISPLAY_TIME_ZONE } from "../../utils/dateTime";
import {
    Briefcase,
    CalendarDays,
    Camera,
    Eye,
    EyeOff,
    KeyRound,
    LockKeyhole,
    Mail,
    Pencil,
    Phone,
    ShieldCheck,
    Star,
    UserRound,
    X
} from "lucide-react";

import { useEffect, useState } from "react";

import { API_BASE_URL } from "../../api/apiClient";

import {
    changeStaffPasswordByAuthId,
    getMyEmployeeProfile,
    updateStaffProfileByAuthId,
    uploadEmployeeAvatar,
    uploadStaffCoverByAuthId,
} from "../../api/ProviderApi";

import { getStaffReviews } from "../../api/ReviewApi";

const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=300&auto=format&fit=crop";

const DEFAULT_COVER =
    "https://images.unsplash.com/photo-1520607162513-77705c0f0d4a?w=1200&auto=format&fit=crop";

const getImageUrl = (url, fallback) => {
    if (!url) return fallback;
    if (url.startsWith("blob:")) return url;
    if (url.startsWith("http")) return url;

    return `${API_BASE_URL}${url}`;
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
    const [passwordLoading, setPasswordLoading] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [previewImage, setPreviewImage] = useState(null);
    const [avatarFile, setAvatarFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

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
        ratingAvg: 0,
        ratingCount: 0,
        bookingCount: 0,
    });

    const [form, setForm] = useState(staff);

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const token = localStorage.getItem("token");
                const authId = localStorage.getItem("authId");

                if (!token || !authId) return;

                const data = await getMyEmployeeProfile(authId);

                // Số sao lưu sẵn có thể thiếu (đánh giá cũ),
                // nên tính lại từ danh sách đánh giá thật.
                let ratingAvg = Number(data.ratingAvg ?? 0);
                let ratingCount = Number(data.ratingCount ?? 0);

                try {
                    const reviews = await getStaffReviews(token, authId);

                    const valid = (Array.isArray(reviews) ? reviews : [])
                        .filter((review) => {
                            const rating = Number(review?.rating);
                            return rating >= 1 && rating <= 5;
                        });

                    if (valid.length > 0) {
                        ratingCount = valid.length;
                        ratingAvg =
                            valid.reduce(
                                (sum, review) => sum + Number(review.rating),
                                0
                            ) / valid.length;
                    }
                } catch (reviewError) {
                    console.warn("Lỗi tải đánh giá nhân viên:", reviewError);
                }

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
                    ratingAvg,
                    ratingCount,
                    bookingCount: Number(data.bookingCount ?? 0),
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

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;

        setPasswordForm((prev) => ({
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

    const handleOpenPasswordModal = () => {
        setPasswordForm({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        });

        setShowPasswordModal(true);
    };

    const handleClosePasswordModal = () => {
        setPasswordForm({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        });

        setShowPasswordModal(false);
    };

    const handleChangePassword = async () => {
        try {
            const authId = localStorage.getItem("authId");

            if (!authId) {
                alert("Không tìm thấy tài khoản nhân viên.");
                return;
            }

            if (!passwordForm.currentPassword.trim()) {
                alert("Vui lòng nhập mật khẩu hiện tại.");
                return;
            }

            if (!passwordForm.newPassword.trim()) {
                alert("Vui lòng nhập mật khẩu mới.");
                return;
            }

            if (passwordForm.newPassword.length < 6) {
                alert("Mật khẩu mới phải có ít nhất 6 ký tự.");
                return;
            }

            if (
                passwordForm.newPassword !==
                passwordForm.confirmPassword
            ) {
                alert("Mật khẩu xác nhận không khớp.");
                return;
            }

            setPasswordLoading(true);

            await changeStaffPasswordByAuthId(authId, {
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
                confirmPassword: passwordForm.confirmPassword,
            });

            alert("Đổi mật khẩu thành công.");

            handleClosePasswordModal();
        } catch (error) {
            console.error("Lỗi đổi mật khẩu:", error);

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Đổi mật khẩu thất bại"
            );
        } finally {
            setPasswordLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            const token = localStorage.getItem("token");
            const authId = localStorage.getItem("authId");

            if (!token) {
                alert(
                    "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
                );
                return;
            }

            if (!authId) {
                alert("Không tìm thấy tài khoản nhân viên.");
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

            const updatedProfile =
                await updateStaffProfileByAuthId(
                    authId,
                    payload
                );

            let avatarResult = null;
            let coverResult = null;

            if (avatarFile) {
                avatarResult =
                    await uploadEmployeeAvatar(
                        authId,
                        avatarFile
                    );
            }

            if (coverFile) {
                coverResult =
                    await uploadStaffCoverByAuthId(
                        authId,
                        coverFile
                    );
            }

            const updatedStaff = {
                ...staff,
                ...form,

                fullName:
                    updatedProfile.fullName ||
                    form.fullName,

                email:
                    updatedProfile.email ||
                    form.email,

                phone:
                    updatedProfile.phone ||
                    form.phone,

                gender: mapGender(
                    updatedProfile.gender ||
                    form.gender
                ),

                dateOfBirth:
                    updatedProfile.dateOfBirth ||
                    form.dateOfBirth,

                avatarUrl:
                    avatarResult?.avatarUrl ||
                    updatedProfile.avatarUrl ||
                    form.avatarUrl,

                coverUrl:
                    coverResult?.coverUrl ||
                    updatedProfile.coverUrl ||
                    form.coverUrl,

                updatedAt:
                    new Date().toISOString(),
            };

            setStaff(updatedStaff);
            setForm(updatedStaff);

            localStorage.setItem(
                "fullName",
                updatedStaff.fullName || ""
            );

            localStorage.setItem(
                "userName",
                updatedStaff.fullName || ""
            );

            if (updatedStaff.avatarUrl) {
                localStorage.setItem(
                    "avatarUrl",
                    updatedStaff.avatarUrl
                );

                localStorage.setItem(
                    "userAvatar",
                    updatedStaff.avatarUrl
                );
            }

            window.dispatchEvent(
                new Event("storage")
            );

            setAvatarFile(null);
            setCoverFile(null);
            setIsEditing(false);
        } catch (error) {
            console.error(
                "Lỗi cập nhật hồ sơ nhân viên:",
                error
            );

            alert(
                error.response?.data?.message ||
                error.response?.data?.error ||
                "Cập nhật hồ sơ thất bại"
            );
        } finally {
            setLoading(false);
        }
    };

    const displayData =
        isEditing
            ? form
            : staff;

    const avatarSrc =
        getImageUrl(
            displayData.avatarUrl,
            DEFAULT_AVATAR
        );

    const coverSrc =
        getImageUrl(
            displayData.coverUrl,
            DEFAULT_COVER
        );

    return (
        <div className="mx-auto min-h-screen max-w-7xl px-2 pb-4 pt-0 text-navy">
            <div className="mb-3">
                <h1 className="text-[18px] font-bold">
                    Hồ sơ nhân viên
                </h1>

                <p className="mt-0.5 text-[10px] text-[#6A8492]">
                    Xem và cập nhật thông tin cá nhân, ảnh đại diện,
                    ảnh bìa và mật khẩu.
                </p>
            </div>

            <div className="grid w-full gap-3 xl:grid-cols-[minmax(0,1fr)_260px]">
                <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white p-3 shadow-sm">
                    <div className="relative mb-16">
                        <div className="relative h-32 overflow-hidden rounded-xl border border-sky/30 bg-sky/10 sm:h-36">
                            <img
                                src={coverSrc}
                                alt="Ảnh bìa"
                                className="h-full w-full cursor-pointer object-cover"
                                onClick={() =>
                                    setPreviewImage(
                                        coverSrc
                                    )
                                }
                            />

                            {isEditing && (
                                <label className="absolute bottom-2 right-2 inline-flex cursor-pointer items-center gap-1 rounded-lg bg-navy/85 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-navy">
                                    <Camera
                                        size={12}
                                    />

                                    Đổi ảnh bìa

                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) =>
                                            handleFileChange(
                                                e,
                                                "cover"
                                            )
                                        }
                                    />
                                </label>
                            )}
                        </div>

                        <div className="absolute -bottom-14 left-5 flex items-end gap-3">
                            <div className="relative">
                                <div className="h-20 w-20 overflow-hidden rounded-full border-4 border-white bg-white shadow-md">
                                    <img
                                        src={
                                            avatarSrc
                                        }
                                        alt="Avatar"
                                        className="h-full w-full cursor-pointer object-cover"
                                        onClick={() =>
                                            setPreviewImage(
                                                avatarSrc
                                            )
                                        }
                                    />
                                </div>

                                {isEditing && (
                                    <label className="absolute bottom-0 right-0 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-teal text-white shadow-md hover:bg-navy">
                                        <Camera
                                            size={12}
                                        />

                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(e) =>
                                                handleFileChange(
                                                    e,
                                                    "avatar"
                                                )
                                            }
                                        />
                                    </label>
                                )}
                            </div>

                            <div className="pb-1">
                                <h2 className="text-lg font-extrabold text-navy">
                                    {displayData.fullName ||
                                        "Chưa cập nhật"}
                                </h2>

                                <p className="text-xs text-teal">
                                    Nhân viên tại{" "}

                                    <span className="font-bold text-navy">
                                        {displayData.shopName ||
                                            "Chưa cập nhật"}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {!isEditing && (
                        <div className="mb-3 flex flex-wrap justify-end gap-2">
                            <button
                                onClick={
                                    handleOpenPasswordModal
                                }
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10px] font-semibold text-navy hover:bg-beige/30"
                            >
                                <KeyRound
                                    size={13}
                                />

                                Đổi mật khẩu
                            </button>

                            <button
                                onClick={
                                    handleOpenEdit
                                }
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-navy px-3 text-[10px] font-semibold text-white hover:bg-[#44598A]"
                            >
                                <Pencil
                                    size={13}
                                />

                                Chỉnh sửa
                            </button>
                        </div>
                    )}

                    {isEditing ? (
                        <>
                            <EditForm
                                form={form}
                                onChange={
                                    handleChange
                                }
                            />

                            <div className="mt-3 flex justify-end gap-2">
                                <button
                                    onClick={
                                        handleCancel
                                    }
                                    disabled={
                                        loading
                                    }
                                    className="h-8 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10px] font-semibold text-navy hover:bg-beige/30 disabled:opacity-60"
                                >
                                    Hủy
                                </button>

                                <button
                                    onClick={
                                        handleSave
                                    }
                                    disabled={
                                        loading
                                    }
                                    className="h-8 rounded-lg bg-teal px-3 text-[10px] font-semibold text-white hover:bg-[#4B6E7F] disabled:opacity-60"
                                >
                                    {loading
                                        ? "Đang lưu..."
                                        : "Lưu thay đổi"}
                                </button>
                            </div>
                        </>
                    ) : (
                        <ProfileInfo
                            data={
                                displayData
                            }
                        />
                    )}
                </section>

                <aside className="rounded-[14px] border border-[#D9E6F2] bg-white p-3 shadow-sm">
                    <h3 className="mb-3 text-xs font-extrabold uppercase text-navy">
                        Thống kê hoạt động
                    </h3>

                    <div className="grid gap-2">
                        <StatCard
                            icon={
                                <Star
                                    size={
                                        15
                                    }
                                    fill="currentColor"
                                    className="text-amber-500"
                                />
                            }
                            value={Number(
                                displayData.ratingAvg ??
                                0
                            ).toFixed(
                                1
                            )}
                            label={`${displayData.ratingCount ?? 0} lượt đánh giá`}
                        />

                        <StatCard
                            icon={
                                <Briefcase
                                    size={
                                        15
                                    }
                                    className="text-navy"
                                />
                            }
                            value={
                                displayData.bookingCount ??
                                0
                            }
                            label="Đơn hoàn thành"
                        />

                        <StatCard
                            icon={
                                <ShieldCheck
                                    size={
                                        15
                                    }
                                    className="text-emerald-600"
                                />
                            }
                            value={
                                displayData.status ===
                                    "ACTIVE"
                                    ? "An toàn"
                                    : "Tạm khóa"
                            }
                            label="Trạng thái tài khoản"
                        />
                    </div>
                </aside>
            </div>

            {showPasswordModal && (
                <PasswordModal
                    form={
                        passwordForm
                    }
                    loading={
                        passwordLoading
                    }
                    onChange={
                        handlePasswordChange
                    }
                    onClose={
                        handleClosePasswordModal
                    }
                    onSubmit={
                        handleChangePassword
                    }
                />
            )}

            {previewImage && (
                <div
                    className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 p-4"
                    onClick={() =>
                        setPreviewImage(
                            null
                        )
                    }
                >
                    <button
                        type="button"
                        onClick={() =>
                            setPreviewImage(
                                null
                            )
                        }
                        className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                    >
                        <X
                            size={
                                24
                            }
                        />
                    </button>

                    <img
                        src={
                            previewImage
                        }
                        alt="Xem ảnh lớn"
                        className="max-h-[90vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                    />
                </div>
            )}
        </div>
    );
}

function ProfileInfo({
    data,
}) {
    return (
        <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-3">
            <div className="grid gap-4 md:grid-cols-2">
                <section>
                    <h3 className="mb-2 text-xs font-extrabold uppercase text-navy">
                        Thông tin cá nhân
                    </h3>

                    <div className="grid gap-2">
                        <InfoRow
                            icon={
                                Mail
                            }
                            label="Email"
                            value={
                                data.email
                            }
                        />

                        <InfoRow
                            icon={
                                Phone
                            }
                            label="Số điện thoại"
                            value={
                                data.phone
                            }
                        />

                        <InfoRow
                            icon={
                                CalendarDays
                            }
                            label="Ngày sinh"
                            value={formatDate(
                                data.dateOfBirth
                            )}
                        />

                        <InfoRow
                            icon={
                                UserRound
                            }
                            label="Giới tính"
                            value={
                                data.gender
                            }
                        />
                    </div>
                </section>

                <section>
                    <h3 className="mb-2 text-xs font-extrabold uppercase text-navy">
                        Thông tin làm việc
                    </h3>

                    <div className="grid gap-2">
                        <InfoRow
                            icon={
                                Briefcase
                            }
                            label="Mã nhân viên"
                            value={
                                data.employeeCode
                            }
                        />

                        <InfoRow
                            icon={
                                Briefcase
                            }
                            label="Cửa hàng"
                            value={
                                data.shopName
                            }
                        />

                        <InfoRow
                            icon={
                                ShieldCheck
                            }
                            label="Trạng thái"
                            value={
                                data.status ===
                                    "ACTIVE"
                                    ? "Đang hoạt động"
                                    : "Tạm khóa"
                            }
                        />

                        <InfoRow
                            icon={
                                CalendarDays
                            }
                            label="Ngày vào làm"
                            value={formatDate(
                                data.joinedAt
                            )}
                        />

                        <InfoRow
                            icon={
                                CalendarDays
                            }
                            label="Cập nhật lần cuối"
                            value={formatDateTime(
                                data.updatedAt
                            )}
                        />
                    </div>
                </section>
            </div>
        </div>
    );
}

function EditForm({
    form,
    onChange,
}) {
    return (
        <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-3">
            <h3 className="mb-3 text-xs font-extrabold uppercase text-navy">
                Chỉnh sửa thông tin cá nhân
            </h3>

            <div className="grid gap-3 md:grid-cols-2">
                <Input
                    label="Họ và tên"
                    name="fullName"
                    value={
                        form.fullName ||
                        ""
                    }
                    onChange={
                        onChange
                    }
                />

                <Input
                    label="Email"
                    name="email"
                    type="email"
                    value={
                        form.email ||
                        ""
                    }
                    onChange={
                        onChange
                    }
                />

                <Input
                    label="Số điện thoại"
                    name="phone"
                    value={
                        form.phone ||
                        ""
                    }
                    onChange={
                        onChange
                    }
                />

                <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase text-teal">
                        Giới tính
                    </label>

                    <select
                        name="gender"
                        value={
                            form.gender ||
                            ""
                        }
                        onChange={
                            onChange
                        }
                        className="h-9 w-full rounded-lg border border-sky/40 bg-slate-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
                    >
                        <option value="">
                            Chọn giới tính
                        </option>

                        <option value="Nam">
                            Nam
                        </option>

                        <option value="Nữ">
                            Nữ
                        </option>

                        <option value="Khác">
                            Khác
                        </option>
                    </select>
                </div>

                <Input
                    label="Ngày sinh"
                    name="dateOfBirth"
                    type="date"
                    value={
                        form.dateOfBirth ||
                        ""
                    }
                    onChange={
                        onChange
                    }
                />
            </div>
        </div>
    );
}

function PasswordModal({
    form,
    loading,
    onChange,
    onClose,
    onSubmit,
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4">
            <div className="w-full max-w-sm overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-sky/30 bg-[#EEF5FB] px-4 py-3">
                    <div>
                        <h3 className="text-sm font-extrabold text-navy">
                            Đổi mật khẩu
                        </h3>

                        <p className="mt-0.5 text-[11px] text-teal">
                            Nhập mật khẩu hiện tại và mật khẩu mới.
                        </p>
                    </div>

                    <button
                        onClick={
                            onClose
                        }
                        disabled={
                            loading
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky/40 bg-white text-navy hover:bg-beige/30"
                    >
                        <X
                            size={
                                15
                            }
                        />
                    </button>
                </div>

                <div className="space-y-3 p-4">
                    <PasswordInput
                        label="Mật khẩu hiện tại"
                        name="currentPassword"
                        value={
                            form.currentPassword
                        }
                        onChange={
                            onChange
                        }
                    />

                    <PasswordInput
                        label="Mật khẩu mới"
                        name="newPassword"
                        value={
                            form.newPassword
                        }
                        onChange={
                            onChange
                        }
                    />

                    <PasswordInput
                        label="Xác nhận mật khẩu mới"
                        name="confirmPassword"
                        value={
                            form.confirmPassword
                        }
                        onChange={
                            onChange
                        }
                    />

                    <div className="rounded-lg border border-sky/30 bg-beige/30 px-3 py-2 text-[11px] leading-relaxed text-teal">
                        Mật khẩu mới nên có ít nhất 6 ký tự và không trùng mật khẩu cũ.
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                        <button
                            onClick={
                                onClose
                            }
                            disabled={
                                loading
                            }
                            className="h-8 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10px] font-semibold text-navy hover:bg-beige/30 disabled:opacity-60"
                        >
                            Hủy
                        </button>

                        <button
                            onClick={
                                onSubmit
                            }
                            disabled={
                                loading
                            }
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-navy px-3 text-[10px] font-semibold text-white hover:bg-[#44598A] disabled:opacity-60"
                        >
                            <LockKeyhole
                                size={
                                    13
                                }
                            />

                            {loading
                                ? "Đang đổi..."
                                : "Đổi mật khẩu"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function PasswordInput({
    label,
    ...props
}) {
    const [show, setShow] =
        useState(false);

    return (
        <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-teal">
                {label}
            </label>

            <div className="relative">
                <input
                    {...props}
                    type={
                        show
                            ? "text"
                            : "password"
                    }
                    className="h-9 w-full rounded-lg border border-sky/40 bg-slate-50 px-3 pr-10 text-xs font-semibold text-navy outline-none focus:border-teal"
                />

                <button
                    type="button"
                    onClick={() =>
                        setShow(
                            (
                                prev
                            ) =>
                                !prev
                        )
                    }
                    className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-teal hover:bg-white"
                >
                    {show ? (
                        <EyeOff
                            size={
                                14
                            }
                        />
                    ) : (
                        <Eye
                            size={
                                14
                            }
                        />
                    )}
                </button>
            </div>
        </div>
    );
}

function Input({
    label,
    ...props
}) {
    return (
        <div>
            <label className="mb-1 block text-[10px] font-bold uppercase text-teal">
                {label}
            </label>

            <input
                {...props}
                className="h-9 w-full rounded-lg border border-sky/40 bg-slate-50 px-3 text-xs font-semibold text-navy outline-none focus:border-teal"
            />
        </div>
    );
}

function InfoRow({
    icon: Icon,
    label,
    value,
}) {
    return (
        <div className="flex items-start gap-2 rounded-lg bg-beige/20 px-3 py-2">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-sky/20 bg-white text-teal">
                {Icon && (
                    <Icon
                        size={
                            13
                        }
                    />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <p className="text-[9px] font-bold uppercase text-teal">
                    {label}
                </p>

                <p className="mt-0.5 break-words text-[11px] font-bold text-navy">
                    {value ||
                        "Chưa cập nhật"}
                </p>
            </div>
        </div>
    );
}

function StatCard({
    icon,
    value,
    label,
}) {
    return (
        <div className="rounded-lg border border-sky/30 bg-beige/20 p-3">
            <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-sky/20 bg-white">
                    {icon}
                </div>

                <div>
                    <p className="text-base font-extrabold text-navy">
                        {value}
                    </p>

                    <p className="text-[11px] font-medium text-teal">
                        {label}
                    </p>
                </div>
            </div>
        </div>
    );
}

function formatDate(date) {
    if (!date) {
        return "Chưa cập nhật";
    }

    const d =
        (parseApiDateTime(date) ?? new Date(NaN));

    if (
        Number.isNaN(
            d.getTime()
        )
    ) {
        return "Chưa cập nhật";
    }

    return d.toLocaleDateString(
        "vi-VN", { timeZone: DISPLAY_TIME_ZONE }
    );
}

function formatDateTime(date) {
    if (!date) {
        return "Chưa cập nhật";
    }

    const d =
        (parseApiDateTime(date) ?? new Date(NaN));

    if (
        Number.isNaN(
            d.getTime()
        )
    ) {
        return "Chưa cập nhật";
    }

    return d.toLocaleString(
        "vi-VN", { timeZone: DISPLAY_TIME_ZONE }
    );
}
