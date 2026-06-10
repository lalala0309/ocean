import {
    ArrowLeft,
    Eye,
    Lock,
    Mail,
    Pencil,
    Phone,
    Plus,
    Search,
    Unlock,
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
import { useAuth } from "../../context/AuthContext";

const getApiOrigin = () => {
    const baseUrl =
        import.meta.env.VITE_API_BASE_URL ||
        import.meta.env.VITE_API_URL ||
        "http://localhost:8080";

    return baseUrl.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return "";

    if (avatarUrl.startsWith("blob:")) return avatarUrl;

    if (avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://")) {
        return avatarUrl;
    }

    if (avatarUrl.startsWith("/uploads")) {
        return `http://localhost:8081${avatarUrl}`;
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

    if (selectedStaff) {
        return (
            <>
                <StaffDetail
                    staff={selectedStaff}
                    onBack={() => setSelectedStaff(null)}
                    onEdit={() => handleOpenEdit(selectedStaff)}
                    onDelete={() => handleDelete(selectedStaff.id)}
                    onToggleLock={() => handleToggleLock(selectedStaff)}
                />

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
            </>
        );
    }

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

                <section className="bg-white border border-sky rounded-xl shadow-xs overflow-hidden">
                    <div className="p-3 border-b border-sky grid grid-cols-12 gap-3">
                        <div className="col-span-12 md:col-span-7 h-9 rounded-lg border border-sky px-3 flex items-center gap-2">
                            <Search size={14} className="text-teal" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm kiếm tên nhân viên, số điện thoại, email..."
                                className="flex-1 outline-none text-xs text-navy"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-[#EEF5FB] text-[11px] font-bold text-navy">
                        <div className="col-span-4">Nhân viên</div>
                        <div className="col-span-3">Thông tin liên hệ</div>
                        <div className="col-span-2 text-center">Trạng thái</div>
                        <div className="col-span-1 text-center">Đơn</div>
                        <div className="col-span-2 text-center">Thao tác</div>
                    </div>

                    {filteredStaffs.length === 0 ? (
                        <div className="px-4 py-8 text-center text-[11px] text-teal">
                            Không có nhân viên nào phù hợp.
                        </div>
                    ) : (
                        filteredStaffs.map((staff) => (
                            <div
                                key={staff.id}
                                className="grid grid-cols-12 gap-4 items-center px-4 py-3 border-b border-sky/70 hover:bg-[#F8FBFD] transition"
                            >
                                <div className="col-span-4 flex items-center gap-2">
                                    <Avatar staff={staff} size="small" />

                                    <div>
                                        <h3 className="text-xs font-extrabold text-navy">
                                            {staff.name}
                                        </h3>
                                        <p className="text-[10px] text-teal mt-0.5">
                                            {staff.id} • Vào làm{" "}
                                            {staff.joinDate}
                                        </p>
                                    </div>
                                </div>

                                <div className="col-span-3">
                                    <p className="text-xs text-navy flex items-center gap-1">
                                        <Phone size={12} className="text-teal" />
                                        {staff.phone}
                                    </p>

                                    <p className="text-[10px] text-teal mt-1 flex items-center gap-1">
                                        <Mail size={11} />
                                        {staff.email}
                                    </p>
                                </div>

                                <div className="col-span-2 text-center">
                                    <StatusBadge status={staff.status} />
                                </div>

                                <div className="col-span-1 text-center text-xs font-bold text-navy">
                                    {staff.completedOrders}
                                </div>

                                <div className="col-span-2 flex justify-center gap-1">
                                    <button
                                        onClick={() => setSelectedStaff(staff)}
                                        className="w-8 h-8 rounded-lg border border-sky text-navy flex items-center justify-center hover:bg-beige transition"
                                        title="Xem"
                                    >
                                        <Eye size={13} />
                                    </button>

                                    <button
                                        onClick={() => handleOpenEdit(staff)}
                                        className="w-8 h-8 rounded-lg border border-sky text-navy flex items-center justify-center hover:bg-beige transition"
                                        title="Sửa"
                                    >
                                        <Pencil size={13} />
                                    </button>

                                    <button
                                        onClick={() => handleToggleLock(staff)}
                                        className="w-8 h-8 rounded-lg border border-sky text-navy flex items-center justify-center hover:bg-beige transition"
                                        title="Tạm khóa / mở khóa"
                                    >
                                        {staff.status === "Đang hoạt động" ? (
                                            <Lock size={13} />
                                        ) : (
                                            <Unlock size={13} />
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))
                    )}
                </section>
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

function StaffDetail({ staff, onBack, onEdit, onDelete, onToggleLock }) {
    return (
        <div className="space-y-2 max-w-7xl mx-auto pt-0 px-2 pb-2 bg-[#F5EFEB] rounded-xl min-h-screen text-navy">
            <div className="flex items-center gap-2 border-b border-sky pb-2.5">
                <button
                    onClick={onBack}
                    className="w-8 h-8 rounded-lg border border-sky text-navy flex items-center justify-center hover:bg-beige transition bg-white"
                >
                    <ArrowLeft size={14} />
                </button>

                <div>
                    <h1 className="text-base font-extrabold text-navy tracking-tight uppercase">
                        Chi tiết nhân viên
                    </h1>

                    <p className="text-[11px] text-teal mt-0.5">
                        Thông tin nhân viên và trạng thái làm việc.
                    </p>
                </div>
            </div>

            <section className="bg-white border border-sky rounded-xl shadow-xs overflow-hidden">
                <div className="p-6 flex items-start gap-8">
                    <div className="shrink-0">
                        <Avatar staff={staff} size="large" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 border-b border-sky pb-3 mb-4">
                            <div>
                                <h2 className="text-base font-extrabold text-navy">
                                    {staff.name}
                                </h2>
                            </div>

                            <StatusBadge status={staff.status} />
                        </div>

                        <div className="bg-[#F8FBFD] rounded-xl border border-sky/50 px-4 py-2">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8">
                                <DetailRow label="Mã nhân viên" value={staff.id} />
                                <DetailRow label="Họ và tên" value={staff.name} />
                                <DetailRow label="Email" value={staff.email} />
                                <DetailRow label="Số điện thoại" value={staff.phone} />
                                <DetailRow label="Giới tính" value={staff.gender} />
                                <DetailRow
                                    label="Ngày sinh"
                                    value={formatDate(staff.dateOfBirth)}
                                />
                                <DetailRow
                                    label="Trạng thái tài khoản"
                                    value={staff.status}
                                />
                                <DetailRow
                                    label="Ngày vào làm"
                                    value={staff.joinDate}
                                />
                                <DetailRow
                                    label="Đăng nhập gần nhất"
                                    value={staff.lastLoginAt}
                                />
                                <DetailRow
                                    label="Cập nhật lần cuối"
                                    value={staff.updatedAt}
                                />
                            </div>
                        </div>
                    </div>
                </div>

                <div className="p-4 border-t border-sky flex items-center justify-between">
                    <button
                        onClick={onBack}
                        className="h-8 px-3 rounded-lg border border-sky text-navy text-xs font-bold hover:bg-beige transition bg-white"
                    >
                        Quay lại danh sách
                    </button>

                    <div className="flex items-center gap-1.5">
                        <button
                            onClick={onEdit}
                            className="h-8 px-3 rounded-lg border border-sky text-navy text-xs font-bold hover:bg-beige transition"
                        >
                            Sửa thông tin
                        </button>

                        <button
                            onClick={onToggleLock}
                            className="h-8 px-3 rounded-lg border border-sky text-navy text-xs font-bold hover:bg-beige transition"
                        >
                            {staff.status === "Đang hoạt động"
                                ? "Tạm khóa"
                                : "Mở khóa"}
                        </button>

                        <button
                            onClick={onDelete}
                            className="h-8 px-3 rounded-lg bg-red-50 text-red-500 text-xs font-bold hover:bg-red-100 transition"
                        >
                            Xóa nhân viên
                        </button>
                    </div>
                </div>
            </section>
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
        large: "w-40 h-40 text-5xl",
        xlarge: "w-24 h-24 text-2xl",
    };

    return (
        <div
            className={`
                ${sizeClass[size] || sizeClass.small}
                rounded-full
                bg-[#EEF5FB]
                border-[6px]
                border-white
                shadow-lg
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
