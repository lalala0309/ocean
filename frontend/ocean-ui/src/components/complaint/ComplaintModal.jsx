import { AlertCircle, FileText, ImagePlus, MessageSquare, ShieldAlert, Trash2, X } from "lucide-react";
import { useState } from "react";

import {
    createComplaint,
    uploadComplaintEvidences,
} from "../../api/ComplaintApi";

export default function ComplaintModal({ booking, onSuccess, onClose, }) {
    const [complaintType, setComplaintType] = useState("BAD_SERVICE");
    const [priority, setPriority] = useState("MEDIUM");
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [files, setFiles] = useState([]);

    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!title.trim()) {
            alert("Vui lòng nhập tiêu đề khiếu nại");
            return;
        }

        if (!description.trim()) {
            alert("Vui lòng nhập nội dung khiếu nại");
            return;
        }

        const token = localStorage.getItem("token");

        try {
            setSubmitting(true);

            const requestData = {
                bookingId: booking.bookingId,
                complaintType,
                title: title.trim(),
                description: description.trim(),
                priority,
            };

            const res = await createComplaint(token, requestData);
            const createdComplaint = res.data;

            if (files.length > 0) {
                await uploadComplaintEvidences(
                    token,
                    createdComplaint.complaintId,
                    files
                );
            }

            alert("Gửi khiếu nại thành công");
            await onSuccess?.();
            onClose();
            
        } catch (error) {
            console.error("Create complaint error:", error);
            alert(error.response?.data?.message || "Gửi khiếu nại thất bại");
        } finally {
            setSubmitting(false);
        }
    };

    const handleSelectFiles = (e) => {
        const selectedFiles = Array.from(e.target.files || []);
        setFiles((prev) => [...prev, ...selectedFiles]);
        e.target.value = "";
    };

    const handleRemoveFile = (index) => {
        setFiles((prev) => prev.filter((_, i) => i !== index));
    };

    if (!booking) return null;

    return (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <div className="bg-white w-full max-w-xl max-h-[85vh] rounded-xl shadow-2xl overflow-hidden flex flex-col border border-slate-100">

                {/* Header đồng bộ mượt mà */}
                <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/70">
                    <div>
                        <h3 className="text-sm font-bold text-slate-800 tracking-wide uppercase">
                            Tạo khiếu nại
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                            Đơn đặt <span className="font-semibold text-slate-600">#{booking.bookingId}</span>
                            {booking.serviceName ? ` • ${booking.serviceName}` : ""}
                        </p>
                    </div>

                    <button
                        onClick={onClose}
                        className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 rounded-full transition-all"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Thân Modal cuộn mượt mà */}
                <div className="flex-1 overflow-y-auto p-5 space-y-4 class-scroll-custom">

                    {/* Hộp cảnh báo, nhắc nhở */}
                    <div className="bg-amber-50/70 border border-amber-100 rounded-lg p-3 flex gap-2.5 text-xs text-amber-800">
                        <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                        <p className="leading-relaxed font-medium">
                            Vui lòng mô tả rõ vấn đề bạn gặp phải. Khiếu nại sau khi gửi kèm minh chứng (nếu có) sẽ được bộ phận quản trị viên tiếp nhận và xử lý sớm nhất.
                        </p>
                    </div>

                    {/* Ô chọn Loại khiếu nại và Mức độ ưu tiên */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <label className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                                <ShieldAlert size={13} className="text-slate-400" />
                                Loại khiếu nại
                            </label>
                            <select
                                value={complaintType}
                                onChange={(e) => setComplaintType(e.target.value)}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50/40 outline-none focus:border-sky-400 focus:bg-white shadow-sm transition-all h-[38px]"
                            >
                                <option value="BAD_SERVICE">Dịch vụ kém</option>
                                <option value="NO_SHOW">Provider không đến</option>
                                <option value="OVERCHARGE">Thu phí quá mức</option>
                                <option value="FRAUD">Gian lận</option>
                                <option value="HARASSMENT">Quấy rối</option>
                                <option value="SCAM">Lừa đảo</option>
                                <option value="OTHER">Khác</option>
                            </select>
                        </div>

                        <div className="space-y-1">
                            <label className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                                <AlertCircle size={13} className="text-slate-400" />
                                Mức độ ưu tiên
                            </label>
                            <select
                                value={priority}
                                onChange={(e) => setPriority(e.target.value)}
                                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50/40 outline-none focus:border-sky-400 focus:bg-white shadow-sm transition-all h-[38px]"
                            >
                                <option value="LOW">Thấp</option>
                                <option value="MEDIUM">Trung bình</option>
                                <option value="HIGH">Cao</option>
                                <option value="URGENT">Khẩn cấp</option>
                            </select>
                        </div>
                    </div>

                    {/* Tiêu đề khiếu nại */}
                    <div className="space-y-1">
                        <label className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                            <FileText size={13} className="text-slate-400" />
                            Tiêu đề khiếu nại
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ví dụ: Provider thực hiện thiếu bước hoặc đến trễ"
                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 placeholder-slate-400 outline-none focus:border-sky-400 shadow-sm transition-all h-[38px]"
                        />
                    </div>

                    {/* Chi tiết nội dung */}
                    <div className="space-y-1">
                        <label className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                            <MessageSquare size={13} className="text-slate-400" />
                            Nội dung khiếu nại
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={4}
                            placeholder="Mô tả chi tiết và cụ thể thời gian, diễn biến sự việc bạn gặp phải..."
                            className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-xs font-medium text-slate-700 placeholder-slate-400 outline-none focus:border-sky-400 shadow-sm transition-all resize-none leading-relaxed"
                        />
                    </div>

                    {/* Vùng chọn và upload file hình ảnh */}
                    <div className="space-y-2">
                        <label className="block text-xs font-semibold text-slate-500">
                            Minh chứng đính kèm
                        </label>

                        <label className="border border-dashed border-slate-300 hover:border-sky-400 rounded-lg p-4 flex items-center justify-center gap-2 cursor-pointer bg-slate-50/50 hover:bg-sky-50/30 transition-all group">
                            <ImagePlus size={16} className="text-slate-400 group-hover:text-sky-500 transition-colors" />
                            <span className="text-xs font-semibold text-slate-600 group-hover:text-sky-600 transition-colors">
                                Nhấp để tải ảnh minh chứng lên
                            </span>
                            <input
                                type="file"
                                multiple
                                accept="image/*"
                                hidden
                                onChange={handleSelectFiles}
                            />
                        </label>

                        {/* Danh sách ảnh đã chọn xem trước */}
                        {files.length > 0 && (
                            <div className="pt-1">
                                <p className="mb-2 text-[11px] font-semibold text-slate-400">
                                    Đã chọn {files.length} ảnh minh chứng:
                                </p>

                                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                                    {files.map((file, index) => (
                                        <div
                                            key={`${file.name}-${index}`}
                                            className="relative group aspect-square border border-slate-200 rounded-lg overflow-hidden bg-slate-50 shadow-sm"
                                        >
                                            <img
                                                src={URL.createObjectURL(file)}
                                                alt={file.name}
                                                className="w-full h-full object-cover"
                                            />

                                            {/* Nút xóa ảnh đã nạp */}
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveFile(index)}
                                                className="absolute top-1.5 right-1.5 bg-slate-900/70 hover:bg-red-600 text-white rounded-full p-1 shadow transition-colors"
                                            >
                                                <Trash2 size={12} />
                                            </button>

                                            {/* Tên file đổ bóng mờ chân ảnh */}
                                            <div className="absolute inset-x-0 bottom-0 bg-slate-950/60 px-1.5 py-0.5 backdrop-blur-[1px]">
                                                <p className="text-[9px] font-medium text-white truncate text-center">
                                                    {file.name}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Khối nút bấm hành động ở chân modal */}
                <div className="p-3.5 border-t border-slate-100 bg-slate-50/70 flex justify-end gap-2">
                    <button
                        onClick={onClose}
                        type="button"
                        className="px-4 py-2 border border-slate-200 bg-white text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-all shadow-sm"
                    >
                        Hủy
                    </button>

                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        type="button"
                        className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        {submitting ? "Đang gửi..." : "Gửi khiếu nại"}
                    </button>
                </div>

            </div>
        </div>
    );
}
