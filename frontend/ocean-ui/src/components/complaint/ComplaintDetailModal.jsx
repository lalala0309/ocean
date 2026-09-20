import { useEffect, useState } from "react";
import { AlertCircle, Calendar, FileText, Image as ImageIcon, MessageSquare, ShieldAlert, X } from "lucide-react";
import { API_BASE_URL } from "../../api/apiClient";
import { cancelComplaint, getComplaintDetail } from "../../api/ComplaintApi";

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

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



    // Hàm bổ trợ để đổi màu sắc badge trạng thái sinh động hơn

    const getStatusStyles = (status) => {

        switch (status) {

            case "PENDING": return "bg-amber-50 text-amber-700 border-amber-200";

            case "UNDER_REVIEW": return "bg-sky-50 text-sky-700 border-sky-200";

            case "RESOLVED": return "bg-emerald-50 text-emerald-700 border-emerald-200";

            case "REJECTED": case "CANCELLED": return "bg-slate-100 text-slate-600 border-slate-200";

            default: return "bg-slate-50 text-slate-600 border-slate-200";

        }

    };



    // Hàm bổ trợ đổi màu sắc mức độ ưu tiên

    const getPriorityStyles = (priority) => {

        switch (priority) {

            case "URGENT": return "text-rose-600 font-extrabold";

            case "HIGH": return "text-orange-600 font-bold";

            case "MEDIUM": return "text-sky-600 font-bold";

            default: return "text-slate-600 font-medium";

        }

    };



    if (!complaintId) return null;



    return (

        <div className="fixed inset-0 z-[999] bg-black/40 flex items-center justify-center px-4">

            <div className="bg-white w-full max-w-xl max-h-[85vh] rounded-xl shadow-2xl overflow-hidden flex flex-col border border-slate-100">



                {/* Header mượt mà hơn */}

                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/70">

                    <div>

                        <h3 className="text-sm font-bold text-slate-800 tracking-wide uppercase">

                            Chi tiết khiếu nại

                        </h3>

                        <p className="text-xs text-slate-400 mt-0.5">

                            Mã khiếu nại <span className="font-semibold text-slate-600">#{complaintId}</span>

                            {complaint?.bookingId ? ` • Đơn đặt ` : ""}

                            {complaint?.bookingId && <span className="font-semibold text-slate-600">#{complaint.bookingId}</span>}

                        </p>

                    </div>



                    <button

                        onClick={onClose}

                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition-all"

                    >

                        <X size={18} />

                    </button>

                </div>



                {loading ? (

                    <div className="p-16 flex flex-col items-center justify-center gap-2 text-slate-500">

                        <div className="w-6 h-6 border-2 border-sky-500 border-t-transparent rounded-full animate-spin"></div>

                        <span className="text-xs font-medium mt-2">Đang tải dữ liệu khiếu nại...</span>

                    </div>

                ) : (

                    <>

                        <div className="flex-1 overflow-y-auto p-5 space-y-4 class-scroll-custom">



                            {/* Alert thông báo tình trạng */}

                            <div className="bg-sky-50/60 border border-sky-100 rounded-lg p-3 flex gap-2.5 text-xs text-sky-800">

                                <AlertCircle size={16} className="shrink-0 mt-0.5 text-sky-600" />

                                <p className="leading-relaxed">

                                    Khiếu nại đang ở trạng thái{" "}

                                    <span className={`inline-block px-1.5 py-0.5 text-[11px] font-bold rounded border ${getStatusStyles(complaint?.status)}`}>

                                        {statusLabels[complaint?.status] || complaint?.status || "-"}

                                    </span>

                                    . Hệ thống sẽ kiểm tra nội dung và minh chứng liên quan để xử lý sớm nhất.

                                </p>

                            </div>



                            {/* Khối Grid Thông tin chung */}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                <ReadonlyField label="Loại khiếu nại" icon={<ShieldAlert size={13} />}>

                                    <span className="font-semibold text-slate-700">

                                        {complaintTypeLabels[complaint?.complaintType] || complaint?.complaintType || "-"}

                                    </span>

                                </ReadonlyField>



                                <ReadonlyField label="Mức độ ưu tiên" icon={<AlertCircle size={13} />}>

                                    <span className={getPriorityStyles(complaint?.priority)}>

                                        {priorityLabels[complaint?.priority] || complaint?.priority || "-"}

                                    </span>

                                </ReadonlyField>

                            </div>



                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                                <ReadonlyField label="Trạng thái" icon={<div className={`w-2 h-2 rounded-full ${complaint?.status === 'PENDING' ? 'bg-amber-500' : complaint?.status === 'UNDER_REVIEW' ? 'bg-sky-500' : 'bg-emerald-500'}`} />}>

                                    <span className="font-bold text-slate-700">

                                        {statusLabels[complaint?.status] || complaint?.status || "-"}

                                    </span>

                                </ReadonlyField>



                                <ReadonlyField label="Ngày tạo" icon={<Calendar size={13} />}>

                                    <span className="text-slate-600">

                                        {complaint?.createdAt

                                            ? new Date(complaint.createdAt).toLocaleString("vi-VN")

                                            : "-"}

                                    </span>

                                </ReadonlyField>

                            </div>



                            {/* Tiêu đề & Nội dung */}

                            <ReadonlyField label="Tiêu đề" icon={<FileText size={13} />}>

                                <span className="font-semibold text-slate-800">{complaint?.title || "-"}</span>

                            </ReadonlyField>



                            <div className="space-y-1">

                                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">

                                    Nội dung khiếu nại

                                </label>

                                <div className="w-full min-h-[100px] border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-normal text-slate-700 bg-slate-50/40 leading-relaxed whitespace-pre-wrap shadow-sm">

                                    {complaint?.description || "-"}

                                </div>

                            </div>



                            {/* Minh chứng ảnh */}

                            <div className="space-y-1.5">

                                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">

                                    <ImageIcon size={14} className="text-slate-400" />

                                    Minh chứng ({complaint?.evidences?.length || 0})

                                </label>



                                {complaint?.evidences?.length > 0 ? (

                                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">

                                        {complaint.evidences.map((evidence, index) => {

                                            const imageUrl = resolveImageUrl(evidence.fileUrl);

                                            return (

                                                <a

                                                    key={evidence.evidenceId}

                                                    href={imageUrl}

                                                    target="_blank"

                                                    rel="noreferrer"

                                                    className="relative group aspect-square border border-slate-200 rounded-lg overflow-hidden bg-slate-50 shadow-sm hover:border-sky-400 transition-all"

                                                >

                                                    <img

                                                        src={imageUrl}

                                                        alt={`Ảnh minh chứng ${index + 1}`}

                                                        className="w-full h-full object-cover transition duration-300 group-hover:scale-105"

                                                    />

                                                    <div className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/30 transition-all flex items-center justify-center">

                                                        <span className="text-[10px] bg-slate-900/80 text-white font-medium px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">

                                                            Xem ảnh

                                                        </span>

                                                    </div>

                                                    <div className="absolute left-1.5 bottom-1.5 bg-white/95 backdrop-blur-sm shadow border border-slate-100 rounded px-1.5 py-0.5 text-[9px] font-bold text-slate-700">

                                                        Ảnh {index + 1}

                                                    </div>

                                                </a>

                                            );

                                        })}

                                    </div>

                                ) : (

                                    <div className="border border-dashed border-slate-200 rounded-lg p-4 flex items-center justify-center gap-2 bg-slate-50/50">

                                        <ImageIcon size={16} className="text-slate-400" />

                                        <span className="text-xs text-slate-400 font-medium">

                                            Chưa có ảnh minh chứng được tải lên

                                        </span>

                                    </div>

                                )}

                            </div>



                            {/* Phản hồi giải quyết */}

                            <div className="space-y-2 pt-2">

                                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">

                                    <MessageSquare size={14} className="text-slate-400" />

                                    Phản hồi từ hệ thống/đối tác ({complaint?.responses?.length || 0})

                                </label>



                                {complaint?.responses?.length > 0 ? (

                                    <div className="space-y-2.5">

                                        {complaint.responses.map((response) => (

                                            <div

                                                key={response.responseId}

                                                className="rounded-lg border border-slate-100 bg-slate-50/40 p-3 shadow-sm space-y-2"

                                            >

                                                <div className="flex items-center justify-between gap-2">

                                                    <div className="text-xs font-bold text-slate-700 flex items-center gap-1">

                                                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>

                                                        {responderRoleLabels[response.responderRole] || response.responderRole || "Người phản hồi"}

                                                    </div>

                                                    <div className="text-[10px] text-slate-400 font-medium">

                                                        {response.createdAt ? new Date(response.createdAt).toLocaleString("vi-VN") : "-"}

                                                    </div>

                                                </div>



                                                <div className="rounded-md border border-slate-100 bg-white px-3 py-2 text-xs font-normal text-slate-600 leading-relaxed whitespace-pre-wrap">

                                                    {response.message || "-"}

                                                </div>

                                            </div>

                                        ))}

                                    </div>

                                ) : (

                                    <div className="border border-dashed border-slate-200 rounded-lg p-4 flex items-center justify-center bg-slate-50/50">

                                        <span className="text-xs text-slate-400 font-medium">

                                            Chưa có phản hồi phản hồi nào

                                        </span>

                                    </div>

                                )}

                            </div>



                        </div>



                        {/* Footer nút hành động */}

                        <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2">

                            {complaint?.status === "PENDING" && (

                                <button

                                    onClick={handleCancelComplaint}

                                    disabled={cancelling}

                                    className="px-4 py-2 border border-red-200 text-red-600 text-xs font-semibold rounded-lg hover:bg-red-50 active:bg-red-100/70 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"

                                >

                                    {cancelling ? "Đang hủy..." : "Hủy khiếu nại"}

                                </button>

                            )}



                            <button

                                onClick={onClose}

                                className="px-4 py-2 border border-slate-200 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-all shadow-sm"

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



// Chỉnh lại component hiển thị thông tin Readonly mượt mà hơn, hỗ trợ truyền Icon minh họa

function ReadonlyField({ label, children, icon }) {

    return (

        <div className="space-y-1">

            <label className="block text-xs font-semibold text-slate-500">

                {label}

            </label>



            <div className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-700 bg-slate-50/20 min-h-[38px] flex items-center gap-2 shadow-sm">

                {icon && <div className="text-slate-400 shrink-0">{icon}</div>}

                <div className="flex-1 truncate">{children}</div>

            </div>

        </div>

    );

}
