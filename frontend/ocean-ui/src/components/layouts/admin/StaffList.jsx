import { Calendar, Users } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const StaffList = ({
    provider,
    staffs,
    renderStaffStatusBadge,
    onBack,
}) => {
    if (!provider) return null;

    const safeStaffs = Array.isArray(staffs) ? staffs : [];
    const totalStaffs = safeStaffs.length;

    const getStaffAvatarUrl = (staff) => {
        if (staff.avatarUrl) {
            return `${API_BASE_URL}${staff.avatarUrl}`;
        }

        return `https://ui-avatars.com/api/?name=${encodeURIComponent(
            staff.displayName || "NV"
        )}&background=CBD9E6&color=2F416D`;
    };

    return (
        <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
            <div className="flex items-center justify-between px-4 py-3 border-b border-sky/20 bg-beige/20">
                <div>
                    <h3 className="text-sm font-bold text-navy">
                        Nhân sự của {provider.shopName || "nhà cung cấp"}
                    </h3>

                    <p className="text-[11px] text-teal/60 mt-0.5">
                        Danh sách nhân sự thực thi thuộc nhà cung cấp này
                    </p>
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-sky/20 border border-sky/30 text-teal text-[11px] font-bold">
                    <Users size={13} />
                    Tổng nhân sự: {totalStaffs}
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse table-fixed">
                    <thead>
                        <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                            <th className="py-2.5 px-4 w-14 text-center">
                                STT
                            </th>

                            <th className="py-2.5 px-3 w-[35%]">
                                Nhân sự thực thi
                            </th>

                            <th className="py-2.5 px-3">
                                Chuyên môn / Nghiệp vụ
                            </th>

                            <th className="py-2.5 px-3 w-36">
                                Thời gian tham gia
                            </th>

                            <th className="py-2.5 px-4 text-center w-32">
                                Trạng thái
                            </th>
                        </tr>
                    </thead>

                    <tbody className="divide-y divide-sky/10 text-xs text-navy/90">
                        {safeStaffs.map((staff, idx) => (
                            <tr
                                key={staff.id || staff.employeeId || idx}
                                className="hover:bg-sky/5 transition-colors"
                            >
                                <td className="py-2.5 px-4 text-center font-mono text-teal/50 font-bold">
                                    {idx + 1}
                                </td>

                                <td className="py-2.5 px-3">
                                    <div className="flex items-center gap-2">
                                        <img
                                            src={getStaffAvatarUrl(staff)}
                                            alt={
                                                staff.displayName ||
                                                "Nhân viên"
                                            }
                                            className="w-6 h-6 rounded-lg object-cover border border-sky/20 bg-white flex-shrink-0"
                                        />

                                        <div>
                                            <div className="font-bold text-navy text-[12px]">
                                                {staff.displayName ||
                                                    "Chưa cập nhật"}
                                            </div>

                                            <div className="text-[10px] text-teal/50 font-mono mt-0.5">
                                                {staff.phone ||
                                                    "Chưa cập nhật"}
                                            </div>
                                        </div>
                                    </div>
                                </td>

                                <td className="py-2.5 px-3 text-teal/90 font-medium">
                                    {staff.position ||
                                        staff.roleName ||
                                        "Nhân viên thực thi"}
                                </td>

                                <td className="py-2.5 px-3 text-navy/70 font-medium font-mono">
                                    <div className="flex items-center gap-1.5">
                                        <Calendar
                                            size={11}
                                            className="text-teal/40"
                                        />

                                        {staff.joinedAt
                                            ? new Date(
                                                staff.joinedAt
                                            ).toLocaleDateString("vi-VN")
                                            : "Chưa cập nhật"}
                                    </div>
                                </td>

                                <td className="py-2.5 px-4 text-center">
                                    {renderStaffStatusBadge(
                                        staff.isActive
                                            ? "Hoạt động"
                                            : "Tạm khóa"
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="p-3 border-t border-sky/15">
                <button
                    onClick={onBack}
                    className="px-3 py-1.5 rounded-md border border-sky/30 bg-white text-teal/80 text-[11px] font-semibold hover:bg-sky/10 hover:text-navy transition-all cursor-pointer"
                >
                    Quay lại
                </button>
            </div>
        </div>
    );
};

export default StaffList;
