import { useEffect, useState } from "react";
import { X, AlertCircle, Image as ImageIcon } from "lucide-react";

import { getComplaintDetail, cancelComplaint } from "../../api/ComplaintApi";

const complaintTypeLabels = {
    BAD_SERVICE: "Dịch vụ kém",
    NO_SHOW: "Provider không đến",
    OVERCHARGE: "Thu phí quá mức",
    FRAUD: "Gian lận",
    HARASSMENT: "Quấy rối",
    SCAM: "Lừa đảo",
    OTHER: "Khác",
};

const priorityLabels = {
    LOW: "Thấp",
    MEDIUM: "Trung bình",
    HIGH: "Cao",
    URGENT: "Khẩn cấp",
};

const statusLabels = {
    PENDING: "Chờ xử lý",
    UNDER_REVIEW: "Đang xem xét",
    RESOLVED: "Đã giải quyết",
    REJECTED: "Từ chối",
    CANCELLED: "Đã hủy",
};

const responderRoleLabels = {
  SERVICE_PROVIDER_INDIVIDUAL: "Nhà cung cấp cá nhân",
  SERVICE_PROVIDER_ORGANIZATION: "Cửa hàng",
  STAFF: "Nhân viên",
  ADMIN: "Quản trị viên",
};

export default function ComplaintDetailModal({ complaintId, onClose }) {
    const [loading, setLoading] = useState(true);
    const [complaint, setComplaint] = useState(null);
    const [cancelling, setCancelling] = useState(false);

    useEffect(() => {
        if (!complaintId) return;
        loadComplaint();
    }, [complaintId]);

    const loadComplaint = async () => {
        try {
            setLoading(true);

            const token = localStorage.getItem("token");
            const response = await getComplaintDetail(token, complaintId);

            setComplaint(response.data);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelComplaint = async () => {
        if (!window.confirm("Bạn có chắc chắn muốn hủy khiếu nại này không?")) {
            return;
        }

        try {
            setCancelling(true);

            const token = localStorage.getItem("token");

            await cancelComplaint(token, complaint.complaintId);

            alert("Hủy khiếu nại thành công");

            await loadComplaint();
        } catch (error) {
            console.error("Cancel complaint error:", error);
            alert(error.response?.data?.message || "Hủy khiếu nại thất bại");
        } finally {
            setCancelling(false);
        }
    };

    if (!complaintId) return null;

    return (
        <div className="fixed inset-0 z-[999] bg-black/40 flex items-center justify-center px-4">
            <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-xl border border-sky shadow-xl overflow-hidden flex flex-col">
                <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50/60">
                    <div>
                        <h3 className="text-[13px] font-extrabold text-navy uppercase">
                            Chi tiết khiếu nại
                        </h3>
                        <p className="text-[10px] text-slate-400 font-semibold">
                            Mã khiếu nại #{complaintId}
                            {complaint?.bookingId ? ` • Đơn #${complaint.bookingId}` : ""}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                    >
                        <X size={16} />
                    </button>
                </div>

                {loading ? (
                    <div className="p-8 text-center text-[11px] font-bold text-teal">
                        Đang tải khiếu nại...
                    </div>
                ) : (
                    <>
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            <div className="bg-red-50 border border-red-100 rounded-lg p-2.5 flex gap-2 text-[10px] text-red-700">
                                <AlertCircle size={14} className="shrink-0 mt-0.5" />
                                <p className="font-semibold leading-relaxed">
                                    Khiếu nại của bạn đang ở trạng thái{" "}
                                    <span className="font-extrabold">
                                        {statusLabels[complaint?.status] || complaint?.status || "-"}
                                    </span>
                                    . Bộ phận xử lý sẽ kiểm tra nội dung và minh chứng liên quan.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <ReadonlyField label="Loại khiếu nại">
                                    {complaintTypeLabels[complaint?.complaintType] ||
                                        complaint?.complaintType ||
                                        "-"}
                                </ReadonlyField>

                                <ReadonlyField label="Mức độ ưu tiên">
                                    {priorityLabels[complaint?.priority] ||
                                        complaint?.priority ||
                                        "-"}
                                </ReadonlyField>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <ReadonlyField label="Trạng thái">
                                    {statusLabels[complaint?.status] || complaint?.status || "-"}
                                </ReadonlyField>

                                <ReadonlyField label="Ngày tạo">
                                    {complaint?.createdAt
                                        ? new Date(complaint.createdAt).toLocaleString("vi-VN")
                                        : "-"}
                                </ReadonlyField>
                            </div>

                            <ReadonlyField label="Tiêu đề">
                                {complaint?.title || "-"}
                            </ReadonlyField>

                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                    Nội dung khiếu nại
                                </label>
                                <div className="w-full min-h-[100px] border border-sky rounded-lg px-3 py-2 text-[11px] font-semibold text-navy bg-white leading-relaxed whitespace-pre-wrap">
                                    {complaint?.description || "-"}
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                    Minh chứng ({complaint?.evidences?.length || 0})
                                </label>

                                {complaint?.evidences?.length > 0 ? (
                                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                        {complaint.evidences.map((evidence, index) => {
                                            const imageUrl = `http://localhost:8080${evidence.fileUrl}`;

                                            return (
                                                <a
                                                    key={evidence.evidenceId}
                                                    href={imageUrl}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="relative group border border-sky rounded-lg overflow-hidden bg-slate-50"
                                                >
                                                    <img
                                                        src={imageUrl}
                                                        alt={`Ảnh minh chứng ${index + 1}`}
                                                        className="w-full h-20 object-cover transition duration-300 group-hover:scale-110"
                                                    />

                                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition" />

                                                    <div className="absolute left-1.5 bottom-1.5 bg-white/90 rounded-full px-1.5 py-0.5 text-[9px] font-extrabold text-navy">
                                                        Ảnh {index + 1}
                                                    </div>
                                                </a>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="border border-dashed border-sky rounded-lg p-3 flex items-center justify-center gap-2 bg-slate-50">
                                        <ImageIcon size={15} className="text-slate-400" />
                                        <span className="text-[11px] font-bold text-slate-400">
                                            Chưa có ảnh minh chứng
                                        </span>
                                    </div>
                                )}
                            </div>

                            <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">
                                    Phản hồi từ nhà cung cấp ({complaint?.responses?.length || 0})
                                </label>

                                {complaint?.responses?.length > 0 ? (
                                    <div className="space-y-2">
                                    {complaint.responses.map((response) => (
                                        <div
                                        key={response.responseId}
                                        className="rounded-lg border border-sky bg-white p-3"
                                        >
                                        <div className="flex items-center justify-between gap-2 mb-2">
                                            <div className="text-[11px] font-extrabold text-navy">
                                            {responderRoleLabels[response.responderRole] ||
                                                response.responderRole ||
                                                "Người phản hồi"}
                                            </div>

                                            <div className="text-[9px] font-semibold text-slate-400">
                                            {response.createdAt
                                                ? new Date(response.createdAt).toLocaleString("vi-VN")
                                                : "-"}
                                            </div>
                                        </div>

                                        <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 leading-relaxed whitespace-pre-wrap">
                                            {response.message || "-"}
                                        </div>
                                        </div>
                                    ))}
                                    </div>
                                ) : (
                                    <div className="border border-dashed border-sky rounded-lg p-3 flex items-center justify-center bg-slate-50">
                                    <span className="text-[11px] font-bold text-slate-400">
                                        Chưa có phản hồi từ nhà cung cấp
                                    </span>
                                    </div>
                                )}
                                </div>

                        </div>

                        <div className="p-3 border-t border-slate-100 bg-slate-50/60 flex justify-end gap-2">
                            {complaint?.status === "PENDING" && (
                                <button
                                    onClick={handleCancelComplaint}
                                    disabled={cancelling}
                                    className="px-3 py-1.5 border border-red-200 text-red-600 text-[11px] font-bold rounded hover:bg-red-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                                >
                                    {cancelling ? "Đang hủy..." : "Hủy khiếu nại"}
                                </button>
                            )}

                            <button
                                onClick={onClose}
                                className="px-3 py-1.5 border border-sky text-navy text-[11px] font-bold rounded hover:bg-beige transition-colors"
                            >
                                Đóng
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

function ReadonlyField({ label, children }) {
    return (
        <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                {label}
            </label>

            <div className="w-full border border-sky rounded-lg px-3 py-2 text-[11px] font-semibold text-navy bg-white min-h-[36px] flex items-center">
                {children}
            </div>
        </div>
    );
}