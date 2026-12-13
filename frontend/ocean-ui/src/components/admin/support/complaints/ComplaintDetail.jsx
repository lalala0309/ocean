import { formatBookingScheduledTime } from "../../../../utils/dateTime";
import { ArrowLeft, X } from "lucide-react";
import { useEffect, useState } from "react";

function StatusBadge({ status }) {
    const config = {
        "Chờ xử lý": "border-amber-200 bg-amber-50 text-amber-700",
        "Đang xử lý": "border-blue-200 bg-blue-50 text-blue-700",
        "Đã giải quyết": "border-emerald-200 bg-emerald-50 text-emerald-700",
        "Đã từ chối": "border-rose-200 bg-rose-50 text-rose-700",
    };

    return (
        <span className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold ${config[status] || "border-sky text-teal"}`}>
            {status}
        </span>
    );
}

function InfoLine({ label, value }) {
    return (
        <div className="min-w-0 text-[13px] leading-5">
            <span className="font-semibold text-slate-600">{label}:</span>{" "}
            <span className="font-medium text-navy">{value || "—"}</span>
        </div>
    );
}

function getEvidenceKind(item) {
    const type = String(item?.evidenceType || item?.fileType || "").toUpperCase();
    const url = String(item?.url || "");

    if (type.includes("VIDEO") || /\.(mp4|webm|mov)(\?|$)/i.test(url)) return "video";
    if (type.includes("PDF") || /\.pdf(\?|$)/i.test(url)) return "pdf";

    return "image";
}

function EvidenceItem({ evidence, onPreview }) {
    const kind = getEvidenceKind(evidence);

    if (kind === "video") {
        return (
            <button
                type="button"
                onClick={() => onPreview({ ...evidence, kind })}
                className="flex h-[120px] w-full items-center justify-center overflow-hidden rounded-md border border-sky bg-slate-50"
            >
                <video src={evidence.url} muted className="h-full w-full object-cover" />
            </button>
        );
    }

    if (kind === "pdf") {
        return (
            <button
                type="button"
                onClick={() => onPreview({ ...evidence, kind })}
                className="flex h-[120px] w-full items-center justify-center rounded-md border border-sky bg-slate-50 text-[12px] font-semibold text-navy hover:border-teal"
            >
                Xem tài liệu PDF
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={() => onPreview({ ...evidence, kind })}
            className="h-[120px] w-full overflow-hidden rounded-md border border-sky bg-slate-50 p-1 hover:border-teal"
        >
            <img src={evidence.url} alt="Minh chứng" className="h-full w-full object-contain" />
        </button>
    );
}

function EvidenceModal({ evidence, onClose }) {
    if (!evidence) return null;

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-4"
            onClick={onClose}
        >
            <div
                className="max-h-[92vh] max-w-[94vw] overflow-hidden rounded-md bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex h-10 items-center justify-between border-b border-sky px-3">
                    <span className="text-[13px] font-semibold text-navy">
                        Minh chứng khiếu nại
                    </span>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-7 w-7 items-center justify-center rounded text-teal hover:bg-beige"
                    >
                        <X size={15} />
                    </button>
                </div>

                <div className="flex min-h-[300px] items-center justify-center bg-slate-100 p-2">
                    {evidence.kind === "video" ? (
                        <video src={evidence.url} controls className="max-h-[80vh] max-w-[90vw]" />
                    ) : evidence.kind === "pdf" ? (
                        <iframe
                            src={evidence.url}
                            title="Minh chứng PDF"
                            className="h-[80vh] w-[80vw] bg-white"
                        />
                    ) : (
                        <img
                            src={evidence.url}
                            alt="Minh chứng"
                            className="max-h-[80vh] max-w-[90vw] object-contain"
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

function ReplyBlock({ title, reply, onPreview }) {
    if (!reply) return null;

    return (
        <div className="border-t border-sky/70 pt-2">
            <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12px] font-bold text-navy">{title}</h3>
                <span className="text-[10px] text-teal">{reply.date}</span>
            </div>

            <p className="mt-1 whitespace-pre-line text-[12px] leading-5 text-navy/90">
                {reply.content || "—"}
            </p>

            {reply.evidence?.length > 0 && (
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {reply.evidence.map((item, index) => (
                        <EvidenceItem
                            key={`${item.url}-${index}`}
                            evidence={item}
                            onPreview={onPreview}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

export default function ComplaintDetail({
    complaint,
    onBack,
    onDecision,
}) {
    const [preview, setPreview] = useState(null);

    useEffect(() => {
        setPreview(null);
    }, [complaint?.complaintId]);

    if (!complaint) {
        return (
            <div className="flex h-full items-center justify-center bg-white">
                <div className="text-center">
                    <p className="text-[14px] font-semibold text-navy">
                        Chọn một khiếu nại
                    </p>

                    <p className="mt-1 text-[12px] text-teal">
                        Nội dung khiếu nại sẽ hiển thị tại đây
                    </p>
                </div>
            </div>
        );
    }

    const canDecide = complaint.rawStatus === "UNDER_REVIEW";

    return (
        <div className="flex h-full min-h-0 flex-col bg-white">
            <header className="flex h-[50px] shrink-0 items-center gap-2 border-b border-sky px-3">
                <button
                    type="button"
                    onClick={onBack}
                    className="flex h-7 w-7 items-center justify-center rounded text-teal hover:bg-beige lg:hidden"
                >
                    <ArrowLeft size={15} />
                </button>

                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <h2 className="truncate text-[14px] font-bold text-navy">
                            KN{complaint.complaintId} · {complaint.title || "Khiếu nại"}
                        </h2>

                        <StatusBadge status={complaint.status} />
                    </div>

                    <p className="mt-0.5 truncate text-[11px] text-teal">
                        {complaint.customer} · Gửi {complaint.received}
                    </p>
                </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
                <section className="overflow-hidden rounded-md border border-sky">
                    <div className="border-b border-sky bg-slate-50/60 px-3 py-2">
                        <h3 className="text-[12px] font-bold text-navy">
                            Thông tin khiếu nại
                        </h3>
                    </div>

                    <div className="grid grid-cols-1 gap-x-6 gap-y-1 px-3 py-2.5 lg:grid-cols-2">
                        <InfoLine label="Người gửi" value={complaint.customer} />
                        <InfoLine label="Nhà cung cấp" value={complaint.provider} />
                        <InfoLine label="Booking" value={complaint.orderId} />
                        <InfoLine label="Mức độ" value={complaint.level} />
                        <InfoLine label="Thời gian gửi" value={complaint.received} />
                        <InfoLine label="Trạng thái" value={complaint.status} />
                    </div>
                </section>

                {complaint.booking && (
                    <section className="mt-2 overflow-hidden rounded-md border border-sky">
                        <div className="border-b border-sky bg-slate-50/60 px-3 py-2">
                            <h3 className="text-[12px] font-bold text-navy">
                                Thông tin đơn dịch vụ
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-x-6 gap-y-1 px-3 py-2.5 lg:grid-cols-2">
                            <InfoLine label="Dịch vụ" value={complaint.booking.serviceName} />
                            <InfoLine label="Gói" value={complaint.booking.packageName} />
                            <InfoLine
                                label="Giờ hẹn"
                                value={
                                    complaint.booking.scheduledTime
                                        ? formatBookingScheduledTime(complaint.booking.scheduledTime, complaint.booking.bookingType)
                                        : null
                                }
                            />
                            <InfoLine label="Trạng thái đơn" value={complaint.booking.status} />
                            <InfoLine
                                label="Tổng tiền"
                                value={
                                    complaint.booking.totalPrice != null
                                        ? `${Number(complaint.booking.totalPrice).toLocaleString("vi-VN")}đ`
                                        : null
                                }
                            />
                            <InfoLine
                                label="Thanh toán"
                                value={[complaint.booking.paymentMethod, complaint.booking.paymentStatus]
                                    .filter(Boolean)
                                    .join(" · ")}
                            />
                            <InfoLine label="Địa chỉ dịch vụ" value={complaint.booking.serviceAddress} />
                        </div>
                    </section>
                )}

                {complaint.booking && (
                    <section className="mt-2 overflow-hidden rounded-md border border-sky">
                        <div className="border-b border-sky bg-slate-50/60 px-3 py-2">
                            <h3 className="text-[12px] font-bold text-navy">
                                Các bên liên quan
                            </h3>
                        </div>

                        <div className="grid grid-cols-1 gap-x-6 gap-y-1 px-3 py-2.5 lg:grid-cols-2">
                            <InfoLine label="Khách hàng" value={complaint.booking.customerName || complaint.customer} />
                            <InfoLine label="SĐT khách" value={complaint.booking.customerPhone} />
                            <InfoLine label="Nhà cung cấp" value={complaint.booking.providerName || complaint.provider} />
                            <InfoLine label="SĐT nhà cung cấp" value={complaint.booking.providerPhone} />
                            {complaint.booking.staffName && (
                                <>
                                    <InfoLine label="Nhân viên thực hiện" value={complaint.booking.staffName} />
                                    <InfoLine label="SĐT nhân viên" value={complaint.booking.staffPhone} />
                                </>
                            )}
                        </div>
                    </section>
                )}

                <section className="mt-2 rounded-md border border-sky px-3 py-2.5">
                    <h3 className="text-[12px] font-bold text-navy">
                        Nội dung phản ánh
                    </h3>

                    <p className="mt-1 whitespace-pre-line text-[13px] leading-5 text-navy/90">
                        {complaint.reason || "—"}
                    </p>
                </section>

                {complaint.evidence?.length > 0 && (
                    <section className="mt-2 rounded-md border border-sky px-3 py-2.5">
                        <h3 className="mb-2 text-[12px] font-bold text-navy">
                            Minh chứng
                        </h3>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                            {complaint.evidence.map((item, index) => (
                                <EvidenceItem
                                    key={`${item.url}-${index}`}
                                    evidence={item}
                                    onPreview={setPreview}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {(complaint.providerResponse || complaint.staffResponse) && (
                    <section className="mt-2 rounded-md border border-sky px-3 py-2.5">
                        <h3 className="text-[12px] font-bold text-navy">
                            Phản hồi các bên
                        </h3>

                        <ReplyBlock
                            title="Phản hồi nhà cung cấp"
                            reply={complaint.providerResponse}
                            onPreview={setPreview}
                        />

                        <ReplyBlock
                            title="Phản hồi nhân viên"
                            reply={complaint.staffResponse}
                            onPreview={setPreview}
                        />
                    </section>
                )}

                {complaint.adminDecision && (
                    <section className="mt-2 rounded-md border border-sky px-3 py-2.5">
                        <h3 className="text-[12px] font-bold text-navy">
                            Quyết định quản trị
                        </h3>

                        <div className="mt-1 grid grid-cols-1 gap-x-6 gap-y-1 lg:grid-cols-2">
                            <InfoLine
                                label="Quyết định"
                                value={complaint.adminDecision.decision || complaint.decision}
                            />

                            <InfoLine
                                label="Biện pháp"
                                value={complaint.penaltyType || "Không áp dụng"}
                            />
                        </div>

                        {complaint.adminDecision.decisionNote && (
                            <p className="mt-1 text-[12px] leading-5 text-navy/90">
                                <span className="font-semibold text-slate-600">
                                    Ghi chú:
                                </span>{" "}
                                {complaint.adminDecision.decisionNote}
                            </p>
                        )}
                    </section>
                )}
            </div>

            {canDecide && (
                <footer className="flex h-[46px] shrink-0 items-center justify-end gap-2 border-t border-sky px-3">
                    <button
                        type="button"
                        onClick={() => onDecision("REJECTED_COMPLAINT")}
                        className="h-8 rounded-md border border-rose-200 bg-white px-4 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                    >
                        Từ chối khiếu nại
                    </button>

                    <button
                        type="button"
                        onClick={() => onDecision("APPROVED_COMPLAINT")}
                        className="h-8 rounded-md bg-navy px-4 text-[11px] font-semibold text-white hover:bg-teal"
                    >
                        Chấp nhận khiếu nại
                    </button>
                </footer>
            )}

            <EvidenceModal
                evidence={preview}
                onClose={() => setPreview(null)}
            />
        </div>
    );
}
