
import {
    ArrowLeft,
    Check,
    Clock,
    CreditCard,
    MapPin,
    PenLine,
    ShieldCheck,
    Wallet,
} from "lucide-react";

import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    createBooking,
    getCustomerReputation,
} from "../../api/BookingApi";

import { getCurrentBookingTerms } from "../../api/BookingTermsApi";

import BookingLocationModal from "../../components/booking/BookingLocationModal";
import BookingTermsModal from "../../components/booking/BookingTermsModal";
import PaymentQrModal from "../../components/payment/PaymentQrModal";

import { useAuth } from "../../context/AuthContext";

// =====================================================
// PHƯƠNG THỨC THANH TOÁN
// =====================================================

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

// =====================================================
// HÀM HỖ TRỢ
// =====================================================

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

const parsePrice = (value) => {
    if (value == null || value === "") return 0;

    if (typeof value === "number") {
        return Number.isFinite(value) ? value : 0;
    }

    const parsed = Number(String(value).replace(/\D/g, ""));

    return Number.isFinite(parsed) ? parsed : 0;
};

// =====================================================
// KIỂM TRA ĐỊA CHỈ HỢP LỆ
// =====================================================

const isValidBookingLocation = (location) => {
    if (!location || typeof location !== "object") {
        return false;
    }

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    return (
        location.latitude != null &&
        location.longitude != null &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180 &&
        typeof location.serviceAddress === "string" &&
        Boolean(location.serviceAddress.trim())
    );
};

// =====================================================
// TRUY CẬP SESSION STORAGE AN TOÀN
// =====================================================

const readSessionJson = (key) => {
    if (!key) return null;

    try {
        const value = sessionStorage.getItem(key);
        return value ? JSON.parse(value) : null;
    } catch (error) {
        console.error("READ SESSION ERROR:", error);
        return null;
    }
};

const saveSessionJson = (key, value) => {
    if (!key) return;

    try {
        sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error("SAVE SESSION ERROR:", error);
    }
};

const removeSessionItem = (key) => {
    if (!key) return;

    try {
        sessionStorage.removeItem(key);
    } catch (error) {
        console.error("REMOVE SESSION ERROR:", error);
    }
};

// =====================================================
// TRANG XÁC NHẬN ĐẶT DỊCH VỤ
// =====================================================

export default function BookingPage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { user } = useAuth();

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
        serviceCategoryName,
        durationMinutes,
        note,
    } = state || {};

    // =====================================================
    // THÔNG TIN KHÁCH HÀNG
    // =====================================================

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");

    const [payMethod, setPayMethod] = useState("CASH");
    const [petNote, setPetNote] = useState(note || "");

    // =====================================================
    // ĐIỀU KHOẢN ĐẶT DỊCH VỤ
    // =====================================================

    const [agreed, setAgreed] = useState(false);
    const [terms, setTerms] = useState(null);
    const [termsLoading, setTermsLoading] = useState(true);
    const [termsError, setTermsError] = useState("");
    const [termsModalOpen, setTermsModalOpen] = useState(false);

    // =====================================================
    // ĐIỂM UY TÍN
    // =====================================================

    const [reputation, setReputation] = useState(null);
    const [reputationLoading, setReputationLoading] = useState(true);
    const [bookingError, setBookingError] = useState("");

    // =====================================================
    // TRẠNG THÁI ĐẶT DỊCH VỤ
    // =====================================================

    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [bookingResult, setBookingResult] = useState(null);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);

    // =====================================================
    // ĐỊA CHỈ THỰC HIỆN DỊCH VỤ
    // =====================================================

    const [locationModalOpen, setLocationModalOpen] = useState(false);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [locationRestored, setLocationRestored] = useState(false);

    // =====================================================
    // KHÓA LƯU ĐỊA CHỈ
    // =====================================================

    const locationStorageKey = user?.authId
        ? `ocean_booking_location_${user.authId}`
        : null;

    // =====================================================
    // KHÓA LƯU ĐỒNG Ý ĐIỀU KHOẢN
    //
    // Phân biệt theo:
    // - Khách hàng
    // - Nhà cung cấp
    // - Dịch vụ
    // - Gói đã chọn
    // =====================================================

    const termsStorageKey =
        user?.authId &&
        providerId != null &&
        serviceId != null &&
        packageId != null
            ? [
                  "ocean_booking_terms",
                  user.authId,
                  providerId,
                  serviceId,
                  packageId,
              ].join("_")
            : null;

    // =====================================================
    // CUỘN LÊN ĐẦU TRANG
    // =====================================================

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // =====================================================
    // THÔNG TIN TÀI KHOẢN
    // =====================================================

    useEffect(() => {
        setName(user?.fullName || "");
        setPhone(user?.phone || "");
        setEmail(user?.email || "");
    }, [user]);

    // =====================================================
    // KHÔI PHỤC ĐỊA CHỈ KHI TẢI LẠI TRANG
    // =====================================================

    useEffect(() => {
        setLocationRestored(false);
        setSelectedLocation(null);

        if (!locationStorageKey) {
            return;
        }

        try {
            const parsedLocation = readSessionJson(
                locationStorageKey
            );

            if (!parsedLocation) {
                return;
            }

            if (isValidBookingLocation(parsedLocation)) {
                setSelectedLocation({
                    latitude: Number(parsedLocation.latitude),
                    longitude: Number(parsedLocation.longitude),
                    serviceAddress:
                        parsedLocation.serviceAddress.trim(),
                    addressNote:
                        parsedLocation.addressNote || "",
                });
            } else {
                removeSessionItem(locationStorageKey);
            }
        } finally {
            setLocationRestored(true);
        }
    }, [locationStorageKey]);

    // =====================================================
    // LƯU ĐỊA CHỈ KHÁCH XÁC NHẬN
    // =====================================================

    const handleConfirmLocation = (value) => {
        if (!isValidBookingLocation(value)) {
            alert("Địa chỉ thực hiện dịch vụ không hợp lệ.");
            return;
        }

        const locationData = {
            latitude: Number(value.latitude),
            longitude: Number(value.longitude),
            serviceAddress: value.serviceAddress.trim(),
            addressNote: value.addressNote || "",
        };

        setSelectedLocation(locationData);

        saveSessionJson(
            locationStorageKey,
            locationData
        );

        setLocationModalOpen(false);
    };

    // =====================================================
    // XÓA ĐỊA CHỈ LƯU TẠM
    // =====================================================

    const clearSavedLocation = () => {
        removeSessionItem(locationStorageKey);
    };

    // =====================================================
    // LẤY ĐIỂM UY TÍN
    // =====================================================

    useEffect(() => {
        let cancelled = false;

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

                const data = await getCustomerReputation(
                    user.authId
                );

                if (cancelled) return;

                setReputation(data);

                if (data?.codAllowed === false) {
                    setPayMethod((current) =>
                        current === "CASH"
                            ? "SEPAY"
                            : current
                    );
                }
            } catch (error) {
                if (cancelled) return;

                console.error(
                    "LOAD REPUTATION ERROR:",
                    error
                );

                setReputation(null);

                setBookingError(
                    "Không thể kiểm tra quyền đặt dịch vụ."
                );
            } finally {
                if (!cancelled) {
                    setReputationLoading(false);
                }
            }
        };

        loadReputation();

        return () => {
            cancelled = true;
        };
    }, [user?.authId]);

    // =====================================================
    // LẤY VÀ KHÔI PHỤC ĐIỀU KHOẢN
    //
    // Không tự đặt agreed = false sau khi
    // tải API thành công.
    //
    // Chỉ giữ tick khi:
    // - Đã xác nhận trước đó
    // - Đúng phiên bản hiện hành
    // - Đúng nội dung điều khoản
    // =====================================================

    useEffect(() => {
        let cancelled = false;

        const loadTerms = async () => {
            try {
                setTermsLoading(true);
                setTermsError("");

                const data = await getCurrentBookingTerms();

                if (cancelled) return;

                if (
                    data?.type !== "BOOKING_NOW" ||
                    !data?.version ||
                    !data?.content
                ) {
                    throw new Error(
                        "Dữ liệu điều khoản không hợp lệ."
                    );
                }

                setTerms(data);

                const savedAcceptance = readSessionJson(
                    termsStorageKey
                );

                const isAccepted =
                    savedAcceptance?.accepted === true &&
                    savedAcceptance?.type === data.type &&
                    savedAcceptance?.version === data.version &&
                    savedAcceptance?.content === data.content;

                setAgreed(isAccepted);

                if (
                    termsStorageKey &&
                    savedAcceptance &&
                    !isAccepted
                ) {
                    removeSessionItem(termsStorageKey);
                }
            } catch (error) {
                if (cancelled) return;

                console.error(
                    "LOAD BOOKING TERMS ERROR:",
                    error
                );

                setTerms(null);
                setAgreed(false);

                setTermsError(
                    "Không tải được điều khoản. Vui lòng tải lại trang."
                );
            } finally {
                if (!cancelled) {
                    setTermsLoading(false);
                }
            }
        };

        loadTerms();

        return () => {
            cancelled = true;
        };
    }, [termsStorageKey]);

    // =====================================================
    // GIÁ DỊCH VỤ
    // =====================================================

    const originalPrice = parsePrice(packagePrice);
    const discountedPrice = parsePrice(finalPrice);

    const hasDiscount =
        Boolean(stateHasDiscount) &&
        originalPrice > discountedPrice &&
        discountedPrice >= 0;

    const totalFinal = hasDiscount
        ? discountedPrice
        : originalPrice;

    const discountAmount = hasDiscount
        ? originalPrice - totalFinal
        : 0;

    // =====================================================
    // ĐIỀU KIỆN ĐẶT DỊCH VỤ
    // =====================================================

    const isBookingBlocked =
        reputation?.bookingBlocked === true;

    const isCodAllowed =
        reputation?.codAllowed !== false;

    const hasValidBookingData =
        Boolean(serviceId) &&
        Boolean(providerId) &&
        Boolean(packageId) &&
        totalFinal > 0;

    const hasValidLocation =
        locationRestored &&
        isValidBookingLocation(selectedLocation);

    const hasAcceptedTerms =
        agreed &&
        Boolean(terms?.version) &&
        !termsLoading &&
        !termsError;

    const canSubmit =
        Boolean(name.trim()) &&
        Boolean(phone.trim()) &&
        Boolean(email.trim()) &&
        hasValidBookingData &&
        hasValidLocation &&
        hasAcceptedTerms &&
        reputation !== null &&
        !reputationLoading &&
        !isBookingBlocked &&
        !submitting &&
        (payMethod !== "CASH" || isCodAllowed);

    // =====================================================
    // XỬ LÝ ĐỒNG Ý ĐIỀU KHOẢN
    // =====================================================

    const handleAgreeTerms = () => {
        if (
            termsLoading ||
            termsError ||
            !terms?.version ||
            !terms?.content
        ) {
            return;
        }

        // Hiển thị tick ngay trên trang
        setAgreed(true);

        // Lưu đồng ý vào phiên trình duyệt
        saveSessionJson(
            termsStorageKey,
            {
                accepted: true,
                type: terms.type,
                version: terms.version,
                content: terms.content,
            }
        );

        // Đóng modal
        setTermsModalOpen(false);
    };

    // =====================================================
    // XÓA XÁC NHẬN ĐIỀU KHOẢN TẠM
    // =====================================================

    const clearSavedTerms = () => {
        removeSessionItem(termsStorageKey);
    };

    // =====================================================
    // TẠO BOOKING
    // =====================================================

    const handleSubmit = async () => {
        if (submitting) return;

        if (!hasValidBookingData) {
            alert(
                "Thông tin dịch vụ hoặc giá không hợp lệ. " +
                "Vui lòng quay lại chọn gói dịch vụ."
            );
            return;
        }

        if (!hasValidLocation) {
            alert(
                "Vui lòng xác nhận địa chỉ thực hiện dịch vụ trên bản đồ."
            );
            setLocationModalOpen(true);
            return;
        }

        if (isBookingBlocked) {
            alert(
                `Tài khoản đang bị khóa tạo đơn đến ${
                    reputation?.bookingBlockedUntil
                        ? new Date(
                              reputation.bookingBlockedUntil
                          ).toLocaleString("vi-VN")
                        : "thời điểm được thông báo"
                }`
            );
            return;
        }

        if (payMethod === "CASH" && !isCodAllowed) {
            alert(
                "Điểm uy tín dưới 70. " +
                "Vui lòng chọn thanh toán trước bằng chuyển khoản."
            );
            return;
        }

        if (!hasAcceptedTerms) {
            setTermsModalOpen(true);
            return;
        }

        if (!canSubmit) return;

        try {
            setSubmitting(true);

            const payload = {
                // =================================
                // KHÁCH HÀNG
                // =================================

                customerId: user.authId,
                customerName: name,
                customerPhone: phone,

                // =================================
                // DỊCH VỤ / NHÀ CUNG CẤP
                // =================================

                providerId,
                serviceId,
                packageId,

                serviceName,
                packageName,
                serviceCategoryName,
                durationMinutes,

                // =================================
                // THỜI GIAN
                // =================================

                // Giữ nguyên nghiệp vụ hiện tại
                scheduledTime: new Date().toISOString(),

                // =================================
                // ĐỊA CHỈ THỰC HIỆN
                // =================================

                latitude: selectedLocation.latitude,
                longitude: selectedLocation.longitude,

                serviceAddress:
                    selectedLocation.serviceAddress,

                addressNote:
                    selectedLocation.addressNote || "",

                // =================================
                // GHI CHÚ DỊCH VỤ
                // =================================

                note: petNote,

                // =================================
                // GIÁ VÀ KHUYẾN MÃI
                // =================================

                basePrice: originalPrice,

                hasDiscount,

                discountScope: discountScope ?? null,
                discountType: discountType ?? null,

                discountValue: Number(
                    discountValue ?? 0
                ),

                discountAmount,

                finalPrice: totalFinal,
                extraFee: 0,
                totalPrice: totalFinal,

                // =================================
                // THANH TOÁN
                // =================================

                paymentMethod: payMethod,

                // =================================
                // XÁC NHẬN ĐIỀU KHOẢN
                // =================================

                termsAccepted: true,
                termsVersion: terms.version,
            };

            const result = await createBooking(payload);

            if (!result?.bookingId) {
                throw new Error(
                    "Booking Service chưa trả về mã đơn hợp lệ."
                );
            }

            setBookingResult(result);
            setSubmitted(true);

            // Xóa dữ liệu tạm sau khi tạo đơn thành công
            clearSavedLocation();
            clearSavedTerms();
        } catch (error) {
            console.error(
                "CREATE BOOKING ERROR:",
                error
            );

            const message =
                error?.response?.data?.message ||
                error?.response?.data?.detail ||
                error?.response?.data?.error ||
                error?.message ||
                "Không thể tạo đơn dịch vụ.";

            alert(message);
        } finally {
            setSubmitting(false);
        }
    };

    // =====================================================
    // MÀN HÌNH CHỜ NHÀ CUNG CẤP XÁC NHẬN
    // =====================================================

    if (submitted) {
        const details = [
            ["Khách hàng", name],
            ["Số điện thoại", phone],
            ["Email", email],
            ["Gói dịch vụ", packageName],

            [
                "Địa chỉ thực hiện",
                selectedLocation?.serviceAddress || "",
            ],

            selectedLocation?.addressNote
                ? [
                      "Hướng dẫn tìm nhà",
                      selectedLocation.addressNote,
                  ]
                : null,

            petNote ? ["Ghi chú", petNote] : null,

            ["Tổng tiền", formatMoney(totalFinal)],

            [
                "Trạng thái",
                "Chờ nhà cung cấp dịch vụ xác nhận",
            ],
        ].filter(Boolean);

        return (
            <div className="flex min-h-screen flex-col bg-[#F5EFEB]">
                {/* HEADER */}

                <div className="flex h-12 items-center border-b border-[#CBD9E6] bg-white px-4 sm:px-8">
                    <span className="text-xl font-black tracking-wider text-[#2F416D]">
                        Ocean
                    </span>

                    <span className="mx-2 text-[#CBD9E6]">
                        |
                    </span>

                    <span className="text-sm font-semibold text-[#587C8D]">
                        Đặt dịch vụ
                    </span>
                </div>

                {/* NỘI DUNG */}

                <div className="flex flex-1 justify-center px-4 pb-24 pt-6">
                    <div className="h-fit w-full max-w-lg space-y-4 rounded-xl border border-[#CBD9E6] bg-white p-5 text-center shadow-sm sm:p-8">
                        {/* ICON CHỜ */}

                        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-blue-400 bg-blue-50">
                            <Clock
                                size={36}
                                strokeWidth={2}
                                className="text-blue-400"
                            />
                        </div>

                        {/* TIÊU ĐỀ */}

                        <div>
                            <h2 className="text-xl font-black text-[#2F416D]">
                                Đang chờ xác nhận
                            </h2>

                            <p className="mt-2 text-xs leading-relaxed text-[#587C8D]">
                                Yêu cầu của bạn đã được gửi đến nhà cung cấp.
                                Họ sẽ xác nhận và liên hệ trong vòng{" "}
                                <strong>15 phút</strong>.
                            </p>
                        </div>

                        {/* CHI TIẾT ĐƠN */}

                        <div className="space-y-2 rounded-lg border border-[#CBD9E6] bg-[#F5EFEB] p-4 text-left text-xs">
                            {details.map(([label, value]) => (
                                <div
                                    key={label}
                                    className="flex justify-between gap-4"
                                >
                                    <span className="shrink-0 text-[#587C8D]">
                                        {label}
                                    </span>

                                    <span className="break-words text-right font-semibold text-[#2F416D]">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>

                        <p className="text-[10px] text-[#587C8D]">
                            Người thực hiện sẽ được hướng dẫn đến đúng vị trí
                            bạn đã xác nhận khi đặt dịch vụ.
                        </p>

                        {/* NÚT THAO TÁC */}

                        <div className="space-y-2">
                            {payMethod === "SEPAY" && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPaymentModalOpen(true)
                                    }
                                    className="w-full rounded-lg bg-red-500 py-3 text-sm font-bold text-white hover:bg-red-600"
                                >
                                    Thanh toán ngay
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() =>
                                    navigate(
                                        `/user/booking-detail/${bookingResult.bookingId}`
                                    )
                                }
                                className="w-full rounded-lg bg-[#2F416D] py-3 text-sm font-bold text-white hover:opacity-90"
                            >
                                Xem chi tiết đơn đặt
                            </button>
                        </div>
                    </div>
                </div>

                {/* MODAL THANH TOÁN */}

                <PaymentQrModal
                    open={paymentModalOpen}
                    bookingId={bookingResult?.bookingId}
                    onClose={() =>
                        setPaymentModalOpen(false)
                    }
                />
            </div>
        );
    }

    // =====================================================
    // GIAO DIỆN XÁC NHẬN ĐẶT DỊCH VỤ
    // =====================================================

    return (
        <div className="min-h-screen select-none bg-[#F5EFEB] pb-16 text-[#2F416D]">
            {/* =========================================
                HEADER
            ========================================= */}

            <div className="sticky top-0 z-30 border-b border-[#CBD9E6] bg-white shadow-sm">
                <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="rounded-full p-1.5 text-[#587C8D] hover:bg-[#F5EFEB]"
                        >
                            <ArrowLeft size={20} />
                        </button>

                        <span className="text-xl font-black tracking-wider text-[#2F416D]">
                            Ocean
                        </span>

                        <span className="text-[#CBD9E6]">
                            |
                        </span>

                        <span className="text-sm font-semibold text-[#587C8D]">
                            Xác nhận đặt dịch vụ
                        </span>
                    </div>

                    {/* CÁC BƯỚC ĐẶT DỊCH VỤ */}

                    <div className="hidden items-center text-[11px] font-semibold sm:flex">
                        {[
                            "Chọn dịch vụ",
                            "Xác nhận",
                            "Chờ duyệt",
                        ].map((step, index) => (
                            <div
                                key={step}
                                className="flex items-center"
                            >
                                <div className="flex items-center gap-1.5">
                                    <div
                                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-black ${
                                            index === 0
                                                ? "bg-[#587C8D] text-white"
                                                : index === 1
                                                  ? "bg-[#2F416D] text-white"
                                                  : "border border-[#CBD9E6] text-[#CBD9E6]"
                                        }`}
                                    >
                                        {index === 0
                                            ? <Check size={10} />
                                            : index + 1}
                                    </div>

                                    <span
                                        className={
                                            index === 1
                                                ? "text-[#2F416D]"
                                                : "text-[#587C8D]"
                                        }
                                    >
                                        {step}
                                    </span>
                                </div>

                                {index < 2 && (
                                    <div className="mx-2 h-px w-12 bg-[#CBD9E6]" />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <main className="mx-auto max-w-6xl space-y-2 px-4 pt-3">
                {/* =========================================
                    THÔNG TIN DỊCH VỤ
                ========================================= */}

                <section className="border border-[#CBD9E6] bg-white shadow-sm">
                    <div className="grid grid-cols-12 border-b border-[#F5EFEB] px-4 py-3 text-[11px] font-bold uppercase text-[#587C8D] sm:px-6">
                        <div className="col-span-8">
                            Dịch vụ
                        </div>

                        <div className="col-span-2 text-center">
                            Gói chọn
                        </div>

                        <div className="col-span-2 text-right">
                            Thành tiền
                        </div>
                    </div>

                    <div className="px-4 py-4 sm:px-6">
                        {/* NHÀ CUNG CẤP */}

                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#587C8D]">
                            <ShieldCheck
                                size={14}
                                className="text-[#2F416D]"
                            />

                            <span>{providerName}</span>

                            {hasDiscount && (
                                <span className="rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-600">
                                    Đang giảm giá
                                </span>
                            )}
                        </div>

                        {/* GÓI DỊCH VỤ */}

                        <div className="grid grid-cols-12 items-start gap-3 border-t border-[#F5EFEB] py-3">
                            <div className="col-span-8 flex items-start gap-3">
                                <img
                                    src={serviceImage}
                                    alt={serviceName || "Dịch vụ"}
                                    className="h-16 w-16 shrink-0 rounded border border-[#CBD9E6] object-cover"
                                />

                                <div className="min-w-0">
                                    <p className="line-clamp-3 text-xs font-semibold leading-snug text-[#2F416D]">
                                        {serviceName}
                                    </p>

                                    <p className="mt-1 text-[10px] text-[#587C8D]">
                                        Phân loại: {packageName}
                                    </p>
                                </div>
                            </div>

                            <div className="col-span-2 text-center">
                                <div className="rounded border border-[#CBD9E6] bg-[#F5EFEB] px-1 py-1 text-[10px] leading-relaxed">
                                    <strong>
                                        {packageName}
                                    </strong>

                                    {packageDescription && (
                                        <span className="text-[#587C8D]">
                                            {" - "}
                                            {packageDescription}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="col-span-2 text-right">
                                {hasDiscount && (
                                    <p className="text-[10px] text-gray-400 line-through">
                                        {formatMoney(originalPrice)}
                                    </p>
                                )}

                                <strong className="text-sm text-red-500">
                                    {formatMoney(totalFinal)}
                                </strong>
                            </div>
                        </div>

                        {/* LỜI NHẮN */}

                        <div className="flex items-center justify-end gap-2 border-t border-[#F5EFEB] pt-4">
                            <PenLine
                                size={13}
                                className="text-[#587C8D]"
                            />

                            <span className="text-[11px] text-[#587C8D]">
                                Lời nhắn:
                            </span>

                            <input
                                type="text"
                                value={petNote}
                                onChange={(event) =>
                                    setPetNote(event.target.value)
                                }
                                placeholder="Nhắn gửi cho nhà cung cấp (không bắt buộc)"
                                className="max-w-xs flex-1 rounded border border-[#CBD9E6] px-2.5 py-1.5 text-xs text-[#2F416D] outline-none focus:border-[#2F416D]"
                            />
                        </div>
                    </div>
                </section>

                {/* =========================================
                    THÔNG TIN LIÊN HỆ
                ========================================= */}

                <section className="border border-[#CBD9E6] bg-white shadow-sm">
                    <div className="border-b border-[#F5EFEB] px-6 py-4">
                        <h3 className="text-sm font-bold text-[#2F416D]">
                            Thông tin liên hệ
                        </h3>

                        <p className="mt-0.5 text-[10px] text-[#587C8D]">
                            Thông tin tài khoản được điền tự động từ hệ thống.
                        </p>
                    </div>

                    <div className="space-y-2.5 px-6 py-4 text-xs">
                        {[
                            ["Họ và tên:", name],
                            ["Số điện thoại:", phone],
                            ["Email:", email],
                        ].map(([label, value]) => (
                            <div
                                key={label}
                                className="flex items-center gap-2"
                            >
                                <span className="w-28 shrink-0 font-medium text-[#587C8D]">
                                    {label}
                                </span>

                                <span className="break-all font-semibold text-[#2F416D]">
                                    {value}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="px-6 pb-4">
                        <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[10px] text-amber-700">
                            Vui lòng xác nhận chính xác địa chỉ thực hiện dịch vụ.
                            Người thực hiện sẽ đến vị trí bạn đã chọn trên bản đồ.
                        </p>
                    </div>
                </section>

                {/* =========================================
                    ĐỊA CHỈ THỰC HIỆN DỊCH VỤ
                ========================================= */}

                <section className="border border-[#CBD9E6] bg-white shadow-sm">
                    <div className="flex items-center justify-between border-b border-[#F5EFEB] px-6 py-4">
                        <div className="flex items-center gap-2">
                            <MapPin
                                size={17}
                                className="text-[#2F416D]"
                            />

                            <h3 className="text-sm font-bold text-[#2F416D]">
                                Địa chỉ thực hiện dịch vụ
                            </h3>
                        </div>

                        {hasValidLocation && (
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                                <Check size={13} />
                                Đã xác nhận
                            </span>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                            {hasValidLocation ? (
                                <>
                                    <p className="text-xs font-semibold leading-relaxed text-[#2F416D]">
                                        {selectedLocation.serviceAddress}
                                    </p>

                                    {selectedLocation.addressNote && (
                                        <p className="mt-1 text-[11px] text-[#587C8D]">
                                            Hướng dẫn:{" "}
                                            {selectedLocation.addressNote}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <>
                                    <p className="text-xs font-semibold text-[#2F416D]">
                                        {locationRestored
                                            ? "Chưa xác nhận địa chỉ"
                                            : "Đang kiểm tra địa chỉ đã lưu..."}
                                    </p>

                                    <p className="mt-1 text-[11px] text-[#587C8D]">
                                        Bản đồ sẽ ưu tiên vị trí GPS hiện tại.
                                        Bạn có thể chọn địa chỉ khác.
                                    </p>
                                </>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() =>
                                setLocationModalOpen(true)
                            }
                            disabled={!locationRestored}
                            className="shrink-0 rounded-lg border border-[#2F416D] px-4 py-2.5 text-xs font-bold text-[#2F416D] transition hover:bg-[#F5EFEB] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            <MapPin
                                size={14}
                                className="mr-1 inline"
                            />

                            {hasValidLocation
                                ? "Thay đổi địa chỉ"
                                : "Chọn trên bản đồ"}
                        </button>
                    </div>
                </section>

                {/* =========================================
                    THÔNG BÁO LỖI
                ========================================= */}

                {bookingError && (
                    <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                        {bookingError}
                    </div>
                )}

                {reputationLoading && (
                    <div className="border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-semibold text-blue-700">
                        Đang kiểm tra điểm uy tín...
                    </div>
                )}

                {/* =========================================
                    PHƯƠNG THỨC THANH TOÁN
                ========================================= */}

                <section className="border border-[#CBD9E6] bg-white shadow-sm">
                    <div className="border-b border-[#F5EFEB] px-6 py-4">
                        <h3 className="text-sm font-bold text-[#2F416D]">
                            Phương thức thanh toán
                        </h3>
                    </div>

                    <div className="flex flex-wrap gap-2 px-6 py-4">
                        {PAYMENT_METHODS.map((method) => {
                            const Icon = method.icon;

                            const disabled =
                                method.id === "CASH" &&
                                !isCodAllowed;

                            const selected =
                                payMethod === method.id &&
                                !disabled;

                            return (
                                <button
                                    key={method.id}
                                    type="button"
                                    title={method.desc}
                                    disabled={disabled}
                                    onClick={() => {
                                        if (!disabled) {
                                            setPayMethod(method.id);
                                        }
                                    }}
                                    className={`flex items-center gap-2 rounded border px-4 py-2.5 text-xs font-semibold transition-all ${
                                        disabled
                                            ? "cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400 opacity-40"
                                            : selected
                                              ? "border-red-500 bg-red-50 text-red-500"
                                              : "border-[#CBD9E6] text-[#587C8D] hover:border-[#587C8D]"
                                    }`}
                                >
                                    <Icon size={14} />

                                    {method.label}

                                    {selected && (
                                        <Check
                                            size={11}
                                            className="text-red-500"
                                        />
                                    )}
                                </button>
                            );
                        })}

                        {!isCodAllowed && (
                            <p className="w-full rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-700">
                                Điểm uy tín hiện tại của bạn là{" "}
                                <strong>
                                    {reputation?.reputationScore ?? "--"}/100
                                </strong>
                                . Bạn cần ít nhất 70 điểm để sử dụng thanh toán
                                khi hoàn thành.
                            </p>
                        )}
                    </div>
                </section>

                {/* =========================================
                    KHÓA TẠO ĐƠN
                ========================================= */}

                {isBookingBlocked && (
                    <div className="border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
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

                {/* =========================================
                    TỔNG KẾT VÀ XÁC NHẬN
                ========================================= */}

                <section className="border border-[#CBD9E6] bg-white shadow-sm">
                    <div className="space-y-3 px-6 py-5">
                        {/* ĐIỀU KHOẢN ĐẶT DỊCH VỤ */}

                        <button
                            type="button"
                            onClick={() =>
                                setTermsModalOpen(true)
                            }
                            className="flex w-full items-start gap-2.5 rounded-lg p-2 text-left transition hover:bg-[#F5EFEB]"
                            aria-label="Đọc và đồng ý với điều khoản đặt dịch vụ"
                        >
                            {/* DẤU TICK */}

                            <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                                    agreed
                                        ? "border-[#2F416D] bg-[#2F416D] text-white"
                                        : "border-[#9CAFC1] bg-white"
                                }`}
                            >
                                {agreed && (
                                    <Check
                                        size={12}
                                        strokeWidth={3}
                                    />
                                )}
                            </span>

                            {/* NỘI DUNG */}

                            <span className="text-[11px] leading-relaxed text-[#587C8D]">
                                {agreed
                                    ? "Đã đồng ý với "
                                    : "Tôi đã đọc và đồng ý với "}

                                <span className="font-semibold text-[#2F416D] underline underline-offset-2">
                                    Điều khoản đặt dịch vụ
                                </span>{" "}
                                của Ocean.

                                {!agreed && (
                                    <span className="mt-0.5 block text-[10px] text-[#8A98A9]">
                                        Nhấn để xem nội dung và xác nhận sau khi đọc hết.
                                    </span>
                                )}
                            </span>
                        </button>

                        {termsError && (
                            <p className="text-[11px] text-red-600">
                                {termsError}
                            </p>
                        )}

                        {/* TỔNG TIỀN VÀ NÚT GỬI YÊU CẦU */}

                        <div className="flex flex-col items-start justify-between gap-4 border-t border-[#F5EFEB] pt-3 sm:flex-row sm:items-center">
                            <div className="space-y-2 text-xs text-[#587C8D]">
                                <div className="flex justify-between gap-8">
                                    <span>
                                        Giá dịch vụ:
                                    </span>

                                    <strong className="text-[#2F416D]">
                                        {formatMoney(originalPrice)}
                                    </strong>
                                </div>

                                {hasDiscount && (
                                    <div className="flex justify-between gap-8 font-medium text-red-500">
                                        <span>
                                            Ưu đãi từ nhà cung cấp:
                                        </span>

                                        <span>
                                            -{formatMoney(discountAmount)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-baseline justify-between gap-8">
                                    <span>
                                        Tổng thanh toán:
                                    </span>

                                    <strong className="text-2xl font-black text-red-500">
                                        {formatMoney(totalFinal)}
                                    </strong>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                                className="whitespace-nowrap rounded bg-red-500 px-8 py-3.5 text-sm font-bold text-white shadow-sm transition-all hover:bg-red-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:px-12"
                            >
                                {submitting
                                    ? "Đang gửi yêu cầu..."
                                    : `Gửi yêu cầu (${formatMoney(totalFinal)})`}
                            </button>
                        </div>

                        {!hasValidLocation && locationRestored && (
                            <p className="text-right text-[11px] text-amber-700">
                                Bạn cần xác nhận địa chỉ trên bản đồ trước khi đặt.
                            </p>
                        )}

                        {/* THÔNG TIN BẢO MẬT */}

                        <div className="flex items-center justify-end gap-1.5 text-[10px] text-[#587C8D]">
                            <ShieldCheck size={11} />

                            <span>
                                Thông tin được bảo vệ bởi Ocean
                            </span>
                        </div>
                    </div>
                </section>
            </main>

            {/* =========================================
                MODAL ĐIỀU KHOẢN
            ========================================= */}

            <BookingTermsModal
                open={termsModalOpen}
                terms={terms}
                loading={termsLoading}
                error={termsError}
                accepted={agreed}
                onClose={() =>
                    setTermsModalOpen(false)
                }
                onAgree={handleAgreeTerms}
            />

            {/* =========================================
                MODAL BẢN ĐỒ
            ========================================= */}

            <BookingLocationModal
                open={locationModalOpen}
                initialLocation={selectedLocation}
                onClose={() =>
                    setLocationModalOpen(false)
                }
                onConfirm={handleConfirmLocation}
            />
        </div>
    );
}
