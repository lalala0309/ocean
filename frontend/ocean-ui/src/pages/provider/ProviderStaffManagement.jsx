import {
    Eye,
    Lock,
    Mail,
    Pencil,
    Phone,
    Plus,
    Search,
    Unlock,
    Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
    createProviderEmployee,
    deleteProviderEmployee,
    getProviderEmployees,
    toggleProviderEmployeeStatus,
    updateProviderEmployee,
    uploadEmployeeAvatar
} from "../../api/ProviderApi";

import { API_BASE_URL } from "../../api/apiClient";

import { useAuth } from "../../context/AuthContext";

const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return "";

    if (avatarUrl.startsWith("blob:")) return avatarUrl;

    if (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://")) {
        return avatarUrl;
    }

    if (avatarUrl.startsWith("/uploads")) {
        return `${API_BASE_URL}${avatarUrl}`;
    }

    return avatarUrl;
};

const getInitials = (name = "NV") => {
    return (name || "NV")
        .trim()
        .split(" ")
        .map((word) => word[0])
        .join("")
        .slice(-2)
        .toUpperCase();
};

const formatDate = (date) => {
    if (!date) return "Chưa cập nhật";
    if (date.includes("/")) return date;
    return new Date(date).toLocaleDateString("vi-VN");
};

const mapEmployeeToStaff = (employee) => ({
    id: `NV${String(employee.employeeId).padStart(3, "0")}`,
    employeeId: employee.employeeId,
    userId: employee.userId,
    name: employee.fullName || employee.displayName || "Chưa cập nhật",
    phone: employee.phone || "Chưa cập nhật",
    email: employee.email || "Chưa cập nhật",
    gender: employee.gender || "Chưa cập nhật",
    dateOfBirth: employee.dateOfBirth || "",
    joinDate: employee.joinedAt
        ? new Date(employee.joinedAt).toLocaleDateString("vi-VN")
        : "Chưa cập nhật",
    status: employee.isActive ? "Đang hoạt động" : "Tạm khóa",
    completedOrders: 0,
    lastLoginAt: employee.lastLoginAt
        ? new Date(employee.lastLoginAt).toLocaleString("vi-VN")
        : "Chưa đăng nhập",
    updatedAt: employee.updatedAt
        ? new Date(employee.updatedAt).toLocaleString("vi-VN")
        : "Chưa cập nhật",
    avatar: employee.avatarUrl || "",
});

export default function ProviderStaffManagement() {
    const [staffs, setStaffs] = useState([]);
    const [statusFilter, setStatusFilter] = useState("Tất cả");
    const [search, setSearch] = useState("");
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [editingStaff, setEditingStaff] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const { user } = useAuth();

    useEffect(() => {
    const loadEmployees = async () => {
        try {
            const providerUserId = user?.authId;

            if (!providerUserId) {
                console.log("Chưa có authId");
                return;
            }

            console.log("providerUserId:", providerUserId);

            const data = await getProviderEmployees(providerUserId);

            console.log("Employees:", data);

            setStaffs(data.map(mapEmployeeToStaff));
        } catch (error) {
            console.error("Lỗi tải danh sách nhân viên:", error);
        }
    };

    loadEmployees();
}, [user]);

    const filteredStaffs = useMemo(() => {
        return staffs.filter((staff) => {
            const matchStatus =
                statusFilter === "Tất cả" || staff.status === statusFilter;

            const keyword = search.toLowerCase();

            const matchSearch =
                (staff.name || "").toLowerCase().includes(keyword) ||
                (staff.phone || "").toLowerCase().includes(keyword) ||
                (staff.email || "").toLowerCase().includes(keyword);

            return matchStatus && matchSearch;
        });
    }, [staffs, statusFilter, search]);

    const handleOpenCreate = () => {
        setEditingStaff(null);
        setShowForm(true);
    };

    const handleOpenEdit = (staff) => {
        setEditingStaff(staff);
        setShowForm(true);
    };

    const handleSave = async (formData) => {
        if (editingStaff) {
            const savedEmployee = await updateProviderEmployee(
                editingStaff.employeeId,
                {
                    fullName: formData.name,
                    phone: formData.phone,
                    email: formData.email,
                    gender: formData.gender,
                    dateOfBirth: formData.dateOfBirth,
                }
            );

            let updatedStaff = mapEmployeeToStaff(savedEmployee);

            if (formData.avatarFile) {
                const uploadedUser = await uploadEmployeeAvatar(
                    editingStaff.userId,
                    formData.avatarFile
                );

                updatedStaff = {
                    ...updatedStaff,
                    avatar: uploadedUser.avatarUrl || updatedStaff.avatar,
                };
            }

            setStaffs((prev) =>
                prev.map((item) =>
                    item.employeeId === editingStaff.employeeId
                        ? updatedStaff
                        : item
                )
            );

            if (selectedStaff?.employeeId === editingStaff.employeeId) {
                setSelectedStaff(updatedStaff);
            }
        } else {
             const providerUserId = user?.authId;

            const savedEmployee = await createProviderEmployee(providerUserId, {
                fullName: formData.name,
                email: formData.email,
                phone: formData.phone,
                password: formData.password,
                gender: formData.gender,
                dateOfBirth: formData.dateOfBirth,
            });

            let newStaff = mapEmployeeToStaff(savedEmployee);

            if (formData.avatarFile) {
                const uploadedUser = await uploadEmployeeAvatar(
                    savedEmployee.userId,
                    formData.avatarFile
                );

                newStaff = {
                    ...newStaff,
                    avatar: uploadedUser.avatarUrl || newStaff.avatar,
                };
            }

            setStaffs((prev) => [newStaff, ...prev]);
        }

        setShowForm(false);
        setEditingStaff(null);
    };

    const handleDelete = async (staffId) => {
        const staff = staffs.find((item) => item.id === staffId);

        if (!staff) return;

        if (!window.confirm("Bạn có chắc muốn xóa nhân viên này không?")) return;

        try {
            await deleteProviderEmployee(staff.employeeId);

            setStaffs((prev) =>
                prev.filter((item) => item.employeeId !== staff.employeeId)
            );

            setSelectedStaff(null);
        } catch (error) {
            console.error("Lỗi xóa nhân viên:", error);

            alert(
                error.response?.data?.message ||
                    error.response?.data?.error ||
                    "Không thể xóa nhân viên"
            );
        }
    };
    const handleToggleLock = async (staff) => {
        console.log("Đã bấm khóa/mở khóa nhân viên:", staff);

        const confirmMessage =
            staff.status === "Đang hoạt động"
                ? "Bạn có chắc muốn tạm khóa tài khoản nhân viên này không?"
                : "Bạn có chắc muốn mở khóa tài khoản nhân viên này không?";

        if (!window.confirm(confirmMessage)) return;

        try {
            console.log("Gọi API toggle employeeId:", staff.employeeId);

            const updatedEmployee = await toggleProviderEmployeeStatus(
                staff.employeeId
            );

            console.log("Kết quả toggle:", updatedEmployee);

            const updatedStaff = mapEmployeeToStaff(updatedEmployee);

            setStaffs((prev) =>
                prev.map((item) =>
                    item.employeeId === staff.employeeId ? updatedStaff : item
                )
            );

            if (selectedStaff?.employeeId === staff.employeeId) {
                setSelectedStaff(updatedStaff);
            }
        } catch (error) {
            console.error("Lỗi đổi trạng thái nhân viên:", error);

            alert(
                error.response?.data?.message ||
                    error.response?.data?.error ||
                    "Không thể đổi trạng thái nhân viên"
            );
        }
    };

    return (
        <div className="space-y-2 max-w-7xl mx-auto pt-0 px-2 pb-2 bg-[#F5EFEB] rounded-xl min-h-screen text-navy">
            <div className="space-y-3">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between border-b border-sky pb-2.5">
                    <div>
                        <h1 className="text-base font-extrabold text-navy tracking-tight uppercase">
                            Quản lý nhân viên
                        </h1>

                        <p className="text-[11px] text-teal mt-0.5">
                            Danh sách nhân viên, trạng thái hoạt động và thông tin làm việc.
                        </p>
                    </div>

                    <button
                        onClick={handleOpenCreate}
                        className="h-8 px-3 rounded-lg bg-navy text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#44598A] transition self-start md:self-auto"
                    >
                        <Plus size={14} />
                        Thêm nhân viên
                    </button>
                </div>

                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">

                    {/* BỘ LỌC */}
                    <section className="flex items-center gap-2 flex-wrap">
                        {["Tất cả", "Đang hoạt động", "Tạm khóa"].map((item) => (
                            <button
                                key={item}
                                onClick={() => setStatusFilter(item)}
                                className={`px-2.5 h-8 rounded-lg border text-[11px] font-bold transition ${
                                    statusFilter === item
                                        ? "bg-navy border-navy text-white"
                                        : "bg-white border-sky text-navy hover:bg-beige"
                                }`}
                            >
                                {item}
                                <span className="ml-1">
                                    (
                                    {item === "Tất cả"
                                        ? staffs.length
                                        : staffs.filter(
                                            (staff) => staff.status === item
                                        ).length}
                                    )
                                </span>
                            </button>
                        ))}
                    </section>

                    {/* TÌM KIẾM */}
                    <div className="flex h-8 w-full md:w-[330px] items-center gap-2 rounded-lg border border-[#D9E6F2] bg-white px-3">
                        <Search
                            size={14}
                            className="shrink-0 text-[#7895A5]"
                        />

                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Tìm nhân viên..."
                            className="h-full flex-1 bg-transparent text-[11px] text-[#2F416D] outline-none placeholder:text-[#9AAEB8]"
                        />
                    </div>
                </div>

                <div className="mt-4 flex items-start gap-4">

                    {/* DANH SÁCH NHÂN VIÊN */}
                    <div className="min-w-0 flex-1">
                        {filteredStaffs.length === 0 ? (
                            <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D9E5] bg-white/70 px-5 text-center">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                                    <Users size={21} />
                                </div>

                                <h3 className="mt-3 text-[13px] font-bold text-[#2F416D]">
                                    Không tìm thấy nhân viên
                                </h3>

                                <p className="mt-1 text-[11px] text-[#7895A5]">
                                    Thử thay đổi từ khóa tìm kiếm hoặc trạng thái lọc.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                {filteredStaffs.map((staff) => (
                                    <EmployeeCard
                                        key={staff.id}
                                        staff={staff}
                                        selected={selectedStaff?.employeeId === staff.employeeId}
                                        onView={() => setSelectedStaff(staff)}
                                        onEdit={() => handleOpenEdit(staff)}
                                        onToggleLock={() => handleToggleLock(staff)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* PANEL CHI TIẾT */}
                    <div className="w-[390px] shrink-0">
                        {selectedStaff ? (
                            <StaffDetailPanel
                                staff={selectedStaff}
                                onClose={() => setSelectedStaff(null)}
                                onEdit={() => handleOpenEdit(selectedStaff)}
                                onDelete={() => handleDelete(selectedStaff.id)}
                                onToggleLock={() => handleToggleLock(selectedStaff)}
                            />
                        ) : (
                            <StaffDetailEmpty />
                        )}
                    </div>
                </div>
            </div>

            {showForm && (
                <StaffFormModal
                    initialData={editingStaff}
                    onClose={() => {
                        setShowForm(false);
                        setEditingStaff(null);
                    }}
                    onSave={handleSave}
                />
            )}
        </div>
    );
}

function EmployeeCard({
    staff,
    selected,
    onView,
    onEdit,
    onToggleLock,
}) {
    const [showMenu, setShowMenu] = useState(false);

    return (
        <div
            onClick={onView}
            className={`group relative cursor-pointer rounded-2xl border bg-white p-3 transition duration-200 hover:-translate-y-[1px] hover:shadow-[0_7px_20px_rgba(47,65,109,0.08)] ${
                selected
                    ? "border-[#7FA6C4] ring-2 ring-[#DCEAF4]"
                    : "border-[#D9E6F2] hover:border-[#BCD0E0]"
            }`}
        >
            <div className="flex items-center gap-3">
                <Avatar
                    staff={staff}
                    size="card"
                />

                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[13px] font-extrabold text-[#2F416D]">
                        {staff.name}
                    </h3>

                    <p className="mt-0.5 text-[10px] font-semibold text-[#8AA0AC]">
                        {staff.id}
                    </p>

                    <div className="mt-1.5">
                        <StatusBadge status={staff.status} />
                    </div>
                </div>

                <div className="relative shrink-0">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowMenu((prev) => !prev);
                        }}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7895A5] transition hover:bg-[#EEF4F8] hover:text-[#2F416D]"
                    >
                        <span className="text-[18px] leading-none">
                            ⋯
                        </span>
                    </button>

                    {showMenu && (
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 top-9 z-30 w-[150px] rounded-xl border border-[#D9E6F2] bg-white p-1.5 shadow-xl"
                        >
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowMenu(false);
                                    onEdit();
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[11px] font-semibold text-[#2F416D] transition hover:bg-[#F5F8FB]"
                            >
                                <Pencil size={13} />
                                Sửa thông tin
                            </button>

                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowMenu(false);
                                    onToggleLock();
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[11px] font-semibold text-[#2F416D] transition hover:bg-[#F5F8FB]"
                            >
                                {staff.status === "Đang hoạt động" ? (
                                    <Lock size={13} />
                                ) : (
                                    <Unlock size={13} />
                                )}

                                {staff.status === "Đang hoạt động"
                                    ? "Tạm khóa"
                                    : "Mở khóa"}
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function StaffDetailEmpty() {
    return (
        <div className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D9E5] bg-white/70 px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                <Users size={22} />
            </div>

            <h3 className="mt-4 text-[13px] font-extrabold text-[#2F416D]">
                Chọn một nhân viên
            </h3>

            <p className="mt-1.5 max-w-[220px] text-[11px] leading-5 text-[#7895A5]">
                Chọn một nhân viên trong danh sách để xem thông tin chi tiết.
            </p>
        </div>
    );
}

function StaffDetailPanel({
    staff,
    onClose,
    onEdit,
    onDelete,
    onToggleLock,
}) {
    return (
        <div className="sticky top-4 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-[#FAFCFE] shadow-[0_8px_24px_rgba(47,65,109,0.06)]">
            <div className="flex max-h-[calc(100vh-120px)] flex-col">

                {/* HEADER */}
                <div className="flex h-[64px] shrink-0 items-center justify-between border-b border-[#D9E6F2] bg-white px-5">
                    <div>
                        <h2 className="text-[14px] font-extrabold text-[#2F416D]">
                            Hồ sơ nhân viên
                        </h2>

                        <p className="mt-0.5 text-[10px] text-[#7895A5]">
                            Thông tin và trạng thái làm việc
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#587C8D] transition hover:bg-[#EEF4F8]"
                    >
                        ✕
                    </button>
                </div>

                {/* CONTENT */}
                <div className="flex-1 overflow-y-auto px-4 py-4">

                    <div className="flex flex-col items-center text-center">
                        <Avatar
                            staff={staff}
                            size="xlarge"
                        />

                        <h3 className="mt-3 text-[16px] font-extrabold text-[#2F416D]">
                            {staff.name}
                        </h3>

                        <p className="mt-0.5 text-[10px] font-semibold text-[#8AA0AC]">
                            {staff.id}
                        </p>

                        <div className="mt-2">
                            <StatusBadge status={staff.status} />
                        </div>
                    </div>

                    {/* THÔNG TIN CÁ NHÂN */}
                    <DrawerSection title="Thông tin cá nhân">
                        <DrawerRow
                            label="Họ và tên"
                            value={staff.name}
                        />

                        <DrawerRow
                            label="Số điện thoại"
                            value={staff.phone}
                        />

                        <DrawerRow
                            label="Email"
                            value={staff.email}
                        />

                        <DrawerRow
                            label="Giới tính"
                            value={staff.gender}
                        />

                        <DrawerRow
                            label="Ngày sinh"
                            value={formatDate(staff.dateOfBirth)}
                        />
                    </DrawerSection>

                    {/* THÔNG TIN LÀM VIỆC */}
                    <DrawerSection title="Thông tin làm việc">
                        <DrawerRow
                            label="Mã nhân viên"
                            value={staff.id}
                        />

                        <DrawerRow
                            label="Ngày vào làm"
                            value={staff.joinDate}
                        />

                        <DrawerRow
                            label="Trạng thái"
                            value={staff.status}
                        />

                        <DrawerRow
                            label="Đăng nhập gần nhất"
                            value={staff.lastLoginAt}
                        />

                        <DrawerRow
                            label="Cập nhật gần nhất"
                            value={staff.updatedAt}
                        />
                    </DrawerSection>
                </div>

                {/* FOOTER */}
                <div className="shrink-0 border-t border-[#D9E6F2] bg-white p-4">

                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={onEdit}
                            className="h-9 rounded-xl border border-[#C9D9E5] bg-white text-[11px] font-bold text-[#2F416D] transition hover:bg-[#F5F8FB]"
                        >
                            Sửa thông tin
                        </button>

                        <button
                            type="button"
                            onClick={onToggleLock}
                            className="h-9 rounded-xl border border-[#C9D9E5] bg-white text-[11px] font-bold text-[#2F416D] transition hover:bg-[#F5F8FB]"
                        >
                            {staff.status === "Đang hoạt động"
                                ? "Tạm khóa"
                                : "Mở khóa"}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={onDelete}
                        className="mt-2 h-9 w-full rounded-xl bg-red-50 text-[11px] font-bold text-red-500 transition hover:bg-red-100"
                    >
                        Xóa nhân viên
                    </button>
                </div>
            </div>
        </div>
    );
}

function DrawerSection({
    title,
    children,
}) {
    return (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">
            <div className="border-b border-[#E6EEF4] px-4 py-3">
                <h4 className="text-[12px] font-extrabold text-[#2F416D]">
                    {title}
                </h4>
            </div>

            <div className="px-4 py-1">
                {children}
            </div>
        </div>
    );
}

function DrawerRow({
    label,
    value,
}) {
    return (
        <div className="grid grid-cols-[125px_1fr] gap-3 border-b border-[#EDF2F6] py-2.5 last:border-b-0">
            <span className="text-[10.5px] font-semibold text-[#7895A5]">
                {label}
            </span>

            <span className="break-words text-[11px] font-bold text-[#344B63]">
                {value || "Chưa cập nhật"}
            </span>
        </div>
    );
}

function DetailRow({ label, value }) {
    return (
        <div className="flex items-center py-2 border-b border-sky/20 last:border-b-0">
            <div className="w-36 shrink-0">
                <span className="text-[11px] font-bold text-teal">
                    {label}
                </span>
            </div>

            <div className="flex-1 min-w-0">
                <span className="text-xs font-semibold text-navy break-words">
                    {value || "Chưa cập nhật"}
                </span>
            </div>
        </div>
    );
}

function Avatar({ staff, size = "small" }) {
    const [imageError, setImageError] = useState(false);

    const avatarSrc = getAvatarUrl(staff.avatar);

    useEffect(() => {
        setImageError(false);
    }, [avatarSrc]);

    const sizeClass = {
        small: "w-10 h-10 text-xs",
        card: "w-12 h-12 text-xs",
        large: "w-40 h-40 text-5xl",
        xlarge: "w-24 h-24 text-2xl",
    };

    return (
        <div
            className={`
                ${sizeClass[size] || sizeClass.small}
                rounded-full
                bg-[#EEF5FB]
                border-[3px]
                border-white
                shadow-sm
                text-navy
                font-extrabold
                flex
                items-center
                justify-center
                overflow-hidden
                shrink-0
            `}
        >
            {avatarSrc && !imageError ? (
                <img
                    src={avatarSrc}
                    alt={staff.name || "Avatar"}
                    className="w-full h-full object-cover"
                    onError={() => setImageError(true)}
                />
            ) : (
                <span>{getInitials(staff.name)}</span>
            )}
        </div>
    );
}

function StaffFormModal({ initialData, onClose, onSave }) {
    const [form, setForm] = useState({
        name: initialData?.name || "",
        phone: initialData?.phone || "",
        email: initialData?.email || "",
        password: "",
        gender: initialData?.gender || "",
        dateOfBirth: initialData?.dateOfBirth || "",
        avatar: initialData?.avatar || "",
        avatarFile: null,
    });

    const [errorMessage, setErrorMessage] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            [name]: value || "",
        }));
    };

    const handleAvatarChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setForm((prev) => ({
            ...prev,
            avatarFile: file,
            avatar: URL.createObjectURL(file),
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const name = form.name || "";
        const email = form.email || "";
        const phone = form.phone || "";
        const password = form.password || "";
        const gender = form.gender || "";
        const dateOfBirth = form.dateOfBirth || "";

        if (!name.trim()) {
            setErrorMessage("Vui lòng nhập họ tên nhân viên");
            return;
        }

        if (!phone.trim()) {
            setErrorMessage("Vui lòng nhập số điện thoại nhân viên");
            return;
        }

        if (!email.trim()) {
            setErrorMessage("Vui lòng nhập email nhân viên");
            return;
        }

        if (!initialData && !password.trim()) {
            setErrorMessage("Vui lòng nhập mật khẩu cho nhân viên");
            return;
        }

        if (!gender) {
            setErrorMessage("Vui lòng chọn giới tính");
            return;
        }

        if (!dateOfBirth) {
            setErrorMessage("Vui lòng chọn ngày sinh");
            return;
        }

        try {
            setErrorMessage("");
            await onSave(form);
        } catch (error) {
            const data = error.response?.data;

            setErrorMessage(
                data?.message ||
                    data?.error ||
                    (typeof data === "string" ? data : null) ||
                    error.message ||
                    "Có lỗi xảy ra khi lưu nhân viên"
            );
        }
    };

    return (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4">
            <div className="w-full max-w-2xl bg-white rounded-xl border border-sky shadow-xl overflow-hidden">
                <div className="p-4 border-b border-sky bg-[#EEF5FB]">
                    <h2 className="text-sm font-extrabold text-navy">
                        {initialData ? "Cập nhật nhân viên" : "Thêm nhân viên"}
                    </h2>
                    <p className="text-[11px] text-teal mt-0.5">
                        Cập nhật thông tin cơ bản và ảnh đại diện nhân viên.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="p-4 space-y-3">
                    <div className="flex items-center gap-4 pb-3 border-b border-sky/40">
                        <Avatar staff={form} size="large" />

                        <div>
                            <label className="inline-flex items-center justify-center h-8 px-3 rounded-lg bg-navy text-white text-xs font-bold cursor-pointer hover:bg-[#44598A] transition">
                                Chọn ảnh đại diện
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarChange}
                                    className="hidden"
                                />
                            </label>

                            <p className="text-[10px] text-teal mt-1">
                                Ảnh sẽ hiển thị trước khi lưu.
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <Input
                            label="Họ tên"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                        />

                        <Input
                            label="Số điện thoại"
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                        />

                        <Input
                            label="Email"
                            name="email"
                            type="email"
                            value={form.email}
                            onChange={handleChange}
                        />

                        {!initialData && (
                            <Input
                                label="Mật khẩu"
                                name="password"
                                type="password"
                                value={form.password}
                                onChange={handleChange}
                            />
                        )}

                        <Select
                            label="Giới tính"
                            name="gender"
                            value={form.gender}
                            onChange={handleChange}
                            options={[
                                { value: "", label: "Chọn giới tính" },
                                { value: "Nam", label: "Nam" },
                                { value: "Nữ", label: "Nữ" },
                                { value: "Khác", label: "Khác" },
                            ]}
                        />

                        <DateInput
                            label="Ngày sinh"
                            name="dateOfBirth"
                            value={form.dateOfBirth}
                            onChange={handleChange}
                        />
                    </div>

                    {errorMessage && (
                        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600">
                            {errorMessage}
                        </div>
                    )}

                    <div className="pt-3 border-t border-sky flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="h-8 px-3 rounded-lg border border-sky text-navy text-xs font-bold hover:bg-beige transition"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            className="h-8 px-4 rounded-lg bg-navy text-white text-xs font-bold hover:bg-[#44598A] transition"
                        >
                            {initialData ? "Lưu thay đổi" : "Thêm nhân viên"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

function Input({ label, ...props }) {
    return (
        <div>
            <label className="text-xs font-bold text-navy mb-1.5 block">
                {label}
            </label>

            <input
                {...props}
                className="w-full h-9 rounded-lg border border-sky px-3 outline-none text-xs text-navy focus:border-navy"
            />
        </div>
    );
}

function Select({ label, options = [], ...props }) {
    return (
        <div>
            <label className="text-xs font-bold text-navy mb-1.5 block">
                {label}
            </label>

            <select
                {...props}
                className="w-full h-9 rounded-lg border border-sky px-3 outline-none text-xs text-navy bg-white focus:border-navy"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}

function DateInput({ label, ...props }) {
    return (
        <div>
            <label className="text-xs font-bold text-navy mb-1.5 block">
                {label}
            </label>

            <input
                type="date"
                {...props}
                className="w-full h-9 rounded-lg border border-sky px-3 outline-none text-xs text-navy bg-white focus:border-navy"
            />
        </div>
    );
}

function StatusBadge({ status }) {
    const styles = {
        "Đang hoạt động": "bg-green-50 text-green-600",
        "Tạm khóa": "bg-orange-50 text-orange-500",
    };

    return (
        <span
            className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                styles[status] || "bg-sky/40 text-navy"
            }`}
        >
            {status}
        </span>
    );
}
