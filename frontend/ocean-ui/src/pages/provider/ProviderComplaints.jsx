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
    getProviderComplaints,
    createComplaintResponse,
    uploadResponseEvidences,
} from "../../api/ComplaintApi";

const API_BASE = "http://localhost:8080";

const STATUS_MAP = {
    OPEN: {
        label: "Mới gửi",
        style: "bg-orange-50 text-orange-500 border border-orange-100",
    },
    PENDING: {
        label: "Đang chờ",
        style: "bg-orange-50 text-orange-500 border border-orange-100",
    },
    UNDER_REVIEW: {
        label: "Đang xem xét",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    RESOLVED: {
        label: "Đã xử lý",
        style: "bg-green-50 text-green-600 border border-green-100",
    },
    REJECTED: {
        label: "Từ chối",
        style: "bg-red-50 text-red-500 border border-red-100",
    },
    CANCELLED: {
        label: "Đã huỷ",
        style: "bg-red-50 text-red-500 border border-red-100",
    },
};

const PRIORITY_MAP = {
    LOW: {
        label: "Thấp",
        style: "bg-slate-100 text-slate-500 border border-slate-200",
    },
    MEDIUM: {
        label: "Trung bình",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    HIGH: {
        label: "Cao",
        style: "bg-orange-50 text-orange-600 border border-orange-100",
    },
    URGENT: {
        label: "Khẩn cấp",
        style: "bg-red-50 text-red-500 border border-red-100",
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

export default function ProviderComplaints() {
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
            const res = await getProviderComplaints(token);

            const data = res.data || [];
            setComplaints(data);
            setSelectedComplaintId(data[0]?.complaintId || null);
        } catch (error) {
            console.error("LOAD PROVIDER COMPLAINTS ERROR", error);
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
                {
                    message: responseText.trim(),
                }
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
        <div className="mx-auto p-5 bg-slate-50 h-[640px] flex flex-col overflow-hidden border border-sky/40 shadow-sm relative">
            <div className="flex items-center justify-between pb-2 shrink-0">
                <div>
                    <h1 className="text-md font-extrabold text-navy uppercase">
                        Khiếu nại từ khách hàng
                    </h1>
                    <p className="text-[11px] text-teal">
                        Theo dõi khiếu nại, ảnh minh chứng và phản hồi liên quan đến dịch vụ.
                    </p>
                </div>

                <button
                    onClick={loadComplaints}
                    className="flex items-center gap-1.5 px-3 h-7 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm"
                >
                    <RefreshCcw size={12} /> Làm mới
                </button>
            </div>

            <section className="bg-white border border-sky rounded-lg flex shadow-sm overflow-hidden shrink-0 mb-3">
                {TAB_LABELS.map(({ key, label }) => (
                    <button
                        key={key}
                        onClick={() => setActiveTab(key)}
                        className={`flex-1 text-center py-2 text-xs font-semibold transition-all border-b-2 ${activeTab === key
                                ? "text-navy border-navy bg-slate-50/50"
                                : "text-teal border-transparent bg-white hover:text-navy"
                            }`}
                    >
                        {label}{" "}
                        <span className="text-[10px] opacity-60">({getCount(key)})</span>
                    </button>
                ))}
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0 overflow-hidden">
                <section className="lg:col-span-5 space-y-2 overflow-y-auto h-full pr-1 scrollbar-thin">
                    {loading ? (
                        <div className="bg-white border border-sky rounded-xl p-8 text-center text-teal text-xs">
                            Đang tải danh sách khiếu nại...
                        </div>
                    ) : filteredComplaints.length === 0 ? (
                        <div className="bg-white border border-sky rounded-xl p-8 text-center text-teal text-xs">
                            Không tìm thấy khiếu nại nào.
                        </div>
                    ) : (
                        filteredComplaints.map((complaint) => {
                            const isSelected =
                                selectedComplaintId === complaint.complaintId;

                            return (
                                <div
                                    key={complaint.complaintId}
                                    onClick={() =>
                                        setSelectedComplaintId(complaint.complaintId)
                                    }
                                    className={`border rounded shadow-xs overflow-hidden flex flex-col cursor-pointer transition-all duration-150 ${isSelected
                                            ? "bg-sky/20 border-sky/30 translate-x-0.5"
                                            : "bg-white border-sky/70 hover:border-teal/50"
                                        }`}
                                >
                                    <div className="px-3 py-1.5 border-b flex items-center justify-between text-[10px] bg-slate-50/80 border-sky/40">
                                        <span className="font-bold text-navy">
                                            Complaint #{complaint.complaintId}
                                        </span>
                                        <StatusBadge status={complaint.status} />
                                    </div>

                                    <div className="p-2.5 space-y-1.5">
                                        <h4 className="font-bold text-navy text-xs truncate leading-tight">
                                            {complaint.title || "Khiếu nại không có tiêu đề"}
                                        </h4>

                                        <p className="text-[11px] text-teal/80 line-clamp-2 leading-normal">
                                            {complaint.description || "Không có nội dung."}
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

                                    <div className="px-3 py-1.5 border-t flex items-center justify-between text-[10px] bg-slate-50/10 border-sky/20">
                                        <span className="text-teal/70 font-semibold">
                                            Booking #{complaint.bookingId}
                                        </span>
                                        <span className="text-teal/60">
                                            {formatDateTime(complaint.createdAt)}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </section>

                <section className="lg:col-span-7 bg-white border border-sky rounded shadow-sm h-full overflow-hidden flex flex-col">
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
                        <div className="m-auto flex flex-col items-center justify-center text-center p-8 max-w-sm">
                            <div className="w-14 h-14 rounded-full bg-slate-50 border border-sky/60 flex items-center justify-center text-teal shadow-xs mb-3">
                                <AlertCircle size={24} className="opacity-60 text-navy" />
                            </div>
                            <h3 className="text-xs font-bold text-navy mb-1">
                                Chưa chọn khiếu nại
                            </h3>
                            <p className="text-[11px] text-teal/70 leading-normal">
                                Nhấp chọn một khiếu nại bên trái để xem chi tiết.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                    onClick={() => setPreviewImage(null)}
                >
                    <div
                        className="relative max-w-3xl w-full"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setPreviewImage(null)}
                            className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg text-navy"
                        >
                            <X size={16} />
                        </button>
                        <img
                            src={previewImage}
                            alt="Ảnh minh chứng"
                            className="max-h-[85vh] w-auto max-w-full rounded-xl object-contain shadow-2xl mx-auto"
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

    const currentProviderRole = localStorage.getItem("role");

    const isOrganizationProvider =
        currentProviderRole === "SERVICE_PROVIDER_ORGANIZATION";

    const currentUserRole = localStorage.getItem("role");

    const hasMyResponse = responses.some(
        (response) => response.responderRole === currentUserRole
    );

    const canRespond =
        complaint.status !== "CANCELLED" &&
        complaint.status !== "RESOLVED" &&
        !hasMyResponse;

    return (
        <div className="flex flex-col h-full text-xs overflow-hidden">
            <div className="px-4 py-2 border-b border-sky bg-[#EEF5FB] shrink-0 flex justify-between items-center">
                <div className="min-w-0">
                    <h2 className="text-xs font-bold text-navy truncate">
                        Chi tiết khiếu nại #{complaint.complaintId}
                    </h2>
                    <p className="text-[10px] text-teal">
                        Gửi lúc: {formatDateTime(complaint.createdAt)}
                    </p>
                </div>

                <StatusBadge status={complaint.status} />
            </div>

            <div className="p-3 flex-1 flex flex-col gap-2 overflow-y-auto">
                <InfoCard title="Thông tin khiếu nại">
                    <div className="space-y-1">
                        <InfoLine
                            icon={FileText}
                            label="Tiêu đề"
                            value={complaint.title || "Không có tiêu đề"}
                        />
                        <InfoLine
                            icon={AlertCircle}
                            label="Loại"
                            value={
                                TYPE_MAP[complaint.complaintType] ||
                                complaint.complaintType ||
                                "Khác"
                            }
                        />
                        <InfoLine
                            icon={Clock}
                            label="Ưu tiên"
                            value={
                                PRIORITY_MAP[complaint.priority]?.label ||
                                complaint.priority ||
                                "Trung bình"
                            }
                        />
                        <InfoLine
                            icon={CalendarDays}
                            label="Booking"
                            value={`#${complaint.bookingId}`}
                        />
                    </div>
                </InfoCard>

                <InfoCard title="Nội dung khiếu nại">
                    <div className="flex gap-1.5">
                        <MessageSquare size={11} className="text-teal shrink-0 mt-0.5" />
                        <p className="text-[11px] text-navy leading-normal whitespace-pre-line">
                            {complaint.description?.trim() || (
                                <span className="text-teal/40 italic">
                                    Không có nội dung khiếu nại.
                                </span>
                            )}
                        </p>
                    </div>
                </InfoCard>

                <InfoCard title="Ảnh minh chứng">
                    {evidences.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {evidences.map((evidence, index) => {
                                const src = getEvidenceUrl(evidence);

                                return (
                                    <button
                                        key={evidence.evidenceId || index}
                                        type="button"
                                        onClick={() => onPreviewImage(src)}
                                        className="relative w-14 h-14 rounded overflow-hidden border border-sky bg-slate-50 group"
                                    >
                                        <img
                                            src={src}
                                            alt={`Ảnh minh chứng ${index + 1}`}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                            <ZoomIn size={13} className="text-white" />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-[10px] text-teal/70">
                            <ImageOff size={12} />
                            Khách hàng chưa gửi ảnh minh chứng.
                        </div>
                    )}
                </InfoCard>

                <InfoCard title="Phản hồi của nhà cung cấp">
                    {providerResponses.length > 0 ? (
                        <ResponseList
                            responses={providerResponses}
                            onPreviewImage={onPreviewImage}
                            color="yellow"
                        />
                    ) : (
                        <EmptyResponse text="Nhà cung cấp chưa gửi phản hồi." />
                    )}

                    {canRespond && !showResponseForm && (
                        <button
                            onClick={() => setShowResponseForm(true)}
                            className="mt-2 h-8 rounded-lg bg-navy px-4 text-[11px] font-semibold text-white hover:bg-teal transition"
                        >
                            Phản hồi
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

                {isOrganizationProvider && (
                    <InfoCard title="Phản hồi của nhân viên">
                        {staffResponses.length > 0 ? (
                            <ResponseList
                                responses={staffResponses}
                                onPreviewImage={onPreviewImage}
                                color="blue"
                            />
                        ) : (
                            <EmptyResponse text="Nhân viên chưa gửi phản hồi." />
                        )}
                    </InfoCard>
                )}

                {complaint.adminNote && (
                    <InfoCard title="Ghi chú xử lý">
                        <p className="text-[11px] text-navy leading-normal whitespace-pre-line">
                            {complaint.adminNote}
                        </p>
                    </InfoCard>
                )}
            </div>

            <div className="p-2 border-t border-sky bg-slate-50/50 shrink-0">
                <div className="h-7 rounded-lg bg-blue-50 text-blue-600 font-semibold flex items-center justify-center text-[10px] border border-blue-100">
                    Provider có thể theo dõi và phản hồi khiếu nại từ màn hình này.
                </div>
            </div>
        </div>
    );
}

function ResponseList({ responses, onPreviewImage, color = "yellow" }) {
    const boxClass =
        color === "blue"
            ? "border-blue-200 bg-blue-50"
            : "border-yellow-200 bg-yellow-50";

    const imageBorderClass =
        color === "blue"
            ? "border-blue-200"
            : "border-yellow-200";

    return (
        <div className="space-y-2">
            {responses.map((response, index) => (
                <div
                    key={response.responseId || index}
                    className={`rounded-md border p-2 ${boxClass}`}
                >
                    <p className="text-[11px] whitespace-pre-line text-navy">
                        {response.message ||
                            response.content ||
                            response.responseContent}
                    </p>

                    {response.evidences?.length > 0 && (
                        <div className={`mt-2 border-t pt-2 ${imageBorderClass}`}>
                            <p className="mb-1 text-[10px] font-bold text-navy">
                                Ảnh minh chứng
                            </p>

                            <div className="flex flex-wrap gap-1.5">
                                {response.evidences.map((evidence, imgIndex) => {
                                    const src = resolveImageUrl(evidence.fileUrl);

                                    return (
                                        <button
                                            key={evidence.evidenceId || imgIndex}
                                            type="button"
                                            onClick={() => onPreviewImage(src)}
                                            className={`relative h-14 w-14 overflow-hidden rounded border bg-white group ${imageBorderClass}`}
                                        >
                                            <img
                                                src={src}
                                                alt={`Ảnh phản hồi ${imgIndex + 1}`}
                                                className="h-full w-full object-cover"
                                            />
                                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                <ZoomIn size={13} className="text-white" />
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
        <div className="space-y-3 mt-2">
            <textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                rows={4}
                placeholder="Nhập nội dung phản hồi..."
                className="w-full rounded-lg border border-sky p-2 text-[11px] outline-none focus:border-navy"
            />

            <div className="space-y-2">
                <label className="flex h-8 w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-sky bg-white px-3 text-[11px] font-semibold text-navy hover:bg-beige transition">
                    <ImageIcon size={12} />
                    Thêm ảnh minh chứng
                    <input
                        type="file"
                        multiple
                        accept="image/*"
                        onChange={handleSelectResponseFiles}
                        className="hidden"
                    />
                </label>

                {responseFiles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                        {responseFiles.map((file, index) => {
                            const previewUrl = URL.createObjectURL(file);

                            return (
                                <div
                                    key={`${file.name}-${index}`}
                                    className="relative h-14 w-14 overflow-hidden rounded border border-sky bg-slate-50"
                                >
                                    <img
                                        src={previewUrl}
                                        alt={`Ảnh phản hồi ${index + 1}`}
                                        className="h-full w-full object-cover"
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setResponseFiles((prev) =>
                                                prev.filter((_, i) => i !== index)
                                            )
                                        }
                                        className="absolute right-0.5 top-0.5 rounded-full bg-black/60 p-0.5 text-white"
                                    >
                                        <X size={10} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="flex justify-end gap-2">
                <button
                    onClick={onCancel}
                    className="h-8 rounded-lg border border-slate-300 px-3 text-[11px]"
                >
                    Hủy
                </button>

                <button
                    onClick={onSubmitResponse}
                    disabled={submittingResponse}
                    className="h-8 rounded-lg bg-navy px-4 text-[11px] font-semibold text-white"
                >
                    {submittingResponse ? "Đang gửi..." : "Gửi phản hồi"}
                </button>
            </div>
        </div>
    );
}

function EmptyResponse({ text }) {
    return (
        <div className="text-[10px] text-teal/70 italic">
            {text}
        </div>
    );
}

function InfoCard({ title, children }) {
    return (
        <div className="border border-sky rounded-lg p-1.5 px-2 bg-white shadow-xs">
            <h4 className="text-[10px] font-bold text-navy mb-1 pb-0.5 border-b border-slate-100">
                {title}
            </h4>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

function InfoLine({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-1 text-[11px] min-w-0 whitespace-nowrap">
            <Icon size={11} className="text-teal shrink-0" />
            <span className="text-[10px] text-teal/70 shrink-0">{label}:</span>
            <span className="font-semibold text-navy truncate flex-1">{value}</span>
        </div>
    );
}

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || {
        label: status || "Không rõ",
        style: "bg-slate-100 text-slate-500 border border-slate-200",
    };

    return (
        <span
            className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${s.style}`}
        >
            {s.label}
        </span>
    );
}

function PriorityBadge({ priority }) {
    const p = PRIORITY_MAP[priority] || PRIORITY_MAP.MEDIUM;

    return (
        <span
            className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${p.style}`}
        >
            {p.label}
        </span>
    );
}

function MiniBadge({ children }) {
    return (
        <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap bg-slate-100 text-slate-600 border border-slate-200">
            {children}
        </span>
    );
}