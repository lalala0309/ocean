import { useState } from "react";
import { AlertCircle, ImagePlus, Trash2, X } from "lucide-react";

import {
  createComplaint,
  uploadComplaintEvidences,
} from "../../api/ComplaintApi";

export default function ComplaintModal({ booking, onClose }) {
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
    <div className="fixed inset-0 z-[999] bg-black/40 flex items-center justify-center px-4">
      <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-xl border border-sky shadow-xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-3 border-b border-slate-100 bg-slate-50/60">
          <div>
            <h3 className="text-[13px] font-extrabold text-navy uppercase">
              Tạo khiếu nại
            </h3>
            <p className="text-[10px] text-slate-400 font-semibold">
              Đơn #{booking.bookingId} • {booking.serviceName}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          <div className="bg-red-50 border border-red-100 rounded-lg p-2.5 flex gap-2 text-[10px] text-red-700">
            <AlertCircle size={14} className="shrink-0 mt-0.5" />
            <p className="font-semibold leading-relaxed">
              Vui lòng mô tả rõ vấn đề bạn gặp phải. Khiếu nại sau khi gửi sẽ
              được chuyển đến bộ phận xử lý.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Loại khiếu nại
              </label>
              <select
                value={complaintType}
                onChange={(e) => setComplaintType(e.target.value)}
                className="w-full border border-sky rounded-lg px-3 py-2 text-[11px] font-semibold text-navy outline-none focus:border-navy"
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

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Mức độ ưu tiên
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full border border-sky rounded-lg px-3 py-2 text-[11px] font-semibold text-navy outline-none focus:border-navy"
              >
                <option value="LOW">Thấp</option>
                <option value="MEDIUM">Trung bình</option>
                <option value="HIGH">Cao</option>
                <option value="URGENT">Khẩn cấp</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">
              Tiêu đề
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Provider đến trễ và làm không đúng gói dịch vụ"
              className="w-full border border-sky rounded-lg px-3 py-2 text-[11px] font-semibold text-navy outline-none focus:border-navy"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">
              Nội dung khiếu nại
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
              className="w-full border border-sky rounded-lg px-3 py-2 text-[11px] font-semibold text-navy outline-none focus:border-navy resize-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Minh chứng
            </label>

            <label className="border border-dashed border-sky rounded-lg p-3 flex items-center justify-center gap-2 cursor-pointer hover:bg-beige transition-colors">
                <ImagePlus size={15} className="text-navy" />
                <span className="text-[11px] font-bold text-navy">
                Chọn ảnh minh chứng
                </span>
                <input
                type="file"
                multiple
                accept="image/*"
                hidden
                onChange={handleSelectFiles}
                />
            </label>

            {files.length > 0 && (
                <div className="mt-2">
                <p className="mb-1.5 text-[10px] font-semibold text-slate-500">
                    Đã chọn {files.length} ảnh
                </p>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {files.map((file, index) => (
                    <div
                        key={`${file.name}-${index}`}
                        className="relative group border border-sky rounded-lg overflow-hidden bg-slate-50"
                    >
                        <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-20 object-cover"
                        />

                        <button
                        type="button"
                        onClick={() => handleRemoveFile(index)}
                        className="absolute top-1 right-1 bg-black/50 hover:bg-rose-600 text-white rounded-full p-1 transition-colors"
                        >
                        <Trash2 size={11} />
                        </button>

                        <div className="px-1.5 py-1 bg-white">
                        <p className="text-[9px] font-semibold text-slate-500 truncate">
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

        <div className="p-3 border-t border-slate-100 bg-slate-50/60 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 border border-sky text-navy text-[11px] font-bold rounded hover:bg-beige transition-colors"
          >
            Hủy
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-3 py-1.5 bg-navy hover:bg-teal disabled:opacity-60 disabled:cursor-not-allowed text-white text-[11px] font-bold rounded transition-colors"
            >
            {submitting ? "Đang gửi..." : "Gửi khiếu nại"}
          </button>
        </div>
      </div>
    </div>
  );
}