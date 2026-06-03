import {
    AlertCircle,
    Clock,
    Package,
    Search
} from "lucide-react";
import { useState } from "react";

// Dữ liệu giả lập chi tiết các gói dịch vụ nhà cung cấp
const initialPackages = [
    {
        id: "PCK-01",
        name: "Vệ sinh căn hộ cơ bản",
        price: 350000,
        status: "active", // active hoặc paused
        duration: "2.5 - 3 giờ",
        description: "Gói quét dọn, lau chùi hút bụi cơ bản cho các không gian phòng khách, phòng ngủ và nhà vệ sinh căn hộ chung cư.",
        image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=500&auto=format&fit=crop&q=60",
        equipment: ["Máy hút bụi cầm tay", "Nước lau sàn chuyên dụng", "Khăn lau Microfiber chống xước"],
        steps: [
            "Thu gom rác nổi và phân loại tại chỗ.",
            "Hút bụi toàn diện thảm, ghế sofa và ngóc ngách sàn nhà.",
            "Lau ẩm sàn bằng hóa chất sinh học thân thiện.",
            "Vệ sinh bồn rửa, gương và toilet."
        ]
    },
    {
        id: "PCK-02",
        name: "Sửa điện nước gấp",
        price: 250000,
        status: "active",
        duration: "1 - 2 giờ",
        description: "Khắc phục khẩn cấp các sự cố rò rỉ đường ống, chập cháy bảng điện, hỏng vòi nước, thiết bị vệ sinh tại nhà.",
        image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format&fit=crop&q=60",
        equipment: ["Đồng hồ đo vạn năng", "Kìm cắt chuyên dụng", "Máy hàn nhiệt PPR", "Băng keo chống rò rỉ"],
        steps: [
            "Khảo sát nguồn điện/nước đầu vào để tìm điểm xung đột.",
            "Ngắt nguồn tổng cục bộ để bảo đảm an toàn thi công.",
            "Tiến hành thay mới thiết bị hỏng hóc hoặc vá nối ống rò rỉ.",
            "Mở thử nghiệm kiểm tra áp lực và đóng báo cáo bàn giao."
        ]
    },
    {
        id: "PCK-03",
        name: "Bảo dưỡng điều hòa định kỳ",
        price: 180000,
        status: "paused",
        duration: "1 - 1.5 giờ",
        description: "Xịt rửa tấm lọc, thông tắc máng xả nước ngưng, đo áp suất gas đầu vào và vệ sinh dàn nóng lạnh chuyên sâu.",
        image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format&fit=crop&q=60",
        equipment: ["Bạt che hứng nước rửa chuyên dụng", "Máy bơm áp lực xịt rửa dàn lạnh", "Đồng hồ nạp gas sạc bổ sung"],
        steps: [
            "Chạy thử máy để kiểm tra độ lạnh và tiếng ồn quạt dàn lạnh.",
            "Ngắt nguồn, bọc bạt chuyên dụng bao quanh hốc dàn lạnh.",
            "Dùng vòi áp lực vệ sinh tấm lưới lọc và cánh quạt.",
            "Kiểm tra áp suất gas cục nóng và vệ sinh cánh tản nhiệt."
        ]
    }
];

export default function StaffPackages() {
    const [packages] = useState(initialPackages);
    const [selectedPackage, setSelectedPackage] = useState(initialPackages[0]);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState("all"); // all, active, paused

    // Bộ lọc dữ liệu theo từ khóa tìm kiếm và trạng thái lọc
    const filteredPackages = packages.filter((pkg) => {
        const matchesSearch =
            pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            pkg.id.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus =
            statusFilter === "all" ||
            (statusFilter === "active" && pkg.status === "active") ||
            (statusFilter === "paused" && pkg.status === "paused");
        return matchesSearch && matchesStatus;
    });

    return (
        <div className="h-[calc(100vh-112px)] bg-beige flex flex-col overflow-hidden select-none">

            {/* PHẦN ĐẦU TRANG (CỐ ĐỊNH PHÙ HỢP LAYOUT CO GỌN PADDING) */}
            <div className="w-full bg-white border-b border-sky shrink-0 shadow-sm z-30 rounded-lg">
                <div className="max-w-7xl mx-auto px-4 py-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        {/* Tiêu đề trang */}
                        <div className="flex items-center gap-2.5">
                            <div>
                                <h1 className="text-sm font-black text-navy uppercase tracking-tight">Gói dịch vụ</h1>
                                <p className="text-[10px] text-teal font-bold mt-0.5">Quản lý định giá và quy trình triển khai dịch vụ</p>
                            </div>
                        </div>

                        {/* Thanh tìm kiếm nhanh */}
                        <div className="relative w-full sm:w-64">
                            <input
                                type="text"
                                placeholder="Tìm kiếm gói dịch vụ..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-beige/50 border border-sky rounded-lg py-1 pl-8 pr-3 text-[11px] text-navy outline-none focus:border-navy transition-colors"
                            />
                            <Search size={12} className="absolute left-2.5 top-2 text-teal" />
                        </div>

                    </div>

                    {/* THANH ĐIỀU HƯỚNG BỘ LỌC TRẠNG THÁI (NÚT BẤM KHOA HỌC) */}
                    <div className="flex items-center gap-1.5 mt-2.5 border-t border-slate-100 pt-2">
                        {[
                            { id: "all", label: "Tất cả gói" },
                            { id: "active", label: "Đang hoạt động" },
                            { id: "paused", label: "Đang tạm dừng" }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => {
                                    setStatusFilter(tab.id);
                                    // Tự động chọn phần tử đầu của danh sách lọc mới nếu có
                                    const nextFiltered = packages.filter(p => {
                                        const matchS = tab.id === "all" || p.status === tab.id;
                                        return p.name.toLowerCase().includes(searchQuery.toLowerCase()) && matchS;
                                    });
                                    if (nextFiltered.length > 0) setSelectedPackage(nextFiltered[0]);
                                    else setSelectedPackage(null);
                                }}
                                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all duration-200 shrink-0 border ${
                                    statusFilter === tab.id
                                    ? "bg-navy text-white border-navy shadow-sm"
                                    : "bg-white text-teal border-sky hover:bg-beige"
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                </div>
            </div>

            {/* THÂN TRANG CHIA HAI CỘT ĐỘC LẬP CHỐNG CUỘN TOÀN VIEWPORT */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-3 flex flex-col lg:flex-row gap-2 overflow-hidden">

                {/* CỘT TRÁI (DANH SÁCH GÓI DỊCH VỤ - TỰ CUỘN DỌC) */}
                <div className="flex-1 overflow-y-auto pr-1 space-y-2 h-full pb-4 scrollbar-thin">
                    {filteredPackages.length === 0 ? (
                        <div className="bg-white rounded-xl border border-sky p-8 text-center text-teal shadow-sm">
                            <div className="p-2.5 bg-beige rounded-full w-10 h-10 flex items-center justify-center mx-auto mb-2">
                                <Package size={20} className="text-navy" />
                            </div>
                            <h3 className="font-extrabold text-xs text-navy mb-0.5">Không tìm thấy gói dịch vụ</h3>
                            <p className="text-[10px]">Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm khác.</p>
                        </div>
                    ) : (
                        filteredPackages.map((pkg) => (
                            <div
                                key={pkg.id}
                                onClick={() => setSelectedPackage(pkg)}
                                className={`bg-white border rounded-xl p-3 cursor-pointer transition-all duration-300 flex items-center justify-between ${
                                    selectedPackage?.id === pkg.id
                                    ? "border-navy ring-2 ring-navy/10 shadow-sm bg-beige/15"
                                    : "border-sky shadow-sm hover:border-teal hover:shadow-sm"
                                }`}
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-sky bg-slate-50 shrink-0">
                                        <img src={pkg.image} alt={pkg.name} className="w-full h-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                        <span className="text-[9px] font-black text-navy bg-sky/35 px-1 py-0.2 rounded uppercase">
                                            {pkg.id}
                                        </span>
                                        <h3 className="font-extrabold text-xs text-navy mt-0.5 truncate pr-2">{pkg.name}</h3>
                                        <p className="text-[10px] text-teal font-semibold mt-0.5 flex items-center gap-1">
                                            <Clock size={11} /> {pkg.duration}
                                        </p>
                                    </div>
                                </div>

                                <div className="text-right shrink-0 pl-2">
                                    <span className="text-xs font-black text-red-500 block">{pkg.price.toLocaleString('vi-VN')}đ</span>
                                    <span className={`text-[8px] font-black px-1.5 py-0.2 rounded-full border inline-block mt-1 ${
                                        pkg.status === "active"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : "bg-orange-50 text-orange-700 border-orange-200"
                                    }`}>
                                        {pkg.status === "active" ? "Hoạt động" : "Tạm dừng"}
                                    </span>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* CỘT PHẢI (CHI TIẾT GÓI ĐANG CHỌN - ĐỨNG IM CỐ ĐỊNH, CUỘN NỘI BỘ) */}
                <div className="w-full lg:w-[350px] shrink-0 h-full flex flex-col bg-white rounded-xl border border-sky shadow-sm overflow-hidden mb-4 lg:mb-0">
                    {selectedPackage ? (
                        <div className="flex flex-col h-full overflow-hidden">

                            {/* Banner hình ảnh gói dịch vụ ở đỉnh pane */}
                            <div className="relative h-24 w-full bg-slate-100 shrink-0 border-b border-slate-100">
                                <img src={selectedPackage.image} alt={selectedPackage.name} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                                <span className="absolute bottom-2 left-2 text-[10px] font-black text-white bg-navy px-1.5 py-0.2 rounded">
                                   CleanHome
                                </span>
                            </div>

                            {/* Khung cuộn nội dung chi tiết */}
                            <div className="flex-1 overflow-y-auto p-3 space-y-3.5 scrollbar-thin">
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-[9px] font-black text-teal uppercase tracking-wider">{selectedPackage.id}</span>
                                        <span className={`text-[8px] font-black px-1.5 py-0.2 rounded-md border ${
                                            selectedPackage.status === "active"
                                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                            : "bg-orange-50 text-orange-700 border-orange-200"
                                        }`}>
                                            {selectedPackage.status === "active" ? "Đang hoạt động" : "Đang tạm dừng"}
                                        </span>
                                    </div>
                                    <h2 className="text-xs sm:text-sm font-black text-navy mt-1 leading-tight">{selectedPackage.name}</h2>
                                    <p className="text-[10px] text-teal/80 font-semibold leading-relaxed mt-1.5 bg-[#F5EFEB]/40 p-2 rounded-lg border border-sky/20">
                                        "{selectedPackage.description}"
                                    </p>
                                </div>

                                {/* Thông số cơ bản: Giá & Thời gian */}
                                <div className="grid grid-cols-2 gap-2 bg-beige/30 p-2 rounded-lg border border-sky/30 text-[10px] font-bold text-slate-700">
                                    <div className="space-y-0.5">
                                        <span className="text-slate-400 font-semibold block text-[8px] uppercase">Giá niêm yết</span>
                                        <span className="text-red-500 font-black text-xs flex items-center gap-0.5">
                                          {selectedPackage.price.toLocaleString('vi-VN')}đ
                                        </span>
                                    </div>
                                    <div className="space-y-0.5">
                                        <span className="text-slate-400 font-semibold block text-[8px] uppercase">Thời lượng dự tính</span>
                                        <span className="text-navy font-black text-xs flex items-center gap-0.5">
                                          {selectedPackage.duration}
                                        </span>
                                    </div>
                                </div>

                                {/* Dụng cụ & Thiết bị mang theo */}
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-1 text-[9px] font-bold text-teal uppercase">

                                        <span>Trang thiết bị bàn giao kèm theo:</span>
                                    </div>
                                    <ul className="text-[10px] font-medium text-slate-600 space-y-1 pl-1">
                                        {selectedPackage.equipment.map((eq, idx) => (
                                            <li key={idx} className="flex items-center gap-1.5">
                                                <span className="w-1 h-1 bg-teal rounded-full shrink-0"></span>
                                                <span>{eq}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {/* Quy trình thực hiện tiêu chuẩn */}
                                <div className="space-y-2">
                                    <div className="flex items-center gap-1 text-[9px] font-bold text-teal uppercase tracking-wider">

                                        <span>Quy trình:</span>
                                    </div>
                                    <div className="space-y-2 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#CBD9E6]/30">
                                        {selectedPackage.steps.map((step, idx) => (
                                            <div key={idx} className="flex gap-2.5 relative items-start">
                                                <div className="w-4.5 h-4.5 rounded-full bg-navy text-white text-[8px] font-black flex items-center justify-center shrink-0 z-10">
                                                    {idx + 1}
                                                </div>
                                                <p className="text-[9.5px] font-medium text-slate-500 leading-tight pt-0.5">{step}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                            </div>
                        </div>
                    ) : (
                        <div className="h-full flex flex-col items-center justify-center text-center p-4 text-teal">
                            <div className="p-2 bg-beige rounded-full w-8 h-8 flex items-center justify-center mx-auto mb-1.5">
                                <AlertCircle size={14} className="text-navy" />
                            </div>
                            <h4 className="font-bold text-[10px] text-navy uppercase tracking-wider mb-0.5">Chọn gói dịch vụ</h4>
                            <p className="text-[9px] leading-relaxed max-w-[180px]">Nhấp chọn một gói dịch vụ từ danh sách bên trái để kiểm tra chi tiết cấu hình và quy trình.</p>
                        </div>
                    )}
                </div>

            </main>

        </div>
    );
}
