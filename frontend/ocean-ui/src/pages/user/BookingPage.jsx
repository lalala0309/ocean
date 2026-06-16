import {
    ArrowLeft,
    Calendar,
    Check,
    ChevronDown,
    Clock,
    CreditCard,
    PenLine,
    ShieldCheck,
    Smartphone,
    Tag,
    Wallet
} from "lucide-react";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const TINH = ["Cần Thơ", "Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "An Giang"];
const QUAN = { "Cần Thơ": ["Ninh Kiều", "Bình Thủy", "Cái Răng", "Ô Môn"], "Hồ Chí Minh": ["Quận 1", "Quận 3", "Bình Thạnh", "Gò Vấp"], "Hà Nội": ["Hoàn Kiếm", "Đống Đa", "Ba Đình", "Cầu Giấy"], "Đà Nẵng": ["Hải Châu", "Sơn Trà", "Ngũ Hành Sơn"], "An Giang": ["Long Xuyên", "Châu Đốc"] };
const PHUONG = { "Ninh Kiều": ["Phường An Hòa", "Phường An Lạc", "Phường An Nghiệp", "Phường Cái Khế"], "Bình Thủy": ["Phường Bình Thủy", "Phường Long Hòa", "Phường Trà An"] };

const PAYMENT_METHODS = [
    { id: "cod", label: "Thanh toán khi hoàn thành", icon: Wallet, desc: "Trả tiền mặt sau khi groomer hoàn tất" },
    { id: "momo", label: "Ví MoMo", icon: Smartphone, desc: "Thanh toán qua ví điện tử MoMo" },
    { id: "bank", label: "Chuyển khoản ngân hàng", icon: CreditCard, desc: "ATM / Internet Banking / QR Code" },
];

const VOUCHERS = [
    { code: "PETCARE10", label: "Giảm 10%", discount: 0.1 },
    { code: "FREESHIP", label: "Miễn phí di chuyển", discount: 0.05 },
];

const Select = ({ value, onChange, options, placeholder }) => (
    <div className="relative">
        <select
            value={value}
            onChange={e => onChange(e.target.value)}
            className="w-full appearance-none px-3 py-2.5 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] cursor-pointer"
        >
            <option value="">{placeholder}</option>
            {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#587C8D] pointer-events-none" />
    </div>
);

export default function BookingPage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { service, selectedOpt, bookingDate, bookingTime, note, finalPrice } = state || {};
    const selectedOption = service?.options?.find(o => o.id === selectedOpt);

    const priceNum = parseInt((finalPrice || "0").replace(/\D/g, ""));

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [tinh, setTinh] = useState("");
    const [quan, setQuan] = useState("");
    const [phuong, setPhuong] = useState("");
    const [streetDetail, setStreetDetail] = useState("");
    const [payMethod, setPayMethod] = useState("cod");
    const [voucher, setVoucher] = useState("");
    const [appliedVoucher, setAppliedVoucher] = useState(null);
    const [voucherError, setVoucherError] = useState("");
    const [petNote, setPetNote] = useState(note || "");
    const [agreed, setAgreed] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [showVoucherList, setShowVoucherList] = useState(false);

    const discount = appliedVoucher ? Math.round(priceNum * appliedVoucher.discount) : 0;
    const totalFinal = priceNum - discount;

    const handleApplyVoucher = () => {
        const found = VOUCHERS.find(v => v.code === voucher.trim().toUpperCase());
        if (found) { setAppliedVoucher(found); setVoucherError(""); }
        else setVoucherError("Mã không hợp lệ hoặc đã hết hạn");
    };

    const canSubmit = name && phone && tinh && quan && streetDetail && agreed;

    const handleSubmit = () => { if (canSubmit) setSubmitted(true); };

    if (submitted) return (
        <div className="min-h-screen bg-[#F5EFEB] flex flex-col">
            <div className="bg-white border-b border-[#CBD9E6] h-12 flex items-center px-8">
                <span className="text-[#2F416D] font-black text-xl tracking-wider">Ocean</span>
                <span className="text-[#CBD9E6] mx-2 text-sm">|</span>
                <span className="font-semibold text-sm text-[#587C8D]">Đặt lịch thành công</span>
            </div>
            <div className="flex-1 flex items-center justify-center px-4">
                <div className="bg-white rounded-sm border border-[#CBD9E6] p-10 max-w-lg w-full text-center space-y-5 shadow-sm">
                    <div className="w-20 h-20 rounded-full bg-[#eaf6f0] border-2 border-green-500 flex items-center justify-center mx-auto">
                        <Check size={36} className="text-green-500" strokeWidth={2.5} />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-[#2F416D]">Đặt lịch thành công!</h2>
                        <p className="text-xs text-[#587C8D] mt-1.5 leading-relaxed">
                            PetCare sẽ liên hệ xác nhận trong vòng <strong>15 phút</strong>. Cảm ơn bạn đã tin tưởng!
                        </p>
                    </div>
                    <div className="bg-[#F5EFEB] rounded-sm p-4 text-xs text-left space-y-2 border border-[#CBD9E6]">
                        {[
                            ["Khách hàng", name],
                            ["Số điện thoại", phone],
                            ["Địa chỉ", `${streetDetail}, ${phuong || quan}, ${tinh}`],
                            ["Ngày hẹn", bookingDate || "—"],
                            ["Giờ hẹn", bookingTime || "—"],
                            ["Gói dịch vụ", selectedOption?.name],
                            ["Tổng tiền", totalFinal.toLocaleString("vi-VN") + "đ"],
                        ].map(([k, v]) => (
                            <div key={k} className="flex justify-between gap-4">
                                <span className="text-[#587C8D] shrink-0">{k}</span>
                                <span className="font-semibold text-[#2F416D] text-right">{v}</span>
                            </div>
                        ))}
                    </div>
                    <button onClick={() => navigate("/")} className="w-full py-3 bg-[#2F416D] text-white font-bold text-sm rounded-sm hover:bg-[#2F416D]/90 transition-all">
                        Về trang chủ
                    </button>
                </div>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#F5EFEB] text-[#2F416D] pb-16 select-none">

            {/* HEADER */}
            <div className="bg-white border-b border-[#CBD9E6] sticky top-0 z-30 shadow-sm">
                <div className="max-w-5xl mx-auto h-14 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button onClick={() => navigate(-1)} className="p-1.5 hover:bg-[#F5EFEB] rounded-full text-[#587C8D]">
                            <ArrowLeft size={20} />
                        </button>
                        <span className="text-[#2F416D] font-black text-xl tracking-wider">Ocean</span>
                        <span className="text-[#CBD9E6]">|</span>
                        <span className="font-semibold text-sm text-[#587C8D]">Thanh toán</span>
                    </div>

                    {/* STEP BAR */}
                    <div className="hidden sm:flex items-center gap-0 text-[11px] font-semibold">
                        {["Chọn dịch vụ", "Thanh toán", "Hoàn tất"].map((s, i) => (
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

            <main className="max-w-5xl mx-auto px-4 pt-5 space-y-3">

                {/* ĐỊA CHỈ NHẬN DỊCH VỤ */}
                {/* <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-4 border-b border-[#F5EFEB] flex items-center gap-2">
                        <MapPin size={16} className="text-red-500 shrink-0" />
                        <h3 className="text-sm font-bold text-[#2F416D]">Địa chỉ nhận dịch vụ</h3>
                    </div>
                    <div className="px-6 py-5 space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-[#587C8D] uppercase">Họ và tên *</label>
                                <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Nguyễn Văn A"
                                    className="w-full px-3 py-2.5 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6]" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-[#587C8D] uppercase">Số điện thoại *</label>
                                <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="0901 234 567"
                                    className="w-full px-3 py-2.5 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6]" />
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-[#587C8D] uppercase">Tỉnh / Thành phố *</label>
                                <Select value={tinh} onChange={v => { setTinh(v); setQuan(""); setPhuong(""); }} options={TINH} placeholder="Chọn tỉnh/thành" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-[#587C8D] uppercase">Quận / Huyện *</label>
                                <Select value={quan} onChange={v => { setQuan(v); setPhuong(""); }} options={tinh ? (QUAN[tinh] || []) : []} placeholder="Chọn quận/huyện" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[11px] font-bold text-[#587C8D] uppercase">Phường / Xã</label>
                                <Select value={phuong} onChange={setPhuong} options={quan ? (PHUONG[quan] || []) : []} placeholder="Chọn phường/xã" />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <label className="text-[11px] font-bold text-[#587C8D] uppercase">Địa chỉ cụ thể *</label>
                            <input type="text" value={streetDetail} onChange={e => setStreetDetail(e.target.value)} placeholder="Số nhà, tên đường..."
                                className="w-full px-3 py-2.5 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6]" />
                        </div>
                    </div>
                </div> */}

                {/* SẢN PHẨM ĐẶT LỊCH */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    {/* Header cột */}
                    <div className="px-6 py-3 border-b border-[#F5EFEB] grid grid-cols-12 text-[11px] font-bold text-[#587C8D] uppercase">
                        <div className="col-span-6">Dịch vụ</div>
                        <div className="col-span-2 text-center">Thời gian</div>
                        <div className="col-span-2 text-center">Gói chọn</div>
                        <div className="col-span-2 text-right">Thành tiền</div>
                    </div>

                    {/* Row dịch vụ */}
                    <div className="px-6 py-5">
                        <div className="flex items-start gap-2 mb-1 text-xs font-semibold text-[#587C8D]">
                            <ShieldCheck size={13} className="text-[#2F416D] mt-0.5" />
                            <span>{service?.provider?.name}</span>
                        </div>
                        <div className="grid grid-cols-12 items-start gap-3 py-3 border-t border-[#F5EFEB]">
                            <div className="col-span-6 flex gap-3 items-start">
                                <img src={service?.image} alt="" className="w-16 h-16 rounded-sm object-cover border border-[#CBD9E6] shrink-0" />
                                <div className="space-y-1">
                                    <p className="text-xs font-semibold text-[#2F416D] leading-snug line-clamp-3">{service?.title}</p>
                                    <span className="text-[10px] text-[#587C8D]">Phân loại: {selectedOption?.name?.split(" - ")[0]}</span>
                                </div>
                            </div>
                            <div className="col-span-2 text-center space-y-1">
                                <div className="text-xs font-semibold text-[#2F416D] flex items-center justify-center gap-1">
                                    <Calendar size={11} className="text-[#587C8D]" /> {bookingDate || "—"}
                                </div>
                                <div className="text-xs text-[#587C8D] flex items-center justify-center gap-1">
                                    <Clock size={11} /> {bookingTime || "—"}
                                </div>
                            </div>
                            <div className="col-span-2 text-center">
                                <span className="text-[10px] text-[#587C8D] bg-[#F5EFEB] px-2 py-0.5 rounded-sm border border-[#CBD9E6] inline-block leading-relaxed text-center">
                                    {selectedOption?.name?.split(" - ")[0]}
                                </span>
                            </div>
                            <div className="col-span-2 text-right">
                                <span className="text-sm font-bold text-red-500">{finalPrice}</span>
                            </div>
                        </div>

                        {/* Ghi chú cho shop */}
                        <div className="border-t border-[#F5EFEB] pt-4 flex items-center gap-2 justify-end">
                            <PenLine size={13} className="text-[#587C8D]" />
                            <span className="text-[11px] text-[#587C8D]">Lời nhắn:</span>
                            <input
                                type="text"
                                value={petNote}
                                onChange={e => setPetNote(e.target.value)}
                                placeholder="Nhắn gửi cho PetCare (không bắt buộc)"
                                className="flex-1 max-w-xs px-2.5 py-1.5 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6]"
                            />
                        </div>
                    </div>
                </div>

                {/* VOUCHER */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-4 flex items-center gap-3">
                        <Tag size={15} className="text-red-500 shrink-0" />
                        <span className="text-sm font-bold text-[#2F416D]">Mã giảm giá của Shop</span>
                        <div className="flex-1" />
                        {!appliedVoucher ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={voucher}
                                    onChange={e => { setVoucher(e.target.value); setVoucherError(""); }}
                                    placeholder="Nhập mã giảm giá"
                                    className="w-44 px-2.5 py-2 bg-white border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6]"
                                />
                                <button onClick={handleApplyVoucher} className="px-4 py-2 border border-[#2F416D] text-[#2F416D] text-xs font-bold rounded-sm hover:bg-[#F5EFEB] transition-all">
                                    Áp dụng
                                </button>
                                <button onClick={() => setShowVoucherList(!showVoucherList)} className="text-xs text-red-500 font-semibold hover:underline">
                                    Chọn mã
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-green-600 font-semibold">✓ {appliedVoucher.label}</span>
                                <button onClick={() => { setAppliedVoucher(null); setVoucher(""); }} className="text-[10px] text-[#587C8D] underline hover:text-red-500">Bỏ</button>
                            </div>
                        )}
                    </div>
                    {voucherError && <p className="px-6 pb-3 text-[10px] text-red-500">{voucherError}</p>}
                    {showVoucherList && !appliedVoucher && (
                        <div className="px-6 pb-4 space-y-2">
                            {VOUCHERS.map(v => (
                                <div key={v.code} onClick={() => { setVoucher(v.code); setShowVoucherList(false); }}
                                    className="flex items-center justify-between p-3 border border-dashed border-red-300 rounded-sm cursor-pointer hover:bg-red-50 transition-all">
                                    <div>
                                        <span className="text-xs font-bold text-red-500">{v.code}</span>
                                        <span className="text-[10px] text-[#587C8D] ml-2">{v.label}</span>
                                    </div>
                                    <span className="text-[10px] text-[#2F416D] font-semibold">Dùng ngay</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* PHƯƠNG THỨC THANH TOÁN */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-4 border-b border-[#F5EFEB]">
                        <h3 className="text-sm font-bold text-[#2F416D]">Phương thức thanh toán</h3>
                    </div>
                    <div className="px-6 py-4 flex flex-wrap gap-2">
                        {PAYMENT_METHODS.map(m => {
                            const Icon = m.icon;
                            return (
                                <button key={m.id} onClick={() => setPayMethod(m.id)}
                                    className={`flex items-center gap-2 px-4 py-2.5 border rounded-sm text-xs font-semibold transition-all ${payMethod === m.id ? "border-red-500 text-red-500 bg-red-50" : "border-[#CBD9E6] text-[#587C8D] hover:border-[#587C8D]"}`}>
                                    <Icon size={14} />
                                    {m.label}
                                    {payMethod === m.id && <Check size={11} className="text-red-500" />}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* TỔNG KẾT & XÁC NHẬN */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-5 space-y-3">
                        {/* Cam kết */}
                        <label className="flex items-start gap-2.5 cursor-pointer" onClick={() => setAgreed(!agreed)}>
                            <div className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 mt-0.5 transition-all ${agreed ? "bg-red-500 border-red-500 text-white" : "border-[#CBD9E6] bg-white"}`}>
                                {agreed && <Check size={9} strokeWidth={4} />}
                            </div>
                            <span className="text-[11px] text-[#587C8D] leading-relaxed">
                                Tôi đồng ý với <span className="text-red-500 cursor-pointer">Điều khoản dịch vụ</span> và <span className="text-red-500 cursor-pointer">Chính sách bảo hành</span> của PetCare.
                            </span>
                        </label>

                        <div className="border-t border-[#F5EFEB] pt-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            {/* Tổng tiền */}
                            <div className="text-xs text-[#587C8D] space-y-1">
                                <div className="flex gap-6">
                                    <span>Tổng tiền dịch vụ:</span>
                                    <span className="text-[#2F416D] font-semibold">{priceNum.toLocaleString("vi-VN")}đ</span>
                                </div>
                                {appliedVoucher && (
                                    <div className="flex gap-6 text-green-600">
                                        <span>Giảm giá ({appliedVoucher.label}):</span>
                                        <span>-{discount.toLocaleString("vi-VN")}đ</span>
                                    </div>
                                )}
                                <div className="flex gap-6 items-baseline">
                                    <span>Tổng thanh toán:</span>
                                    <span className="text-2xl font-black text-red-500">{totalFinal.toLocaleString("vi-VN")}đ</span>
                                </div>
                            </div>

                            {/* Nút xác nhận */}
                            <button
                                onClick={handleSubmit}
                                disabled={!canSubmit}
                                className="px-12 py-3.5 bg-red-500 hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-sm transition-all shadow-sm active:scale-[0.98] whitespace-nowrap"
                            >
                                Đặt lịch ({totalFinal.toLocaleString("vi-VN")}đ)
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
