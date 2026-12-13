import { parseApiDateTime, DISPLAY_TIME_ZONE, formatApiDate, formatApiDateTime } from "../../utils/dateTime";

import { useEffect, useMemo, useState } from "react";
import {
    CalendarDays,
    Check,
    Eye,
    Lock,
    Mail,
    MoreHorizontal,
    Pencil,
    Phone,
    Plus,
    Search,
    Unlock,
    Users,
    X,
} from "lucide-react";

import {
    createProviderEmployee,
    deleteProviderEmployee,
    getProviderEmployees,
    toggleProviderEmployeeStatus,
    updateProviderEmployee,
    uploadEmployeeAvatar,
} from "../../api/ProviderApi";

import { API_BASE_URL } from "../../api/apiClient";
import { useAuth } from "../../context/AuthContext";

// =====================================================
// HELPERS
// =====================================================

const getAvatarUrl = (avatarUrl) => {
    if (!avatarUrl) return "";

    if (
        avatarUrl.startsWith("blob:") ||
        avatarUrl.startsWith("http://") ||
        avatarUrl.startsWith("https://")
    ) {
        return avatarUrl;
    }

    if (avatarUrl.startsWith("/uploads")) {
        return `${API_BASE_URL}${avatarUrl}`;
    }

    return avatarUrl;
};

const getInitials = (name = "NV") =>
    (name || "NV")
        .trim()
        .split(/\s+/)
        .map((word) => word[0])
        .join("")
        .slice(-2)
        .toUpperCase();

// Chuẩn hóa giới tính về "Nam" / "Nữ" (dữ liệu cũ có thể là MALE / FEMALE)
const normalizeGender = (gender) => {
    const value = String(gender || "").trim().toLowerCase();

    if (value === "nam" || value === "male" || value === "m") return "Nam";
    if (value === "nữ" || value === "nu" || value === "female" || value === "f") return "Nữ";

    return "Chưa cập nhật";
};

const formatDate = (date) => {
    if (!date) return "Chưa cập nhật";
    if (date.includes("/")) return date;

    const parsed = (parseApiDateTime(date) ?? new Date(NaN));

    return Number.isNaN(parsed.getTime())
        ? "Chưa cập nhật"
        : parsed.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE });
};

const mapEmployeeToStaff = (employee) => ({
    id: `NV${String(employee.employeeId).padStart(3, "0")}`,
    employeeId: employee.employeeId,
    userId: employee.userId,
    name:
        employee.fullName ||
        employee.displayName ||
        "Chưa cập nhật",
    phone: employee.phone || "Chưa cập nhật",
    email: employee.email || "Chưa cập nhật",
    gender: normalizeGender(employee.gender),
    dateOfBirth: employee.dateOfBirth || "",
    joinDate: employee.joinedAt
        ? formatApiDate(employee.joinedAt)
        : "Chưa cập nhật",
    status: employee.isActive
        ? "Đang hoạt động"
        : "Tạm khóa",
    lastLoginAt: employee.lastLoginAt
        ? formatApiDateTime(employee.lastLoginAt)
        : "Chưa đăng nhập",
    updatedAt: employee.updatedAt
        ? formatApiDateTime(employee.updatedAt)
        : "Chưa cập nhật",
    avatar: employee.avatarUrl || "",
    commissionRate: employee.commissionRate ?? null,
    bookingCount: employee.bookingCount ?? 0,
    ratingAvg: employee.ratingAvg ?? 0,
    ratingCount: employee.ratingCount ?? 0,
});

// Ô để trống thì không gửi tỷ lệ, backend sẽ dùng giá trị mặc định/giữ nguyên
const parseCommissionRate = (value) => {
    if (value === "" || value === null || value === undefined) {
        return undefined;
    }

    const number = Number(value);

    return Number.isNaN(number) ? undefined : number;
};

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ProviderStaffManagement() {
    const { user } = useAuth();

    const [staffs, setStaffs] = useState([]);
    const [loading, setLoading] = useState(true);

    const [statusFilter, setStatusFilter] = useState("Tất cả");
    const [search, setSearch] = useState("");

    const [selectedStaff, setSelectedStaff] = useState(null);
    const [editingStaff, setEditingStaff] = useState(null);
    const [showForm, setShowForm] = useState(false);

    // =================================================
    // LOAD EMPLOYEES
    // =================================================

    useEffect(() => {
        if (!user?.authId) {
            setLoading(false);
            return;
        }

        let cancelled = false;

        const loadEmployees = async () => {
            try {
                setLoading(true);

                const data = await getProviderEmployees(
                    user.authId
                );

                if (!cancelled) {
                    setStaffs(data.map(mapEmployeeToStaff));
                }
            } catch (error) {
                console.error(
                    "Lỗi tải danh sách nhân viên:",
                    error
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadEmployees();

        return () => {
            cancelled = true;
        };
    }, [user?.authId]);

    // =================================================
    // FILTER
    // =================================================

    const filteredStaffs = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return staffs.filter((staff) => {
            const matchStatus =
                statusFilter === "Tất cả" ||
                staff.status === statusFilter;

            const matchSearch =
                staff.name.toLowerCase().includes(keyword) ||
                staff.phone.toLowerCase().includes(keyword) ||
                staff.email.toLowerCase().includes(keyword);

            return matchStatus && matchSearch;
        });
    }, [staffs, statusFilter, search]);

    const activeCount = staffs.filter(
        (staff) => staff.status === "Đang hoạt động"
    ).length;

    const lockedCount = staffs.length - activeCount;

    // =================================================
    // FORM ACTIONS
    // =================================================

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
                    commissionRate: parseCommissionRate(
                        formData.commissionRate
                    ),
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
                    avatar:
                        uploadedUser.avatarUrl ||
                        updatedStaff.avatar,
                };
            }

            setStaffs((prev) =>
                prev.map((item) =>
                    item.employeeId === editingStaff.employeeId
                        ? updatedStaff
                        : item
                )
            );

            if (
                selectedStaff?.employeeId ===
                editingStaff.employeeId
            ) {
                setSelectedStaff(updatedStaff);
            }
        } else {
            const providerUserId = user?.authId;

            const savedEmployee = await createProviderEmployee(
                providerUserId,
                {
                    fullName: formData.name,
                    email: formData.email,
                    phone: formData.phone,
                    password: formData.password,
                    gender: formData.gender,
                    dateOfBirth: formData.dateOfBirth,
                    commissionRate: parseCommissionRate(
                        formData.commissionRate
                    ),
                }
            );

            let newStaff = mapEmployeeToStaff(savedEmployee);

            if (formData.avatarFile) {
                const uploadedUser = await uploadEmployeeAvatar(
                    savedEmployee.userId,
                    formData.avatarFile
                );

                newStaff = {
                    ...newStaff,
                    avatar:
                        uploadedUser.avatarUrl ||
                        newStaff.avatar,
                };
            }

            setStaffs((prev) => [newStaff, ...prev]);
        }

        setShowForm(false);
        setEditingStaff(null);
    };

    // =================================================
    // DELETE
    // =================================================

    const handleDelete = async (staffId) => {
        const staff = staffs.find(
            (item) => item.id === staffId
        );

        if (!staff) return;

        if (
            !window.confirm(
                "Bạn có chắc muốn xóa nhân viên này không?"
            )
        ) {
            return;
        }

        try {
            await deleteProviderEmployee(staff.employeeId);

            setStaffs((prev) =>
                prev.filter(
                    (item) =>
                        item.employeeId !== staff.employeeId
                )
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

    // =================================================
    // LOCK / UNLOCK
    // =================================================

    const handleSaveRate = async (staff, rate) => {
        const savedEmployee = await updateProviderEmployee(
            staff.employeeId,
            { commissionRate: rate }
        );

        const updatedStaff = mapEmployeeToStaff(savedEmployee);

        setStaffs((prev) =>
            prev.map((item) =>
                item.employeeId === staff.employeeId
                    ? updatedStaff
                    : item
            )
        );

        if (selectedStaff?.employeeId === staff.employeeId) {
            setSelectedStaff(updatedStaff);
        }
    };

    const handleToggleLock = async (staff) => {
        const confirmMessage =
            staff.status === "Đang hoạt động"
                ? "Bạn có chắc muốn tạm khóa tài khoản nhân viên này không?"
                : "Bạn có chắc muốn mở khóa tài khoản nhân viên này không?";

        if (!window.confirm(confirmMessage)) return;

        try {
            const updatedEmployee =
                await toggleProviderEmployeeStatus(
                    staff.employeeId
                );

            const updatedStaff =
                mapEmployeeToStaff(updatedEmployee);

            setStaffs((prev) =>
                prev.map((item) =>
                    item.employeeId === staff.employeeId
                        ? updatedStaff
                        : item
                )
            );

            if (
                selectedStaff?.employeeId ===
                staff.employeeId
            ) {
                setSelectedStaff(updatedStaff);
            }
        } catch (error) {
            console.error(
                "Lỗi đổi trạng thái nhân viên:",
                error
            );

            alert(
                error.response?.data?.message ||
                    error.response?.data?.error ||
                    "Không thể đổi trạng thái nhân viên"
            );
        }
    };

    // =================================================
    // RENDER
    // =================================================

    return (
        <div className="min-h-full bg-[#F5EFEB] px-4 pt-3 pb-5 xl:px-5">
            <div className="mx-auto max-w-[1440px] space-y-3.5">

                {/* PAGE HEADER */}

                <div className="flex flex-col gap-3 border-b border-[#CBD9E6] pb-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <Users
                                size={17}
                                className="text-[#587C8D]"
                            />

                            <h1 className="text-[18px] font-bold leading-tight text-[#2F416D]">
                                Quản lý nhân viên
                            </h1>
                        </div>

                        <p className="mt-1 text-[10px] leading-relaxed text-[#587C8D]">
                            Quản lý thông tin, tài khoản và trạng thái
                            hoạt động của nhân viên.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="inline-flex h-8 items-center justify-center gap-1.5 self-start rounded-md bg-[#2F416D] px-3.5 text-[10px] font-semibold text-white shadow-sm transition-colors hover:bg-[#587C8D] md:self-auto"
                    >
                        <Plus size={14} />
                        Thêm nhân viên
                    </button>
                </div>

                {/* FILTER AND SEARCH */}

                <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            {
                                label: "Tất cả",
                                count: staffs.length,
                            },
                            {
                                label: "Đang hoạt động",
                                count: activeCount,
                            },
                            {
                                label: "Tạm khóa",
                                count: lockedCount,
                            },
                        ].map((item) => {
                            const active =
                                statusFilter === item.label;

                            return (
                                <button
                                    key={item.label}
                                    type="button"
                                    onClick={() =>
                                        setStatusFilter(item.label)
                                    }
                                    className={`
                                        inline-flex h-8 items-center
                                        gap-1.5 rounded-md border
                                        px-3 text-[10px] font-semibold
                                        transition-colors
                                        ${
                                            active
                                                ? "border-[#2F416D] bg-[#2F416D] text-white"
                                                : "border-[#DDE5EC] bg-white text-[#587C8D] hover:border-[#CBD9E6] hover:bg-[#F8FAFC]"
                                        }
                                    `}
                                >
                                    {item.label}

                                    <span
                                        className={`
                                            rounded px-1.5 py-0.5
                                            text-[9px]
                                            ${
                                                active
                                                    ? "bg-white/15 text-white"
                                                    : "bg-[#EEF3F7] text-[#587C8D]"
                                            }
                                        `}
                                    >
                                        {item.count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex h-8 w-full items-center gap-2 rounded-md border border-[#DDE5EC] bg-white px-3 transition-colors focus-within:border-[#587C8D] lg:w-[300px]">
                        <Search
                            size={14}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Tìm tên, số điện thoại, email..."
                            className="h-full min-w-0 flex-1 bg-transparent text-[10px] text-[#2F416D] outline-none placeholder:text-[#9AAEB8]"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                className="text-[#8AA0AC] hover:text-[#2F416D]"
                                aria-label="Xóa từ khóa"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>
                </div>

                {/* MAIN CONTENT */}

                <div className="grid grid-cols-1 items-start gap-3.5 xl:grid-cols-[minmax(0,1fr)_350px]">

                    {/* EMPLOYEE LIST */}

                    <section className="min-w-0">
                        {loading ? (
                            <div className="rounded-lg border border-[#DDE5EC] bg-white px-4 py-12 text-center text-[11px] text-[#587C8D]">
                                Đang tải danh sách nhân viên...
                            </div>
                        ) : filteredStaffs.length === 0 ? (
                            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD9E6] bg-white px-5 text-center">
                                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                                    <Users size={20} />
                                </div>

                                <h3 className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                                    Không tìm thấy nhân viên
                                </h3>

                                <p className="mt-1 text-[10px] leading-relaxed text-[#587C8D]">
                                    Thử thay đổi từ khóa hoặc bộ lọc trạng thái.
                                </p>
                            </div>
                        ) : (
                            <StaffTable
                                staffs={filteredStaffs}
                                selectedId={selectedStaff?.employeeId}
                                onView={(staff) => setSelectedStaff(staff)}
                                onEdit={(staff) => handleOpenEdit(staff)}
                                onToggleLock={(staff) => handleToggleLock(staff)}
                                onSaveRate={handleSaveRate}
                            />
                        )}
                    </section>

                    {/* DETAIL PANEL */}

                    <aside className="min-w-0">
                        {selectedStaff ? (
                            <StaffDetailPanel
                                staff={selectedStaff}
                                onClose={() =>
                                    setSelectedStaff(null)
                                }
                                onEdit={() =>
                                    handleOpenEdit(selectedStaff)
                                }
                                onDelete={() =>
                                    handleDelete(selectedStaff.id)
                                }
                                onToggleLock={() =>
                                    handleToggleLock(selectedStaff)
                                }
                            />
                        ) : (
                            <StaffDetailEmpty />
                        )}
                    </aside>
                </div>
            </div>

            {/* CREATE / EDIT MODAL */}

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

// =====================================================
// EMPLOYEE CARD
// =====================================================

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
            className={`
                group relative cursor-pointer
                rounded-lg border bg-white
                p-3.5 shadow-sm
                transition-all duration-200
                hover:border-[#B9CBD9]
                hover:shadow-md
                ${
                    selected
                        ? "border-[#587C8D] ring-1 ring-[#CBD9E6]"
                        : "border-[#DDE5EC]"
                }
            `}
        >
            <div className="flex items-start gap-3">
                <Avatar staff={staff} size="card" />

                <div className="min-w-0 flex-1">
                    <h3 className="truncate text-[12px] font-semibold text-[#2F416D]">
                        {staff.name}
                    </h3>

                    <p className="mt-0.5 text-[10px] text-[#8AA0AC]">
                        {staff.id}
                    </p>

                    <div className="mt-2">
                        <StatusBadge status={staff.status} />
                    </div>
                </div>

                <div className="relative shrink-0">
                    <button
                        type="button"
                        onClick={(event) => {
                            event.stopPropagation();
                            setShowMenu((prev) => !prev);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#587C8D] transition hover:bg-[#EEF4F8]"
                        aria-label="Tùy chọn nhân viên"
                    >
                        <MoreHorizontal size={17} />
                    </button>

                    {showMenu && (
                        <div
                            onClick={(event) =>
                                event.stopPropagation()
                            }
                            className="absolute right-0 top-8 z-30 w-[155px] rounded-lg border border-[#DDE5EC] bg-white p-1 shadow-lg"
                        >
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    setShowMenu(false);
                                    onEdit();
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[10px] font-medium text-[#2F416D] hover:bg-[#F3F7FA]"
                            >
                                <Pencil size={13} />
                                Sửa thông tin
                            </button>

                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    setShowMenu(false);
                                    onToggleLock();
                                }}
                                className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[10px] font-medium text-[#2F416D] hover:bg-[#F3F7FA]"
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

            <div className="mt-3 space-y-1.5 border-t border-[#EDF2F6] pt-2.5">
                <div className="flex min-w-0 items-center gap-2 text-[10px] text-[#587C8D]">
                    <Phone size={12} className="shrink-0" />
                    <span className="truncate">
                        {staff.phone}
                    </span>
                </div>

                <div className="flex min-w-0 items-center gap-2 text-[10px] text-[#587C8D]">
                    <Mail size={12} className="shrink-0" />
                    <span className="truncate">
                        {staff.email}
                    </span>
                </div>
            </div>
        </div>
    );
}

// =====================================================
// EMPTY DETAIL
// =====================================================

function StaffDetailEmpty() {
    return (
        <div className="flex min-h-[360px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD9E6] bg-white px-5 text-center xl:min-h-[470px]">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                <Users size={21} />
            </div>

            <h3 className="mt-3 text-[12px] font-semibold text-[#2F416D]">
                Chọn một nhân viên
            </h3>

            <p className="mt-1.5 max-w-[220px] text-[10px] leading-relaxed text-[#587C8D]">
                Chọn nhân viên trong danh sách để xem
                thông tin chi tiết và thực hiện quản lý.
            </p>
        </div>
    );
}

// =====================================================
// STAFF DETAIL PANEL
// =====================================================

function StaffDetailPanel({
    staff,
    onClose,
    onEdit,
    onDelete,
    onToggleLock,
}) {
    return (
        <div className="overflow-hidden rounded-lg border border-[#DDE5EC] bg-white shadow-sm xl:sticky xl:top-4">
            <div className="flex flex-col xl:max-h-[calc(100vh-100px)]">

                {/* HEADER */}

                <div className="flex items-center justify-between border-b border-[#DDE5EC] bg-[#F8FAFC] px-4 py-3">
                    <div>
                        <h2 className="text-[13px] font-semibold text-[#2F416D]">
                            Hồ sơ nhân viên
                        </h2>

                        <p className="mt-0.5 text-[10px] text-[#587C8D]">
                            Thông tin và trạng thái làm việc
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#587C8D] hover:bg-[#E8EFF5]"
                        aria-label="Đóng chi tiết"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* CONTENT */}

                <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3.5">
                    <div className="flex flex-col items-center border-b border-[#EDF2F6] pb-3 text-center">
                        <Avatar
                            staff={staff}
                            size="detail"
                        />

                        <h3 className="mt-2 text-[14px] font-semibold text-[#2F416D]">
                            {staff.name}
                        </h3>

                        <p className="mt-0.5 text-[10px] text-[#8AA0AC]">
                            {staff.id}
                        </p>

                        <div className="mt-2">
                            <StatusBadge status={staff.status} />
                        </div>
                    </div>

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
                            label="Cập nhật gần nhất"
                            value={staff.updatedAt}
                        />
                    </DrawerSection>
                </div>

                {/* ACTIONS */}

                <div className="shrink-0 border-t border-[#DDE5EC] bg-white p-3">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={onEdit}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#CBD9E6] bg-white px-2 text-[10px] font-semibold text-[#2F416D] transition hover:bg-[#F3F7FA]"
                        >
                            <Pencil size={12} />
                            Sửa thông tin
                        </button>

                        <button
                            type="button"
                            onClick={onToggleLock}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#CBD9E6] bg-white px-2 text-[10px] font-semibold text-[#2F416D] transition hover:bg-[#F3F7FA]"
                        >
                            {staff.status === "Đang hoạt động" ? (
                                <Lock size={12} />
                            ) : (
                                <Unlock size={12} />
                            )}

                            {staff.status === "Đang hoạt động"
                                ? "Tạm khóa"
                                : "Mở khóa"}
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={onDelete}
                        className="mt-2 h-8 w-full rounded-md border border-red-100 bg-red-50 text-[10px] font-semibold text-red-500 transition hover:bg-red-100"
                    >
                        Xóa nhân viên
                    </button>
                </div>
            </div>
        </div>
    );
}

// =====================================================
// DETAIL SECTION
// =====================================================

function DrawerSection({ title, children }) {
    return (
        <div className="mt-3 overflow-hidden rounded-md border border-[#DDE5EC] bg-white">
            <div className="border-b border-[#EDF2F6] bg-[#FAFCFD] px-3 py-2">
                <h4 className="text-[11px] font-semibold text-[#2F416D]">
                    {title}
                </h4>
            </div>

            <div className="px-3 py-0.5">
                {children}
            </div>
        </div>
    );
}

function DrawerRow({ label, value }) {
    return (
        <div className="grid grid-cols-[115px_minmax(0,1fr)] gap-2 border-b border-[#EDF2F6] py-2 last:border-b-0">
            <span className="text-[10px] text-[#587C8D]">
                {label}
            </span>

            <span className="break-words text-[10px] font-semibold text-[#2F416D]">
                {value || "Chưa cập nhật"}
            </span>
        </div>
    );
}

// =====================================================
// AVATAR
// =====================================================

function Avatar({ staff, size = "card" }) {
    const [imageError, setImageError] = useState(false);

    const avatarSrc = getAvatarUrl(staff.avatar);

    useEffect(() => {
        setImageError(false);
    }, [avatarSrc]);

    const sizes = {
        table: "h-9 w-9 text-[11px]",
        card: "h-12 w-12 text-[13px]",
        detail: "h-[76px] w-[76px] text-[20px]",
        form: "h-[76px] w-[76px] text-[20px]",
    };

    return (
        <div
            className={`
                flex shrink-0 items-center justify-center
                overflow-hidden rounded-full
                border-2 border-white
                bg-[#E8F0F6]
                font-semibold text-[#2F416D]
                shadow-sm
                ${sizes[size] || sizes.card}
            `}
        >
            {avatarSrc && !imageError ? (
                <img
                    src={avatarSrc}
                    alt={staff.name || "Ảnh nhân viên"}
                    className="h-full w-full object-cover"
                    onError={() => setImageError(true)}
                />
            ) : (
                <span>{getInitials(staff.name)}</span>
            )}
        </div>
    );
}

// =====================================================
// CREATE / EDIT FORM MODAL
// =====================================================

function StaffFormModal({
    initialData,
    onClose,
    onSave,
}) {
    const [form, setForm] = useState({
        name: initialData?.name || "",
        phone: initialData?.phone || "",
        email: initialData?.email || "",
        password: "",
        gender:
            initialData?.gender === "Chưa cập nhật"
                ? ""
                : initialData?.gender || "",
        dateOfBirth: initialData?.dateOfBirth || "",
        commissionRate: initialData?.commissionRate ?? "",
        avatar: initialData?.avatar || "",
        avatarFile: null,
    });

    const [errorMessage, setErrorMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    // =================================================
    // INPUT CHANGES
    // =================================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setForm((prev) => ({
            ...prev,
            [name]: value || "",
        }));
    };

    const handleAvatarChange = (event) => {
        const file = event.target.files?.[0];

        if (!file) return;

        setForm((prev) => ({
            ...prev,
            avatarFile: file,
            avatar: URL.createObjectURL(file),
        }));
    };

    // =================================================
    // SUBMIT
    // =================================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (submitting) return;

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

        const rateText = String(form.commissionRate ?? "").trim();

        if (rateText !== "") {
            const rate = Number(rateText);

            if (Number.isNaN(rate) || rate < 0 || rate > 100) {
                setErrorMessage(
                    "Tỷ lệ hoa hồng phải từ 0 đến 100"
                );
                return;
            }
        }

        try {
            setErrorMessage("");
            setSubmitting(true);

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
        } finally {
            setSubmitting(false);
        }
    };

    // =================================================
    // MODAL UI
    // =================================================

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B4D]/45 p-3 sm:p-4">
            <div className="flex max-h-[92vh] w-full max-w-[620px] flex-col overflow-hidden rounded-lg border border-[#DDE5EC] bg-white shadow-xl">

                {/* HEADER */}

                <div className="flex shrink-0 items-center justify-between border-b border-[#DDE5EC] bg-[#F8FAFC] px-4 py-3">
                    <div>
                        <h2 className="text-[14px] font-semibold text-[#2F416D]">
                            {initialData
                                ? "Cập nhật nhân viên"
                                : "Thêm nhân viên"}
                        </h2>

                        <p className="mt-0.5 text-[10px] text-[#587C8D]">
                            Thông tin cơ bản và ảnh đại diện nhân viên.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[#587C8D] hover:bg-[#E8EFF5] disabled:opacity-50"
                        aria-label="Đóng biểu mẫu"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* FORM */}

                <form
                    onSubmit={handleSubmit}
                    className="min-h-0 flex-1 overflow-y-auto"
                >
                    <div className="space-y-4 p-4">

                        {/* AVATAR */}

                        <div className="flex items-center gap-3 rounded-md border border-[#DDE5EC] bg-[#FAFCFD] p-3">
                            <Avatar staff={form} size="form" />

                            <div className="min-w-0">
                                <p className="text-[11px] font-semibold text-[#2F416D]">
                                    Ảnh đại diện
                                </p>

                                <p className="mt-0.5 text-[10px] text-[#587C8D]">
                                    Chọn ảnh để cập nhật hình đại diện nhân viên.
                                </p>

                                <label className="mt-2 inline-flex h-7 cursor-pointer items-center justify-center rounded-md border border-[#CBD9E6] bg-white px-3 text-[10px] font-semibold text-[#2F416D] transition hover:bg-[#F3F7FA]">
                                    Chọn ảnh
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleAvatarChange}
                                        disabled={submitting}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        </div>

                        {/* INPUTS */}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <InputField
                                label="Họ và tên"
                                name="name"
                                value={form.name}
                                onChange={handleChange}
                                disabled={submitting}
                            />

                            <InputField
                                label="Số điện thoại"
                                name="phone"
                                value={form.phone}
                                onChange={handleChange}
                                disabled={submitting}
                            />

                            <InputField
                                label="Email"
                                name="email"
                                type="email"
                                value={form.email}
                                onChange={handleChange}
                                disabled={submitting}
                            />

                            {!initialData && (
                                <InputField
                                    label="Mật khẩu"
                                    name="password"
                                    type="password"
                                    value={form.password}
                                    onChange={handleChange}
                                    disabled={submitting}
                                />
                            )}

                            <SelectField
                                label="Giới tính"
                                name="gender"
                                value={form.gender}
                                onChange={handleChange}
                                disabled={submitting}
                                options={[
                                    {
                                        value: "",
                                        label: "Chọn giới tính",
                                    },
                                    {
                                        value: "Nam",
                                        label: "Nam",
                                    },
                                    {
                                        value: "Nữ",
                                        label: "Nữ",
                                    },
                                    {
                                        value: "Khác",
                                        label: "Khác",
                                    },
                                ]}
                            />

                            <InputField
                                label="Ngày sinh"
                                name="dateOfBirth"
                                type="date"
                                value={form.dateOfBirth}
                                onChange={handleChange}
                                disabled={submitting}
                            />

                            <InputField
                                label="Tỷ lệ hoa hồng (%)"
                                name="commissionRate"
                                type="number"
                                min="0"
                                max="100"
                                step="0.5"
                                placeholder="Để trống = mặc định của shop"
                                value={form.commissionRate}
                                onChange={handleChange}
                                disabled={submitting}
                            />
                        </div>

                        {errorMessage && (
                            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-[10px] font-medium text-red-600">
                                {errorMessage}
                            </div>
                        )}
                    </div>

                    {/* FOOTER */}

                    <div className="sticky bottom-0 flex justify-end gap-2 border-t border-[#DDE5EC] bg-white px-4 py-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            className="h-8 rounded-md border border-[#CBD9E6] bg-white px-3.5 text-[10px] font-semibold text-[#587C8D] transition hover:bg-[#F3F7FA] disabled:opacity-50"
                        >
                            Hủy
                        </button>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-[#2F416D] px-4 text-[10px] font-semibold text-white transition hover:bg-[#587C8D] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting ? (
                                "Đang lưu..."
                            ) : (
                                <>
                                    <Check size={13} />
                                    {initialData
                                        ? "Lưu thay đổi"
                                        : "Thêm nhân viên"}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// =====================================================
// FORM FIELDS
// =====================================================

function InputField({ label, ...props }) {
    return (
        <div className="min-w-0">
            <label className="mb-1.5 block text-[10px] font-semibold text-[#2F416D]">
                {label}
            </label>

            <input
                {...props}
                className="h-9 w-full rounded-md border border-[#CBD9E6] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/10 disabled:bg-[#F4F6F8]"
            />
        </div>
    );
}

function SelectField({
    label,
    options = [],
    ...props
}) {
    return (
        <div className="min-w-0">
            <label className="mb-1.5 block text-[10px] font-semibold text-[#2F416D]">
                {label}
            </label>

            <select
                {...props}
                className="h-9 w-full rounded-md border border-[#CBD9E6] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/10 disabled:bg-[#F4F6F8]"
            >
                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({ status }) {
    const active = status === "Đang hoạt động";

    return (
        <span
            className={`
                inline-flex items-center gap-1.5
                rounded-full px-2.5 py-1
                text-[9px] font-semibold
                ${
                    active
                        ? "bg-[#EAF7F0] text-[#32835B]"
                        : "bg-[#FFF4E8] text-[#B97936]"
                }
            `}
        >
            <span
                className={`
                    h-1.5 w-1.5 rounded-full
                    ${
                        active
                            ? "bg-[#32835B]"
                            : "bg-[#B97936]"
                    }
                `}
            />

            {status}
        </span>
    );
}

// =====================================================
// STAFF TABLE
// =====================================================

function StaffTable({
    staffs,
    selectedId,
    onView,
    onEdit,
    onToggleLock,
    onSaveRate,
}) {
    return (
        <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                <h2 className="text-[13px] font-bold text-[#2F416D]">
                    Danh sách nhân viên ({staffs.length})
                </h2>

                <p className="hidden text-[10px] text-[#6A8492] sm:block">
                    Bấm vào tỷ lệ hoa hồng để chỉnh nhanh
                </p>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-[11px]">
                    <thead className="bg-[#F5F9FC] text-[10px] uppercase text-[#6A8492]">
                        <tr>
                            <th className="px-4 py-2.5 font-semibold">Nhân viên</th>
                            <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                            <th className="px-4 py-2.5 text-center font-semibold">Số đơn</th>
                            <th className="px-4 py-2.5 text-center font-semibold">Đánh giá</th>
                            <th className="px-4 py-2.5 text-center font-semibold">Hoa hồng</th>
                            <th className="px-4 py-2.5 text-right font-semibold">Thao tác</th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-[#EDF2F5]">
                        {staffs.map((staff) => {
                            const selected = selectedId === staff.employeeId;

                            return (
                                <tr
                                    key={staff.employeeId}
                                    onClick={() => onView(staff)}
                                    className={`
                                        cursor-pointer text-[#2F416D] transition-colors
                                        ${selected ? "bg-[#F3F8FB]" : "hover:bg-[#FAFCFD]"}
                                    `}
                                >
                                    <td className="px-4 py-2.5">
                                        <div className="flex items-center gap-2.5">
                                            <Avatar staff={staff} size="table" />

                                            <div className="min-w-0">
                                                <p className="truncate text-[11px] font-bold text-[#2F416D]">
                                                    {staff.name}
                                                </p>

                                                <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-[#8196A0]">
                                                    <span className="font-semibold text-[#587C8D]">{staff.id}</span>
                                                    <span>•</span>
                                                    <span>{staff.phone || "Chưa có SĐT"}</span>
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="px-4 py-2.5">
                                        <StatusBadge status={staff.status} />
                                    </td>

                                    <td className="px-4 py-2.5 text-center">
                                        <span className="inline-block min-w-[28px] rounded-md bg-[#F5F9FC] px-2 py-0.5 text-[11px] font-bold text-[#2F416D]">
                                            {staff.bookingCount}
                                        </span>
                                    </td>

                                    <td className="px-4 py-2.5 text-center text-[10.5px] text-[#587C8D]">
                                        {staff.ratingCount > 0 ? (
                                            <span className="inline-flex items-center gap-1">
                                                <span className="text-amber-400">★</span>
                                                <span className="font-semibold text-[#2F416D]">
                                                    {Number(staff.ratingAvg).toFixed(1)}
                                                </span>
                                                <span className="text-[#8196A0]">
                                                    ({staff.ratingCount})
                                                </span>
                                            </span>
                                        ) : (
                                            <span className="text-[#8196A0]">Chưa có</span>
                                        )}
                                    </td>

                                    <td className="px-4 py-2.5 text-center">
                                        <CommissionRateCell
                                            staff={staff}
                                            onSave={onSaveRate}
                                        />
                                    </td>

                                    <td className="px-4 py-2.5">
                                        <div
                                            className="flex items-center justify-end gap-1"
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => onView(staff)}
                                                title="Xem chi tiết"
                                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white text-[#587C8D] transition hover:bg-[#F4F8FB]"
                                            >
                                                <Eye size={12} />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onEdit(staff)}
                                                title="Sửa thông tin"
                                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white text-[#587C8D] transition hover:bg-[#F4F8FB]"
                                            >
                                                <Pencil size={12} />
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => onToggleLock(staff)}
                                                title={
                                                    staff.status === "Đang hoạt động"
                                                        ? "Tạm khóa"
                                                        : "Mở khóa"
                                                }
                                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white text-[#587C8D] transition hover:bg-[#F4F8FB]"
                                            >
                                                {staff.status === "Đang hoạt động" ? (
                                                    <Lock size={12} />
                                                ) : (
                                                    <Unlock size={12} />
                                                )}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

// =====================================================
// COMMISSION RATE CELL (sửa tỷ lệ ngay trên dòng)
// =====================================================

function CommissionRateCell({ staff, onSave }) {
    const [editing, setEditing] = useState(false);
    const [value, setValue] = useState("");
    const [saving, setSaving] = useState(false);

    const startEdit = (event) => {
        event.stopPropagation();
        setValue(String(staff.commissionRate ?? ""));
        setEditing(true);
    };

    const cancel = (event) => {
        event.stopPropagation();
        setEditing(false);
    };

    const submit = async (event) => {
        event.stopPropagation();

        const rate = Number(value);

        if (
            String(value).trim() === "" ||
            Number.isNaN(rate) ||
            rate < 0 ||
            rate > 100
        ) {
            alert("Tỷ lệ hoa hồng phải từ 0 đến 100");
            return;
        }

        try {
            setSaving(true);
            await onSave(staff, rate);
            setEditing(false);
        } catch (error) {
            alert(
                error.response?.data?.message ||
                    error.message ||
                    "Không thể lưu tỷ lệ hoa hồng"
            );
        } finally {
            setSaving(false);
        }
    };

    if (!editing) {
        return (
            <button
                type="button"
                onClick={startEdit}
                title="Bấm để sửa tỷ lệ"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D9E6F2] bg-[#F5F9FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#2F416D] transition hover:border-[#587C8D] hover:bg-white"
            >
                {staff.commissionRate != null
                    ? `${Number(staff.commissionRate)}%`
                    : "—"}

                <Pencil size={9} className="text-[#8196A0]" />
            </button>
        );
    }

    return (
        <div
            className="inline-flex items-center gap-1"
            onClick={(event) => event.stopPropagation()}
        >
            <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={value}
                autoFocus
                disabled={saving}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Enter") submit(event);
                    if (event.key === "Escape") cancel(event);
                }}
                className="h-8 w-16 rounded-lg border border-[#D9E6F2] bg-white px-2 text-[11px] text-[#2F416D] outline-none focus:border-[#587C8D]"
            />

            <button
                type="button"
                onClick={submit}
                disabled={saving}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2F416D] text-white transition hover:bg-[#587C8D] disabled:opacity-50"
            >
                <Check size={13} />
            </button>

            <button
                type="button"
                onClick={cancel}
                disabled={saving}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white text-[#587C8D] transition hover:bg-[#F4F8FB] disabled:opacity-50"
            >
                <X size={13} />
            </button>
        </div>
    );
}
