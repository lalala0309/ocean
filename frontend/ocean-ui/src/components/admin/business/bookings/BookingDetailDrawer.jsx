import {
    formatApiDateTime,
    formatBookingScheduledTime,
    parseApiDateTime,
    parseBookingScheduledTime,
} from "../../../../utils/dateTime";

import { useEffect, useState } from "react";

import { X } from "lucide-react";

import { getAdminBookingDetail } from "../../../../api/admin/AdminBookingApi";

const PAYMENT_STATUS = {
    UNPAID: "Chưa thanh toán",
    PENDING_PAYMENT: "Chờ thanh toán",
    PAID: "Đã thanh toán",
    FAILED: "Thất bại",
    EXPIRED: "Hết hạn",
    REFUNDED: "Đã hoàn tiền",
};

const PAYMENT_METHOD = {
    CASH: "Tiền mặt",
    COD: "Tiền mặt",
    SEPAY: "SePay (chuyển khoản)",
};

const BOOKING_TYPE = {
    INSTANT: "Đặt ngay",
    SCHEDULED: "Đặt lịch trước",
};

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

// Hiển thị mốc thời gian hệ thống theo giờ Việt Nam.
const formatDateTime = (value) =>
    parseApiDateTime(value) ? formatApiDateTime(value) : null;

const Section = ({ title, children }) => (
    <section className="border-b border-slate-100 px-5 py-4">
        <h3 className="mb-1 text-xs font-semibold text-[#587C8D]">
            {title}
        </h3>

        <div className="divide-y divide-slate-50">{children}</div>
    </section>
);

// Giá trị rỗng thì không hiện dòng này.
const Row = ({ label, children }) => {
    if (children === null || children === undefined || children === "") {
        return null;
    }

    return (
        <div className="flex items-start justify-between gap-4 py-2 text-sm">
            <span className="shrink-0 text-slate-400">{label}</span>

            <span className="text-right font-medium text-slate-700">
                {children}
            </span>
        </div>
    );
};

const BookingDetailDrawer = ({ bookingId, onClose, renderStatus }) => {
    const [detail, setDetail] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (bookingId == null) return undefined;

        let cancelled = false;

        const load = async () => {
            try {
                setLoading(true);
                setError("");
                setDetail(null);

                const data = await getAdminBookingDetail(bookingId);

                if (!cancelled) setDetail(data);
            } catch (err) {
                if (cancelled) return;

                setError(
                    err.response?.data?.message ||
                    "Không tải được chi tiết booking.",
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [bookingId]);

    // Nhấn Esc để đóng.
    useEffect(() => {
        if (bookingId == null) return undefined;

        const onKeyDown = (event) => {
            if (event.key === "Escape") onClose();
        };

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [bookingId, onClose]);

    if (bookingId == null) return null;

    const d = detail;
    const paymentMethod = d?.paymentMethod
        ? PAYMENT_METHOD[String(d.paymentMethod).toUpperCase()] ||
        d.paymentMethod
        : null;

    // Đơn tiền mặt: không hiện trạng thái thanh toán.
    const isCash = ["CASH", "COD"].includes(
        String(d?.paymentMethod || "").toUpperCase(),
    );

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            {/* NỀN MỜ */}
            <div
                className="absolute inset-0 bg-slate-900/30"
                onClick={onClose}
            />

            {/* NGĂN CHI TIẾT */}
            <aside className="relative flex h-full w-full max-w-[480px] flex-col bg-white shadow-xl">
                {/* HEADER */}
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <div className="flex items-center gap-3">
                        <h2 className="text-base font-semibold text-slate-900">
                            Booking #{bookingId}
                        </h2>

                        {d && renderStatus ? renderStatus(d.status) : null}
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
                    >
                        <X size={18} strokeWidth={1.8} />
                    </button>
                </div>

                {/* NỘI DUNG */}
                <div className="flex-1 overflow-y-auto">
                    {loading && (
                        <div className="space-y-3 p-5">
                            {Array.from({ length: 5 }).map((_, index) => (
                                <div
                                    key={index}
                                    className="h-16 animate-pulse rounded-md bg-slate-100"
                                />
                            ))}
                        </div>
                    )}

                    {!loading && error && (
                        <p className="px-5 py-14 text-center text-sm text-slate-500">
                            {error}
                        </p>
                    )}

                    {!loading && d && (
                        <>
                            <Section title="Khách hàng">
                                <Row label="Họ tên">{d.customerName}</Row>
                                <Row label="Số điện thoại">{d.customerPhone}</Row>
                            </Section>

                            <Section title="Nhà cung cấp">
                                <Row label="Tên">
                                    {d.providerName || `#${d.providerId}`}
                                </Row>
                                <Row label="Số điện thoại">{d.providerPhone}</Row>
                                <Row label="Nhân viên thực hiện">{d.staffName}</Row>
                                <Row label="SĐT nhân viên">{d.staffPhone}</Row>
                            </Section>

                            <Section title="Dịch vụ">
                                <Row label="Dịch vụ">{d.serviceName}</Row>
                                <Row label="Danh mục">{d.serviceCategoryName}</Row>
                                <Row label="Gói">{d.packageName}</Row>
                                <Row label="Thời lượng">
                                    {d.durationMinutes
                                        ? `${d.durationMinutes} phút`
                                        : null}
                                </Row>
                            </Section>

                            <Section title="Lịch hẹn">
                                <Row label="Hình thức">
                                    {BOOKING_TYPE[d.bookingType] || d.bookingType}
                                </Row>
                                <Row label="Giờ hẹn">
                                    {parseBookingScheduledTime(d.scheduledTime, d.bookingType)
                                        ? formatBookingScheduledTime(d.scheduledTime, d.bookingType)
                                        : null}
                                </Row>
                                <Row label="Địa chỉ">{d.serviceAddress}</Row>
                                <Row label="Ghi chú địa chỉ">{d.addressNote}</Row>
                                <Row label="Ghi chú của khách">{d.note}</Row>
                            </Section>

                            <Section title="Thanh toán">
                                <Row label="Phương thức">{paymentMethod}</Row>
                                {!isCash && (
                                    <Row label="Trạng thái">
                                        {PAYMENT_STATUS[d.paymentStatus] ||
                                            d.paymentStatus}
                                    </Row>
                                )}
                                <Row label="Giá dịch vụ">
                                    {formatMoney(d.basePrice)}
                                </Row>
                                {Number(d.discountAmount) > 0 && (
                                    <Row label="Giảm giá">
                                        -{formatMoney(d.discountAmount)}
                                    </Row>
                                )}
                                {Number(d.extraFee) > 0 && (
                                    <Row label="Phụ phí">
                                        {formatMoney(d.extraFee)}
                                    </Row>
                                )}
                                <Row label="Tổng cộng">
                                    <span className="text-base font-semibold text-slate-900">
                                        {formatMoney(d.totalPrice)}
                                    </span>
                                </Row>
                            </Section>

                            <Section title="Mốc thời gian">
                                <Row label="Ngày tạo">
                                    {formatDateTime(d.createdAt)}
                                </Row>
                                <Row label="Hoàn thành lúc">
                                    {formatDateTime(d.completedAt)}
                                </Row>
                                <Row label="Khiếu nại">
                                    {d.hasComplaint ? `Có (#${d.complaintId})` : null}
                                </Row>
                            </Section>
                        </>
                    )}
                </div>
            </aside>
        </div>
    );
};

export default BookingDetailDrawer;
