import {
    Mail,
    Phone,
    Users,
} from "lucide-react";

const ProviderStaffSection = ({
    staffs = [],
    loading = false,
}) => {
    if (loading) {
        return (
            <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="h-12 animate-pulse rounded-md bg-slate-100" />
            </div>
        );
    }

    if (
        !Array.isArray(
            staffs
        ) ||
        staffs.length === 0
    ) {
        return (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-12 text-center">
                <Users
                    size={28}
                    className="mx-auto text-slate-300"
                />

                <p className="mt-2 text-sm text-slate-500">
                    Chưa có nhân sự.
                </p>
            </div>
        );
    }

    return (
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-[#172033]">
                    Nhân sự
                </h2>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full min-w-[700px]">
                    <thead className="bg-slate-50">
                        <tr className="border-b border-slate-200">
                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#587C8D]">
                                Nhân viên
                            </th>

                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#587C8D]">
                                Email
                            </th>

                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#587C8D]">
                                Số điện thoại
                            </th>

                            <th className="px-4 py-3 text-left text-xs font-semibold text-[#587C8D]">
                                Trạng thái
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {staffs.map(
                            (
                                staff,
                                index
                            ) => (
                                <tr
                                    key={
                                        staff.employeeId ??
                                        staff.userId ??
                                        index
                                    }
                                    className="border-b border-slate-100 last:border-0"
                                >
                                    <td className="px-4 py-3 text-sm font-medium text-slate-700">
                                        {staff.fullName ||
                                            staff.name ||
                                            "Chưa cập nhật"}
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2 text-sm text-slate-500">
                                            <Mail
                                                size={
                                                    13
                                                }
                                            />

                                            {staff.email ||
                                                "Chưa cập nhật"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2 text-sm text-slate-500">
                                            <Phone
                                                size={
                                                    13
                                                }
                                            />

                                            {staff.phone ||
                                                "Chưa cập nhật"}
                                        </div>
                                    </td>

                                    <td className="px-4 py-3 text-sm text-slate-500">
                                        {staff.workStatus ||
                                            "Chưa cập nhật"}
                                    </td>
                                </tr>
                            )
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

export default ProviderStaffSection;
