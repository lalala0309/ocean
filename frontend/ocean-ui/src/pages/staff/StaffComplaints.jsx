import { useEffect, useMemo, useState } from "react";
import {
    AlertCircle,
    CalendarDays,
    Clock,
    FileText,
    ImageIcon,
    ImageOff,
    MessageSquare,
    RefreshCcw,
    X,
    ZoomIn,
} from "lucide-react";

import {
    getStaffComplaints,
    createComplaintResponse,
    uploadResponseEvidences,
} from "../../api/ComplaintApi";

const API_BASE = "http://localhost:8080";

const STATUS_MAP = {
    OPEN: {
        label: "Mới gửi",
        style: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    PENDING: {
        label: "Đang chờ",
        style: "bg-orange-50 text-orange-700 border border-orange-200",
    },
    UNDER_REVIEW: {
        label: "Đang xem xét",
        style: "bg-blue-50 text-blue-700 border border-blue-200",
    },
    RESOLVED: {
        label: "Đã xử lý",
        style: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    },
    REJECTED: {
        label: "Từ chối",
        style: "bg-rose-50 text-rose-700 border border-rose-200",
    },
    CANCELLED: {
        label: "Đã huỷ",
        style: "bg-slate-100 text-slate-600 border border-slate-200",
    },
};

const PRIORITY_MAP = {
    LOW: {
        label: "Thấp",
        style: "bg-slate-100 text-slate-600 border border-slate-200",
    },
    MEDIUM: {
        label: "Trung bình",
        style: "bg-amber-50 text-amber-700 border border-amber-200",
    },
    HIGH: {
        label: "Cao",
        style: "bg-orange-50 text-orange-700 border border-orange-200",
    },
    URGENT: {
        label: "Khẩn cấp",
        style: "bg-red-50 text-red-700 border border-red-200",
    },
};

const TYPE_MAP = {
    FRAUD: "Gian lận",
    BAD_SERVICE: "Dịch vụ kém",
    NO_SHOW: "Không đến",
    OVERCHARGE: "Tính phí quá mức",
    HARASSMENT: "Quấy rối",
    SCAM: "Lừa đảo",
    OTHER: "Khác",
};

const TAB_LABELS = [
    { key: "ALL", label: "Tất cả" },
    { key: "OPEN", label: "Mới gửi" },
    { key: "UNDER_REVIEW", label: "Đang xem xét" },
    { key: "RESOLVED", label: "Đã xử lý" },
    { key: "CANCELLED_GROUP", label: "Huỷ / Từ chối" },
];

const formatDateTime = (value) => {
    if (!value) return "Chưa có";
    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${API_BASE}${path.startsWith("/") ? "" : "/"}${path}`;
};

const getEvidenceUrl = (evidence) => {
    return resolveImageUrl(
        evidence?.fileUrl ||
        evidence?.evidenceUrl ||
        evidence?.url ||
        evidence?.imageUrl
    );
};

export default function StaffComplaints() {
    const [complaints, setComplaints] = useState([]);
    const [selectedComplaintId, setSelectedComplaintId] = useState(null);
    const [activeTab, setActiveTab] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [responseText, setResponseText] = useState("");
    const [submittingResponse, setSubmittingResponse] = useState(false);
    const [showResponseForm, setShowResponseForm] = useState(false);
    const [responseFiles, setResponseFiles] = useState([]);
    const [previewImage, setPreviewImage] = useState(null);

    useEffect(() => {
        loadComplaints();
    }, []);

    const loadComplaints = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");
            const res = await getStaffComplaints(token);
            const data = res.data || [];
            setComplaints(data);
            setSelectedComplaintId(data[0]?.complaintId || null);
        } catch (error) {
            console.error("LOAD STAFF COMPLAINTS ERROR", error);
            setComplaints([]);
            setSelectedComplaintId(null);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitResponse = async () => {
        if (!selectedComplaint) return;

        if (!responseText.trim()) {
            alert("Vui lòng nhập nội dung phản hồi.");
            return;
        }

        try {
            setSubmittingResponse(true);
            const token = localStorage.getItem("token");

            const responseRes = await createComplaintResponse(
                token,
                selectedComplaint.complaintId,
                { message: responseText.trim() }
            );

            const responseId =
                responseRes.data?.responseId ||
                responseRes.data?.id ||
                responseRes.data?.complaintResponseId;

            if (responseFiles.length > 0) {
                if (!responseId) {
                    alert("Đã tạo phản hồi nhưng không lấy được responseId để upload ảnh.");
                } else {
                    await uploadResponseEvidences(
                        token,
                        selectedComplaint.complaintId,
                        responseId,
                        responseFiles
                    );
                }
            }

            alert("Đã gửi phản hồi thành công.");
            setResponseText("");
            setResponseFiles([]);
            setShowResponseForm(false);
            await loadComplaints();
        } catch (error) {
            console.error("CREATE COMPLAINT RESPONSE ERROR", error);
            alert(error.response?.data?.message || "Không thể gửi phản hồi.");
        } finally {
            setSubmittingResponse(false);
        }
    };

    const filteredComplaints = complaints.filter((complaint) => {
        if (activeTab === "ALL") return true;
        if (activeTab === "CANCELLED_GROUP") {
            return ["CANCELLED", "REJECTED"].includes(complaint.status);
        }
        return complaint.status === activeTab;
    });

    const selectedComplaint = useMemo(() => {
        return filteredComplaints.find(
            (item) => item.complaintId === selectedComplaintId
        );
    }, [filteredComplaints, selectedComplaintId]);

    const getCount = (key) => {
        if (key === "ALL") return complaints.length;
        if (key === "CANCELLED_GROUP") {
            return complaints.filter((c) =>
                ["CANCELLED", "REJECTED"].includes(c.status)
            ).length;
        }
        return complaints.filter((c) => c.status === key).length;
    };

    useEffect(() => {
        if (!filteredComplaints.length) {
            setSelectedComplaintId(null);
            return;
        }

        const stillExists = filteredComplaints.some(
            (c) => c.complaintId === selectedComplaintId
        );

        if (!stillExists) {
            setSelectedComplaintId(filteredComplaints[0].complaintId);
        }
    }, [activeTab, complaints]);

    return (
        <div className="mx-auto p-5 bg-stone-50 h-[640px] flex flex-col overflow-hidden border border-zinc-200 shadow-xs relative font-sans antialiased">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 shrink-0 border-b border-zinc-200 mb-3">
                <div>
                    <h1 className="text-sm font-bold text-zinc-800 uppercase tracking-wide flex items-center gap-1.5">
                        <span className="w-1.5 h-3.5 bg-amber-500 rounded-xs"></span>
                        Khiếu nại được phân công (Staff)
                    </h1>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                        Theo dõi, thẩm định dữ liệu đối soát và phản hồi các khiếu nại được phân công cho bạn.
                    </p>
                </div>

                <button
                    onClick={loadComplaints}
                    className="flex items-center gap-1.5 px-3 h-8 rounded-lg border border-amber-200 bg-white text-amber-700 text-[11px] font-semibold hover:bg-amber-50 active:bg-amber-100 transition shadow-xs"
                >
                    <RefreshCcw size={12} className={loading ? "animate-spin" : ""} /> Làm mới
                </button>
            </div>

            {/* Tabs */}
            <section className="bg-zinc-100 p-0.5 rounded-lg flex shadow-inner shrink-0 mb-3 gap-0.5">
                {TAB_LABELS.map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={`flex-1 text-center py-1.5 text-[11px] font-medium rounded-md transition-all ${
                            activeTab === key
                                ? "text-amber-950 bg-white shadow-xs font-semibold ring-1 ring-amber-500/10"
                                : "text-zinc-500 hover:text-zinc-800 hover:bg-white/50"
                        }`}
                    >
                        {label}{" "}
                        <span className={`text-[10px] ${activeTab === key ? "text-amber-600" : "text-zinc-400"}`}>
                            ({getCount(key)})
                        </span>
                    </button>
                ))}
            </section>

            {/* Main Content Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 overflow-hidden">
                {/* Left Side: List */}
                <section className="lg:col-span-4 space-y-2 overflow-y-auto h-full pr-1 scrollbar-thin">
                    {loading ? (
                        <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center text-zinc-400 text-xs shadow-xs">
                            Đang tải danh sách khiếu nại...
                        </div>
                    ) : filteredComplaints.length === 0 ? (
                        <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center text-zinc-400 text-xs shadow-xs">
                            Không tìm thấy khiếu nại nào.
                        </div>
                    ) : (
                        filteredComplaints.map((complaint) => {
                            const isSelected = selectedComplaintId === complaint.complaintId;

                            return (
                                <div
                                    key={complaint.complaintId}
                                    onClick={() => setSelectedComplaintId(complaint.complaintId)}
                                    className={`border rounded-lg shadow-xs overflow-hidden flex flex-col cursor-pointer transition-all duration-150 ${
                                        isSelected
                                            ? "bg-amber-50/40 border-amber-400 ring-1 ring-amber-400"
                                            : "bg-white border-zinc-200 hover:border-zinc-300"
                                    }`}
                                >
                                    <div className="px-3 py-2 border-b flex items-center justify-between text-[10px] bg-stone-50 border-zinc-100">
                                        <span className="font-semibold text-zinc-700">
                                            Mã xử lý #{complaint.complaintId}
                                        </span>
                                        <StatusBadge status={complaint.status} />
                                    </div>

                                    <div className="p-3 space-y-1.5 flex-1">
                                        <h4 className="font-semibold text-zinc-900 text-xs truncate leading-tight">
                                            {complaint.title || "Khiếu nại không có tiêu đề"}
                                        </h4>

                                        <p className="text-[11px] text-zinc-600 line-clamp-2 leading-relaxed">
                                            {complaint.description || "Không có nội dung mô tả chi tiết."}
                                        </p>

                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                            <MiniBadge>
                                                {TYPE_MAP[complaint.complaintType] ||
                                                    complaint.complaintType ||
                                                    "Khác"}
                                            </MiniBadge>
                                            <PriorityBadge priority={complaint.priority} />
                                        </div>
                                    </div>

                                    <div className="px-3 py-1.5 border-t flex items-center justify-between text-[10px] text-zinc-400 bg-stone-50/50 border-zinc-100">
                                        <span className="font-medium text-zinc-500">
                                            Đơn đặt #{complaint.bookingId}
                                        </span>
                                        <span>
                                            {formatDateTime(complaint.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </section>

                {/* Right Side: Detail View */}
                <section className="lg:col-span-8 bg-white border border-zinc-200 rounded-lg shadow-xs h-full overflow-hidden flex flex-col">
                    {selectedComplaint ? (
                        <ComplaintDetailPane
                            complaint={selectedComplaint}
                            responseText={responseText}
                            setResponseText={setResponseText}
                            responseFiles={responseFiles}
                            setResponseFiles={setResponseFiles}
                            showResponseForm={showResponseForm}
                            setShowResponseForm={setShowResponseForm}
                            submittingResponse={submittingResponse}
                            onSubmitResponse={handleSubmitResponse}
                            onPreviewImage={setPreviewImage}
                        />
                    ) : (
                        <div className="m-auto flex flex-col items-center justify-center text-center p-8 max-w-xs">
                            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500 shadow-xs mb-3">
                                <AlertCircle size={20} className="text-amber-500" />
                            </div>
                            <h3 className="text-xs font-semibold text-zinc-800 mb-1">
                                Chưa chọn khiếu nại
                            </h3>
                            <p className="text-[11px] text-zinc-500 leading-normal">
                                Nhấp chọn một bản ghi khiếu nại bên trái để xem chi tiết thông tin sự vụ.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {/* Lightbox Preview */}
            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/80 backdrop-blur-xs p-4"
                    onClick={() => setPreviewImage(null)}
                >
                    <div
                        className="relative max-w-3xl w-full"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setPreviewImage(null)}
                            className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-md text-zinc-800 hover:bg-stone-100 transition border border-zinc-300"
                        >
                            <X size={14} />
                        </button>
                        <img
                            src={previewImage}
                            alt="Ảnh minh chứng lớn"
                            className="max-h-[80vh] w-auto max-w-full rounded-lg object-contain shadow-2xl mx-auto border-4 border-white"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

function ComplaintDetailPane({
    complaint,
    responseText,
    setResponseText,
    responseFiles,
    setResponseFiles,
    showResponseForm,
    setShowResponseForm,
    submittingResponse,
    onSubmitResponse,
    onPreviewImage,
}) {
    const evidences = complaint.evidences || [];
    const responses = complaint.responses || [];

    const providerResponses = responses.filter(
        (response) =>
            response.responderRole === "SERVICE_PROVIDER_INDIVIDUAL" ||
            response.responderRole === "SERVICE_PROVIDER_ORGANIZATION"
    );

    const staffResponses = responses.filter(
        (response) => response.responderRole === "STAFF"
    );

    const currentUserRole = localStorage.getItem("role");
    const hasMyResponse = responses.some(
        (response) => response.responderRole === currentUserRole
    );

    const canRespond =
        complaint.status !== "CANCELLED" &&
        complaint.status !== "RESOLVED" &&
        !hasMyResponse;

    return (
        <div className="flex flex-col h-full text-xs overflow-hidden bg-white">
            {/* Detail Pane Header */}
            <div className="px-4 py-2.5 border-b border-zinc-200 bg-zinc-50 shrink-0 flex justify-between items-center">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-zinc-800 truncate">
                        Chi tiết khiếu nại #{complaint.complaintId}
                    </h2>
                    <p className="text-[10px] text-zinc-500 mt-0.5">
                        Thời gian gửi: {formatDateTime(complaint.createdAt)}
                    </p>
                </div>
                <StatusBadge status={complaint.status} />
            </div>

            {/* Detail Scrollable Body */}
            <div className="p-4 flex-1 flex flex-col gap-4 overflow-y-auto bg-white scrollbar-thin">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
                    <InfoCard title="Thông tin khiếu nại">
                        <div className="space-y-2">
                            <InfoLine
                                icon={FileText}
                                label="Tiêu đề"
                                value={complaint.title || "Không có tiêu đề"}
                            />
                            <InfoLine
                                icon={AlertCircle}
                                label="Loại"
                                value={TYPE_MAP[complaint.complaintType] || complaint.complaintType || "Khác"}
                            />
                            <InfoLine
                                icon={Clock}
                                label="Ưu tiên"
                                value={PRIORITY_MAP[complaint.priority]?.label || complaint.priority || "Trung bình"}
                            />
                            <InfoLine
                                icon={CalendarDays}
                                label="Mã đơn đặt"
                                value={`#${complaint.bookingId}`}
                            />
                        </div>
                    </InfoCard>

                    <InfoCard title="Nội dung khiếu nại">
                        <div className="flex gap-2 h-full">
                            <MessageSquare size={14} className="text-amber-500 shrink-0 mt-0.5" />
                            <p className="text-[11px] text-zinc-800 leading-relaxed whitespace-pre-line overflow-y-auto max-h-[105px] pr-1 w-full">
                                {complaint.description?.trim() || (
                                    <span className="text-zinc-400 italic">Không có nội dung khiếu nại.</span>
                                )}
                            </p>
                        </div>
                    </InfoCard>
                </div>

                <InfoCard title="Ảnh minh chứng từ khách hàng">
                    {evidences.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {evidences.map((evidence, index) => {
                                const src = getEvidenceUrl(evidence);
                                return (
                                    <button
                                        key={evidence.evidenceId || index}
                                        type="button"
                                        onClick={() => onPreviewImage(src)}
                                        className="relative w-16 h-16 rounded-md overflow-hidden border border-zinc-200 bg-stone-50 group hover:border-amber-400 transition shadow-xs shrink-0"
                                    >
                                        <img
                                            src={src}
                                            alt={`Ảnh minh chứng ${index + 1}`}
                                            className="w-full h-full object-cover transition duration-200 group-hover:scale-105"
                                        />
                                        <div className="absolute inset-0 bg-stone-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                            <ZoomIn size={14} className="text-white" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 py-1">
                            <ImageOff size={14} className="text-zinc-300" />
                            Khách hàng chưa gửi ảnh minh chứng.
                        </div>
                    )}
                </InfoCard>

                <InfoCard title="Phản hồi từ nhà cung cấp">
                    {providerResponses.length > 0 ? (
                        <ResponseList
                            responses={providerResponses}
                            onPreviewImage={onPreviewImage}
                            color="yellow"
                        />
                    ) : (
                        <EmptyResponse text="Nhà cung cấp chưa gửi phản hồi." />
                    )}
                </InfoCard>

                <InfoCard title="Phản hồi từ nhân viên">
                    {staffResponses.length > 0 ? (
                        <ResponseList
                            responses={staffResponses}
                            onPreviewImage={onPreviewImage}
                            color="blue"
                        />
                    ) : (
                        <EmptyResponse text="Bạn chưa để lại ý kiến phản hồi nào cho sự vụ này." />
                    )}

                    {canRespond && !showResponseForm && (
                        <button
                            onClick={() => setShowResponseForm(true)}
                            className="mt-3 h-8 rounded-lg bg-amber-500 px-4 text-[11px] font-semibold text-white hover:bg-amber-600 active:bg-amber-700 transition shadow-xs"
                        >
                            Viết ý kiến phản hồi
                        </button>
                    )}

                    {canRespond && showResponseForm && (
                        <ResponseForm
                            responseText={responseText}
                            setResponseText={setResponseText}
                            responseFiles={responseFiles}
                            setResponseFiles={setResponseFiles}
                            submittingResponse={submittingResponse}
                            onSubmitResponse={onSubmitResponse}
                            onCancel={() => setShowResponseForm(false)}
                        />
                    )}
                </InfoCard>

                {complaint.adminNote && (
                    <InfoCard title="Ghi chú kết luận cuối cùng">
                        <div className="p-2.5 bg-amber-50/50 border border-amber-200 rounded-md">
                            <p className="text-[11px] text-stone-800 leading-relaxed whitespace-pre-line">
                                {complaint.adminNote}
                            </p>
                        </div>
                    </InfoCard>
                )}
            </div>

            {/* Footer Notice */}
            <div className="p-2 border-t border-zinc-200 bg-zinc-50 shrink-0">
                <div className="h-7 rounded-md bg-zinc-100 text-zinc-600 font-semibold flex items-center justify-center text-[10px] border border-zinc-200">
                    Nhân viên hệ thống thực hiện theo dõi và đưa ra phản hồi chính trực, minh bạch.
                </div>
            </div>
        </div>
    );
}

function ResponseList({ responses, onPreviewImage, color = "yellow" }) {
    const boxClass = color === "blue" ? "border-blue-100 bg-blue-50/30" : "border-amber-200/60 bg-amber-50/20";
    const imageBorderClass = color === "blue" ? "border-blue-100" : "border-amber-200";

    return (
        <div className="space-y-2 mt-1">
            {responses.map((response, index) => (
                <div
                    key={response.responseId || index}
                    className={`rounded-lg border p-3 ${boxClass} shadow-xs`}
                >
                    <p className="text-[11px] whitespace-pre-line text-zinc-800 leading-relaxed">
                        {response.message || response.content || response.responseContent}
                    </p>

                    {response.evidences?.length > 0 && (
                        <div className={`mt-2.5 border-t pt-2 ${imageBorderClass}`}>
                            <p className="mb-1.5 text-[10px] font-semibold text-stone-500">Ảnh minh chứng đi kèm:</p>
                            <div className="flex flex-wrap gap-1.5">
                                {response.evidences.map((evidence, imgIndex) => {
                                    const src = resolveImageUrl(evidence.fileUrl);
                                    return (
                                        <button
                                            key={evidence.evidenceId || imgIndex}
                                            type="button"
                                            onClick={() => onPreviewImage(src)}
                                            className={`relative h-14 w-14 overflow-hidden rounded border bg-white group ${imageBorderClass} shadow-xs`}
                                        >
                                            <img
                                                src={src}
                                                alt={`Ảnh phản hồi ${imgIndex + 1}`}
                                                className="h-full w-full object-cover group-hover:scale-105 transition duration-150"
                                            />
                                            <div className="absolute inset-0 bg-stone-900/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                <ZoomIn size={12} className="text-white" />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

function ResponseForm({
    responseText,
    setResponseText,
    responseFiles,
    setResponseFiles,
    submittingResponse,
    onSubmitResponse,
    onCancel,
}) {
    const handleSelectResponseFiles = (e) => {
        const selectedFiles = Array.from(e.target.files || []);
        setResponseFiles((prev) => [...prev, ...selectedFiles]);
    };

    return (
        <div className="space-y-3 mt-3 p-3 border border-amber-200 rounded-lg bg-amber-50/10">
            <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                rows={4}
                placeholder="Nhập nội dung phản hồi hệ thống thẩm định..."
                className="w-full rounded-md border border-zinc-200 p-2.5 text-[11px] outline-none bg-white text-zinc-800 placeholder-zinc-400 shadow-xs focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition"
            />

            <div className="flex flex-col gap-2">
                <label className="flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 text-[11px] font-semibold text-zinc-700 hover:bg-amber-50 hover:border-amber-300 transition shadow-xs">
                    <ImageIcon size={13} className="text-amber-500" />
                    Thêm ảnh tư liệu/chứng cứ
                    <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleSelectResponseFiles}
                        className="hidden"
                    />
                </label>

                {responseFiles.length > 0 && (
                    <div className="flex flex-wrap gap-2 p-1.5 bg-white border border-zinc-200 rounded-md">
                        {responseFiles.map((file, index) => {
                            const previewUrl = URL.createObjectURL(file);
                            return (
                                <div
                                    key={`${file.name}-${index}`}
                                    className="relative h-14 w-14 overflow-hidden rounded border border-zinc-200 bg-stone-50 group shadow-xs shrink-0"
                                >
                                    <img
                                        src={previewUrl}
                                        alt={`Ảnh phản hồi ${index + 1}`}
                                        className="h-full w-full object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setResponseFiles((prev) => prev.filter((_, i) => i !== index))
                                        }
                                        className="absolute top-0.5 right-0.5 bg-stone-900/70 text-white rounded-full p-0.5 hover:bg-stone-900 transition"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-zinc-200">
                <button
                    onClick={onSubmitResponse}
                    disabled={submittingResponse}
                    className="h-8 rounded-md bg-amber-500 px-4 text-[11px] font-semibold text-white hover:bg-amber-600 active:bg-amber-700 disabled:bg-amber-300 transition shadow-xs"
                >
                    {submittingResponse ? "Đang gửi..." : "Gửi phản hồi"}
                </button>
                <button
                    onClick={onCancel}
                    className="h-8 rounded-md bg-white border border-zinc-200 px-4 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50 active:bg-zinc-100 transition shadow-xs"
                >
                    Hủy bỏ
                </button>
            </div>
        </div>
    );
}

function EmptyResponse({ text }) {
    return (
        <div className="p-3 bg-stone-50 border border-dashed border-zinc-200 rounded-lg text-center text-zinc-400 text-[11px] leading-normal---">
            {text}
        </div>
    );
}

function InfoCard({ title, children }) {
    return (
        <div className="border border-zinc-200 bg-white rounded-lg p-3 shadow-xs flex flex-col justify-between">
            <h3 className="text-[11px] font-bold text-zinc-700 uppercase tracking-wider mb-2 shrink-0 flex items-center gap-1">
                <span className="w-1 h-2 bg-amber-500 rounded-2xs"></span>
                {title}
            </h3>
            <div className="flex-1 min-h-0">{children}</div>
        </div>
    );
}

function InfoLine({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-2 text-[11px]">
            <Icon size={13} className="text-amber-500/80 shrink-0" />
            <span className="text-zinc-500 font-semibold shrink-0">{label}:</span>
            <span className="text-zinc-800 font-bold truncate">{value}</span>
        </div>
    );
}

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || {
        label: status || "Không rõ",
        style: "bg-stone-100 text-stone-600 border border-stone-200",
    };
    return (
        <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide whitespace-nowrap ${s.style}`}>
            {s.label}
        </span>
    );
}

function PriorityBadge({ priority }) {
    const p = PRIORITY_MAP[priority] || PRIORITY_MAP.MEDIUM;
    return (
        <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${p.style}`}>
            {p.label}
        </span>
    );
}

function MiniBadge({ children }) {
    return (
        <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded border border-zinc-200 bg-zinc-50 text-[10px] font-semibold text-zinc-700 whitespace-nowrap">
            {children}
        </span>
    );
}