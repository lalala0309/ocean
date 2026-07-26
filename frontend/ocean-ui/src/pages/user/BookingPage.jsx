import {
    ArrowLeft,
    Check,
    Clock,
    CreditCard,
    PenLine,
    ShieldCheck,
    Wallet
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createBooking, getCustomerReputation, } from "../../api/BookingApi";
import PaymentQrModal from "../../components/payment/PaymentQrModal";
import { useAuth } from "../../context/AuthContext";

const PAYMENT_METHODS = [
    {
        id: "CASH",
        label: "Thanh toán khi hoàn thành",
        icon: Wallet,
        desc: "Trả tiền mặt sau khi dịch vụ hoàn tất",
    },
    {
        id: "SEPAY",
        label: "Chuyển khoản ngân hàng",
        icon: CreditCard,
        desc: "Quét mã QR và chuyển khoản qua SePay",
    },
];

export default function BookingPage() {
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);
    const navigate = useNavigate();
    const { state } = useLocation();
    const { user, location } = useAuth();
    const [submitting, setSubmitting] = useState(false);

    const {
        serviceId,
        serviceName,
        serviceImage,

        providerId,
        providerName,

        packageId,
        packageName,
        packageDescription,

        packagePrice,
        finalPrice,

        hasDiscount: stateHasDiscount,
        discountScope,
        discountType,
        discountValue,
        discountAmount: stateDiscountAmount,

        serviceCategoryName,
        durationMinutes,

        note,
    } = state || {};

    console.log("=== BOOKING STATE ===");
    console.log("Toàn bộ state:", state);
    console.log("packageId:", packageId);
    console.log("packageName:", packageName);
    console.log("packagePrice:", packagePrice);
    console.log("finalPrice:", finalPrice);
    console.log("hasDiscount:", stateHasDiscount);
    console.log("discountType:", discountType);
    console.log("discountValue:", discountValue);
    console.log("discountAmount:", stateDiscountAmount);
    const parsePrice = (value) => {
        if (
            value === null
            || value === undefined
            || value === ""
        ) {
            return 0;
        }

        if (typeof value === "number") {
            return Number.isFinite(value)
                ? value
                : 0;
        }

        const parsedValue = Number(
            String(value).replace(/\D/g, "")
        );

        return Number.isFinite(parsedValue)
            ? parsedValue
            : 0;
    };

    const originalPrice = parsePrice(packagePrice);

    const discountedPrice = parsePrice(finalPrice);

    const hasDiscount =
        Boolean(stateHasDiscount)
        && originalPrice > discountedPrice
        && discountedPrice >= 0;

    const totalFinal =
        hasDiscount
            ? discountedPrice
            : originalPrice;

    const discountAmount =
        hasDiscount
            ? originalPrice - totalFinal
            : 0;

    // THÔNG TIN LIÊN HỆ: Lấy tự động từ Database
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");

    useEffect(() => {
        setName(user?.fullName || "");
        setPhone(user?.phone || "");
        setEmail(user?.email || "");
    }, [user]);

    useEffect(() => {
        const loadReputation = async () => {
            if (!user?.authId) {
                setReputationLoading(false);

                setBookingError(
                    "Không tìm thấy thông tin tài khoản."
                );

                return;
            }

            try {
                setReputationLoading(true);
                setBookingError("");

                const data =
                    await getCustomerReputation(
                        user.authId
                    );

                setReputation(data);

                if (data?.codAllowed === false) {
                    setPayMethod((currentMethod) =>
                        currentMethod === "CASH"
                            ? "SEPAY"
                            : currentMethod
                    );
                }
            } catch (error) {
                console.error(
                    "LOAD REPUTATION ERROR",
                    error
                );

                setReputation(null);

                setBookingError(
                    "Không thể kiểm tra quyền đặt dịch vụ"
                );
            } finally {
                setReputationLoading(false);
            }
        };
        loadReputation();
    }, [user?.authId]);

    const [payMethod, setPayMethod] = useState("CASH");
    const [reputation, setReputation] = useState(null);
    const [reputationLoading, setReputationLoading] = useState(true);
    const [bookingError, setBookingError] = useState("");
    const [petNote, setPetNote] = useState(note || "");
    const [agreed, setAgreed] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const isBookingBlocked = reputation?.bookingBlocked === true;

    const isCodAllowed = reputation?.codAllowed !== false;
    const hasValidBookingData =
        Boolean(serviceId)
        && Boolean(providerId)
        && Boolean(packageId)
        && totalFinal > 0;

    const canSubmit =
        Boolean(name)
        && Boolean(phone)
        && Boolean(email)
        && agreed
        && !reputationLoading
        && !isBookingBlocked
        && hasValidBookingData
        && !submitting;
    const [bookingResult, setBookingResult] = useState(null);

    const [paymentModalOpen, setPaymentModalOpen] = useState(false);

    const handleSubmit = async () => {
        if (!hasValidBookingData) {
            alert(
                "Thông tin dịch vụ hoặc giá không hợp lệ. "
                + "Vui lòng quay lại chọn gói dịch vụ."
            );
            return;
        }
        if (!canSubmit) return;
        if (isBookingBlocked) {
            alert(
                `Tài khoản đang bị khóa tạo đơn đến ${reputation?.bookingBlockedUntil
                    ? new Date(
                        reputation.bookingBlockedUntil
                    ).toLocaleString("vi-VN")
                    : "thời điểm được thông báo"
                }`
            );

            return;
        }

        if (
            payMethod === "CASH"
            && !isCodAllowed
        ) {
            alert(
                "Điểm uy tín dưới 70. "
                + "Vui lòng thanh toán trước."
            );

            return;
        }

        if (!location) {
            alert("Không tìm thấy vị trí hiện tại");
            return;
        }

        try {
            setSubmitting(true);

            const payload = {
                customerId: user.authId,

                customerName: name,
                customerPhone: phone,

                providerId,
                serviceId,
                packageId,

                serviceName,
                packageName,
                serviceCategoryName,
                durationMinutes,

                scheduledTime: new Date().toISOString(),

                latitude: location.latitude,
                longitude: location.longitude,

                note: petNote,

                basePrice: originalPrice,

                hasDiscount,
                discountScope: discountScope ?? null,
                discountType: discountType ?? null,
                discountValue: Number(discountValue ?? 0),
                discountAmount,

                finalPrice: totalFinal,

                extraFee: 0,
                totalPrice: totalFinal,

                paymentMethod: payMethod,
            };
            const result = await createBooking(payload);
            setBookingResult(result);
            setSubmitted(true);
        } catch (error) {
            console.error(error);

            const message =
                error?.response?.data?.message
                || error?.response?.data?.detail
                || error?.response?.data?.error
                || error?.message
                || "Không thể tạo đơn";

            alert(message);
        } finally {
            setSubmitting(false);
        }
    };

    // MÀN HÌNH CHỜ XÁC NHẬN SAU KHI ĐẶT THÀNH CÔNG
    if (submitted) return (
        <div className="min-h-screen bg-[#F5EFEB] flex flex-col">
            <div className="bg-white border-b border-[#CBD9E6] h-12 flex items-center px-8">
                <span className="text-[#2F416D] font-black text-xl tracking-wider">Ocean</span>
                <span className="text-[#CBD9E6] mx-2 text-sm">|</span>
                <span className="font-semibold text-sm text-[#587C8D]">Đặt dịch vụ</span>
            </div>
            <div className="flex-1 flex justify-center pt-6 pb-40 px-4">
                <div className="bg-white rounded-sm border border-[#CBD9E6] p-10 max-w-lg w-full text-center space-y-3 shadow-sm">
                    <div className="w-20 h-20 rounded-full bg-blue-50 border-2 border-blue-400 flex items-center justify-center mx-auto">
                        <Clock size={36} className="text-blue-400" strokeWidth={2} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-[#2F416D]">Đang chờ xác nhận</h2>
                        <p className="text-xs text-[#587C8D] mt-1.5 leading-relaxed">
                            Yêu cầu của bạn đã được gửi đến nhà cung cấp.<br />
                            Họ sẽ xác nhận và liên hệ trong vòng <strong>15 phút</strong>.
                        </p>
                    </div>
                    <div className="bg-[#F5EFEB] rounded-sm p-4 text-xs text-left space-y-2 border border-[#CBD9E6]">
                        {[
                            ["Khách hàng", name],
                            ["Số điện thoại", phone],
                            ["Email", email],
                            ["Gói dịch vụ", packageName],
                            petNote ? ["Ghi chú", petNote] : null,
                            ["Tổng tiền", totalFinal.toLocaleString("vi-VN") + "đ"],
                            ["Trạng thái", "Chờ nhà cung cấp dịch vụ xác nhận"],
                        ].filter(Boolean).map(([k, v]) => (
                            <div key={k} className="flex justify-between gap-4">
                                <span className="text-[#587C8D] shrink-0">{k}</span>
                                <span className="font-semibold text-[#2F416D] text-right">{v}</span>
                            </div>
                        ))}
                    </div>
                    <p className="text-[10px] text-[#587C8D]">
                        Hệ thống sẽ chỉ đường đến vị trí của bạn khi nhà cung cấp xác nhận đơn.
                    </p>
                    <div className="space-y-2">

                        {payMethod === "SEPAY" && (
                            <button
                                type="button"
                                onClick={() => setPaymentModalOpen(true)}
                                className="w-full rounded-sm bg-red-500 py-3 text-sm font-bold text-white transition hover:bg-red-600"
                            >
                                Thanh toán ngay
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={() =>
                                navigate(`/user/booking-detail/${bookingResult.bookingId}`)
                            }
                            className="w-full rounded-sm bg-[#2F416D] py-3 text-sm font-bold text-white transition hover:bg-[#2F416D]/90"
                        >
                            Xem chi tiết đơn đặt
                        </button>

                    </div>
                </div>
            </div>

            <PaymentQrModal
                open={paymentModalOpen}
                bookingId={bookingResult?.bookingId}
                onClose={() => setPaymentModalOpen(false)}
            />

        </div>
    );

    return (
        <div className="min-h-screen bg-[#F5EFEB] text-[#2F416D] pb-16 select-none">

            {/* HEADER */}
            <div className="bg-white border-b border-[#CBD9E6] sticky top-0 z-30 shadow-sm">
                <div className="max-w-6xl mx-auto h-14 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-[#F5EFEB] rounded-full text-[#587C8D]">
                            <ArrowLeft size={20} />
                        </button>
                        <span className="text-[#2F416D] font-black text-xl tracking-wider">Ocean</span>
                        <span className="text-[#CBD9E6]">|</span>
                        <span className="font-semibold text-sm text-[#587C8D]">Xác nhận đặt dịch vụ</span>
                    </div>

                    <div className="hidden sm:flex items-center gap-0 text-[11px] font-semibold">
                        {["Chọn dịch vụ", "Xác nhận", "Chờ duyệt"].map((s, i) => (
                            <div key={i} className="flex items-center">
                                <div className="flex items-center gap-1.5">
                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black shrink-0
                                        ${i === 0 ? "bg-[#587C8D] text-white" : i === 1 ? "bg-[#2F416D] text-white" : "border border-[#CBD9E6] text-[#CBD9E6]"}`}>
                                        {i === 0 ? <Check size={10} /> : i + 1}
                                    </div>
                                    <span className={i === 1 ? "text-[#2F416D]" : "text-[#587C8D]"}>{s}</span>
                                </div>
                                {i < 2 && <div className="w-12 h-px bg-[#CBD9E6] mx-2" />}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <main className="max-w-6xl mx-auto px-4 pt-2 space-y-2">

                {/* TÓM TẮT DỊCH VỤ ĐẶT */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-3 border-b border-[#F5EFEB] grid grid-cols-12 text-[11px] font-bold text-[#587C8D] uppercase">
                        <div className="col-span-8">Dịch vụ</div>
                        <div className="col-span-2 text-center">Gói chọn</div>
                        <div className="col-span-2 text-right">Thành tiền</div>
                    </div>

                    <div className="px-6 py-5">
                        <div className="flex items-start gap-2 mb-1 text-xs font-semibold text-[#587C8D]">
                            <ShieldCheck size={13} className="text-[#2F416D] mt-0.5" />
                            <span>{providerName}</span>
                            {hasDiscount && (
                                <span
                                    className="
            ml-2
            bg-red-100
            text-red-600
            text-[10px]
            px-1.5
            py-0.5
            rounded-sm
            font-bold
        "
                                >
                                    Đang giảm giá
                                </span>
                            )}
                        </div>
                        <div className="grid grid-cols-12 items-start gap-3 py-3 border-t border-[#F5EFEB]">
                            <div className="col-span-8 flex gap-3 items-start">
                                <img src={serviceImage} alt="" className="w-16 h-16 rounded-sm object-cover border border-[#CBD9E6] shrink-0" />
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-[#2F416D] leading-snug line-clamp-3">{serviceName}</p>
                                    <span className="text-[10px] text-[#587C8D]">Phân loại: {packageName}</span>
                                </div>
                            </div>
                            <div className="col-span-2 text-center">
                                <div className="text-[10px] text-[#2F416D] bg-[#F5EFEB] px-2 py-1 rounded-sm border border-[#CBD9E6] leading-relaxed">
                                    <span className="font-semibold">{packageName}</span>
                                    {packageDescription && (
                                        <span className="text-[#587C8D]">
                                            {" - "}{packageDescription}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="col-span-2 text-right">
                                {hasDiscount && (
                                    <div
                                        className="
                text-[10px]
                text-gray-400
                line-through
            "
                                    >
                                        {originalPrice.toLocaleString("vi-VN")}đ
                                    </div>
                                )}

                                <span
                                    className="
            text-sm
            font-bold
            text-red-500
        "
                                >
                                    {totalFinal.toLocaleString("vi-VN")}đ
                                </span>
                            </div>
                        </div>

                        <div className="border-t border-[#F5EFEB] pt-4 flex items-center gap-2 justify-end">
                            <PenLine size={13} className="text-[#587C8D]" />
                            <span className="text-[11px] text-[#587C8D]">Lời nhắn:</span>
                            <input
                                type="text"
                                value={petNote}
                                onChange={e => setPetNote(e.target.value)}
                                placeholder="Nhắn gửi cho nhà cung cấp (không bắt buộc)"
                                className="flex-1 max-w-xs px-2.5 py-1.5 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6]"
                            />
                        </div>
                    </div>
                </div>

                {/* THÔNG TIN LIÊN HỆ (Đã làm sạch khung và xếp theo từng dòng text) */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-4 border-b border-[#F5EFEB]">
                        <h3 className="text-sm font-bold text-[#2F416D]">Thông tin liên hệ</h3>
                        <p className="text-[10px] text-[#587C8D] mt-0.5">Thông tin tài khoản được điền tự động từ hệ thống.</p>
                    </div>

                    {/* Dạng danh sách từng dòng văn bản sạch sẽ */}
                    <div className="px-6 py-4 space-y-2.5 text-xs">
                        <div className="flex items-center">
                            <span className="w-28 text-[#587C8D] font-medium">Họ và tên:</span>
                            <span className="text-[#2F416D] font-semibold">{name}</span>
                        </div>
                        <div className="flex items-center">
                            <span className="w-28 text-[#587C8D] font-medium">Số điện thoại:</span>
                            <span className="text-[#2F416D] font-semibold">{phone}</span>
                        </div>
                        <div className="flex items-center">
                            <span className="w-28 text-[#587C8D] font-medium">Email:</span>
                            <span className="text-[#2F416D] font-semibold">{email}</span>
                        </div>
                    </div>

                    <div className="px-6 pb-4">
                        <p className="text-[10px] text-amber-600 bg-amber-50 border border-amber-200 rounded-sm px-3 py-2">
                            Địa chỉ của bạn sẽ được hệ thống xác định tự động khi nhà cung cấp xác nhận đơn.
                        </p>
                    </div>
                </div>
                {bookingError && (
                    <div
                        className="bg-red-50 border border-red-200 rounded-sm px-4 py-3 text-xs font-semibold text-red-700">
                        {bookingError}
                    </div>
                )}
                {reputationLoading && (
                    <div
                        className="
                            rounded-sm
                            border border-blue-200
                            bg-blue-50
                            px-4 py-3
                            text-xs
                            font-semibold
                            text-blue-700
                        "
                    >
                        Đang kiểm tra điểm uy tín...
                    </div>
                )}
                {/* PHƯƠNG THỨC THANH TOÁN */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-4 border-b border-[#F5EFEB]">
                        <h3 className="text-sm font-bold text-[#2F416D]">Phương thức thanh toán</h3>
                    </div>
                    <div className="px-6 py-4 flex flex-wrap gap-2">
                        {PAYMENT_METHODS.map(m => {
                            const Icon = m.icon;
                            const disabled =
                                m.id === "CASH"
                                && !isCodAllowed;
                            return (
                                <button
                                    key={m.id}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => {
                                        if (!disabled) {
                                            setPayMethod(m.id);
                                        }
                                    }}
                                    className={`
                                        flex items-center gap-2
                                        px-4 py-2.5 border rounded-sm
                                        text-xs font-semibold transition-all

                                        ${disabled
                                            ? "cursor-not-allowed opacity-40 bg-gray-100 border-gray-200 text-gray-400"
                                            : payMethod === m.id
                                                ? "border-red-500 text-red-500 bg-red-50"
                                                : "border-[#CBD9E6] text-[#587C8D] hover:border-[#587C8D]"
                                        }
                                    `}
                                >
                                    <Icon size={14} />
                                    {m.label}
                                    {payMethod === m.id && !disabled && (
                                        <Check size={11} className="text-red-500" />
                                    )}
                                </button>
                            );
                        })}
                        {!isCodAllowed && (
                            <p className="w-full text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-sm px-3 py-2">
                                Điểm uy tín hiện tại của bạn là{" "}
                                <strong>
                                    {reputation?.reputationScore ?? "--"}/100
                                </strong>.
                                Bạn cần ít nhất 70 điểm để sử dụng
                                thanh toán khi hoàn thành.
                            </p>
                        )}
                    </div>
                </div>

                {isBookingBlocked && (
                    <div className="bg-red-50 border border-red-200 rounded-sm px-4 py-3 text-xs text-red-700">
                        <p className="font-bold">
                            Tài khoản đang bị tạm khóa tạo đơn
                        </p>

                        <p className="mt-1">
                            Bạn có thể tạo đơn trở lại sau:{" "}
                            <strong>
                                {reputation?.bookingBlockedUntil
                                    ? new Date(
                                        reputation.bookingBlockedUntil
                                    ).toLocaleString("vi-VN")
                                    : "Chưa xác định"}
                            </strong>
                        </p>

                        <p className="mt-1">
                            Điểm uy tín hiện tại:{" "}
                            <strong>
                                {reputation?.reputationScore ?? "--"}/100
                            </strong>
                        </p>
                    </div>
                )}

                {/* TỔNG KẾT & XÁC NHẬN */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-5 space-y-3">
                        <label className="flex items-start gap-2.5 cursor-pointer" onClick={() => setAgreed(!agreed)}>
                            <div className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 transition-all ${agreed ? "bg-red-500 border-red-500 text-white" : "border-[#CBD9E6] bg-white"}`}>
                                {agreed && <Check size={9} strokeWidth={4} />}
                            </div>
                            <span className="text-[11px] text-[#587C8D] leading-relaxed">
                                Tôi đồng ý với <span className="text-red-500 cursor-pointer">Điều khoản dịch vụ</span> và <span className="text-red-500 cursor-pointer">Chính sách bảo hành</span>.
                            </span>
                        </label>

                        <div className="border-t border-[#F5EFEB] pt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="text-xs text-[#587C8D] space-y-1">
                                <div className="flex gap-6">
                                    <span>Giá dịch vụ:</span>

                                    <span className="text-[#2F416D] font-semibold">
                                        {originalPrice.toLocaleString("vi-VN")}đ
                                    </span>
                                </div>

                                {hasDiscount && (
                                    <div
                                        className="
                flex
                gap-6
                text-red-500
                font-medium
            "
                                    >
                                        <span>Ưu đãi từ nhà cung cấp:</span>

                                        <span>
                                            -{discountAmount.toLocaleString("vi-VN")}đ
                                        </span>
                                    </div>
                                )}

                                <div className="flex gap-6 items-baseline">
                                    <span>Tổng thanh toán:</span>

                                    <span
                                        className="
                text-2xl
                font-black
                text-red-500
            "
                                    >
                                        {totalFinal.toLocaleString("vi-VN")}đ
                                    </span>
                                </div>
                            </div>

                            <button
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                                className="px-12 py-3.5 bg-red-500 hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-sm transition-all shadow-sm active:scale-[0.98] whitespace-nowrap"
                            >
                                {submitting
                                    ? "Đang gửi yêu cầu..."
                                    : `Gửi yêu cầu (${totalFinal.toLocaleString("vi-VN")}đ)`
                                }
                            </button>
                        </div>

                        <div className="flex items-center gap-1.5 text-[10px] text-[#587C8D] justify-end">
                            <ShieldCheck size={11} />
                            <span>Thông tin bảo mật tuyệt đối bởi Ocean</span>
                        </div>
                    </div>
                </div>

            </main>
        </div>
    );
}
