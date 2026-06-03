import {
    AlertCircle,
    Coins,
    FolderPlus,
    Home,
    Image as ImageIcon,
    Layers,
    Lock,
    Pencil,
    Plus,
    Tag,
    Trash2,
    UploadCloud,
    Wrench,
    X
} from "lucide-react";
import { useState } from "react";

// Dữ liệu mẫu ban đầu cho các Loại gói dịch vụ (Categories)
const initialCategories = [
    { id: "cat-1", name: "Chăm sóc nhà cửa", icon: Home },
    { id: "cat-2", name: "Sửa chữa gia đình", icon: Wrench },
    { id: "cat-3", name: "Làm nail", icon: Lock },
];

// Dữ liệu mẫu ban đầu cho các Gói dịch vụ (Packages) kèm ảnh đại diện và ảnh mô tả chi tiết
const initialPackages = [
    {
        id: "01",
        image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400",
        // Mảng các ảnh mô tả chi tiết kèm theo dịch vụ
        subImages: [
            "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=150",
            "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=150"
        ],
        name: "Vệ sinh căn hộ cơ bản",
        categoryId: "cat-1",
        price: 350000,
        status: "Đang hoạt động",
        description: "Quét dọn, lau chùi hút bụi cơ bản cho các phòng khách, phòng ngủ căn hộ."
    },
    {
        id: "02",
        image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400",
        subImages: [
            "https://images.unsplash.com/photo-1497366216548-37526070297c?w=150"
        ],
        name: "Tổng vệ sinh sau xây dựng",
        categoryId: "cat-1",
        price: 850000,
        status: "Đang hoạt động",
        description: "Vệ sinh chuyên sâu tẩy sạch sơn mài, xi măng bám sàn và hút sạch bụi bẩn thô."
    },
    {
        id: "03",
        image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400",
        subImages: [
            "https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?w=150"
        ],
        name: "Vệ sinh máy lạnh",
        categoryId: "cat-1",
        price: 180000,
        status: "Tạm dừng",
        description: "Bảo dưỡng xịt rửa lưới lọc, thông ống nước ngưng điều hòa treo tường."
    },
    {
        id: "04",
        image: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=400",
        subImages: [
            "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=150"
        ],
        name: "Sửa điện nước tại nhà",
        categoryId: "cat-2",
        price: 250000,
        status: "Đang hoạt động",
        description: "Khắc phục nhanh sự cố rò rỉ nước, chập mạch điện hoặc hỏng thiết bị vệ sinh."
    },
    {
        id: "05",
        image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400",
        subImages: [
            "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?w=150"
        ],
        name: "Sơn gel cơ bản",
        categoryId: "cat-3",
        price: 120000,
        status: "Đã khóa",
        description: "Nhặt da chăm sóc móng chuẩn quy trình và sơn gel màu sắc tùy chọn."
    },
];

export default function ServicePackages() {
    // --- States Quản lý Dữ liệu ---
    const [categories, setCategories] = useState(initialCategories);
    const [packages, setPackages] = useState(initialPackages);
    const [selectedCategoryId, setSelectedCategoryId] = useState("all");

    // --- States Điều khiển Đóng/Mở Form ẩn ---
    const [showCatForm, setShowCatForm] = useState(false);
    const [packageFormMode, setPackageFormMode] = useState(null); // null, 'add', hoặc 'edit'

    // --- States Lưu trữ dữ liệu Form tạm thời ---
    const [newCatName, setNewCatName] = useState("");
    const [currentPackage, setCurrentPackage] = useState({
        id: "", image: "", subImages: [], name: "", categoryId: "", price: "", status: "Đang hoạt động", description: ""
    });

    // --- Hành động xử lý Loại gói ---
    const handleAddCategory = (e) => {
        e.preventDefault();
        if (!newCatName.trim()) return;
        const newCat = {
            id: `cat-${Date.now()}`,
            name: newCatName,
            icon: Layers
        };
        setCategories([...categories, newCat]);
        setNewCatName("");
        setShowCatForm(false);
    };

    // --- Hành động xử lý Gói dịch vụ ---
    const openAddPackageForm = () => {
        setCurrentPackage({
            id: "",
            image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400", // Gán ảnh mặc định tạm thời
            subImages: [
                "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=150",
                "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=150"
            ],
            name: "",
            categoryId: selectedCategoryId !== "all" ? selectedCategoryId : categories[0]?.id || "",
            price: "",
            status: "Đang hoạt động",
            description: ""
        });
        setPackageFormMode("add");
    };

    const openEditPackageForm = (pkg) => {
        setCurrentPackage({ ...pkg });
        setPackageFormMode("edit");
    };

    const handleSavePackage = (e) => {
        e.preventDefault();
        if (!currentPackage.name || !currentPackage.price || !currentPackage.categoryId) {
            alert("Vui lòng điền đầy đủ thông tin bắt buộc!");
            return;
        }

        if (packageFormMode === "add") {
            const newPkg = {
                ...currentPackage,
                id: String(packages.length + 1).padStart(2, "0"),
                price: Number(currentPackage.price)
            };
            setPackages([...packages, newPkg]);
        } else if (packageFormMode === "edit") {
            setPackages(packages.map(p => p.id === currentPackage.id ? { ...currentPackage, price: Number(currentPackage.price) } : p));
        }
        setPackageFormMode(null);
    };

    const handleDeletePackage = (id) => {
        if (window.confirm("Bạn có chắc chắn muốn xóa gói dịch vụ này không?")) {
            setPackages(packages.filter(p => p.id !== id));
        }
    };

    // Lọc danh sách gói hiển thị dựa trên Thanh điều hướng loại gói dịch vụ
    const filteredPackages = selectedCategoryId === "all"
        ? packages
        : packages.filter(p => p.categoryId === selectedCategoryId);

    return (
        <div className="space-y-4 max-w-7xl mx-auto p-2 select-none animate-in fade-in duration-300">

            {/* TIÊU ĐỀ TRANG CHÍNH (COMPACT HEADER) */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#CBD9E6]/40 pb-3">
                <div>
                    <h1 className="text-xl font-black text-[#2F416D] uppercase tracking-tight">
                        Quản lý gói dịch vụ
                    </h1>
                    <p className="text-xs text-[#587C8D] font-bold mt-0.5">
                        Phân loại cấu hình, thiết lập bảng giá chi tiết các danh mục dịch vụ cung cấp.
                    </p>
                </div>

                {/* CẶP NÚT THAO TÁC NHANH */}
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowCatForm(!showCatForm)}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky bg-white text-navy text-xs font-semibold hover:bg-beige/40 transition shadow-sm"
                    >
                        <FolderPlus size={14} />
                        Thêm loại gói
                    </button>
                    <button
                        onClick={openAddPackageForm}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2F416D] text-white text-xs font-semibold hover:bg-[#587C8D] transition shadow-sm"
                    >
                        <Plus size={14} />
                        Thêm gói dịch vụ
                    </button>
                </div>
            </div>

            {/* FORM ẨN 1: THÊM LOẠI GÓI DỊCH VỤ MỚI */}
            {showCatForm && (
                <div className="bg-[#F5EFEB]/30 border border-sky/70 rounded-xl p-3 animate-fadeIn">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xs font-semibold text-navy flex items-center gap-2">
                            <Layers size={14} /> Tạo loại danh mục dịch vụ mới
                        </h3>
                        <button onClick={() => setShowCatForm(false)} className="text-teal hover:text-navy">
                            <X size={14} />
                        </button>
                    </div>
                    <form onSubmit={handleAddCategory} className="flex gap-2 max-w-sm">
                        <input
                            type="text"
                            placeholder="Ví dụ: Vệ sinh công nghiệp, Sửa điện lạnh..."
                            value={newCatName}
                            onChange={(e) => setNewCatName(e.target.value)}
                            className="flex-1 h-8 px-3 rounded-lg border border-sky bg-white text-xs outline-none focus:border-navy font-medium"
                        />
                        <button type="submit" className="px-3 h-8 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-[#587C8D] transition">
                            Xác nhận tạo
                        </button>
                    </form>
                </div>
            )}

            {/* FORM ẨN 2: THÊM HOẶC CẬP NHẬT GÓI DỊCH VỤ (CARD TRƯỢT DỌC) */}
            {packageFormMode && (
                <section className="bg-white border-2 border-navy/40 rounded-xl p-4 shadow-sm animate-fadeIn space-y-3">
                    <div className="flex items-center justify-between border-b border-sky/40 pb-2">
                        <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-navy/10 text-navy flex items-center justify-center">
                                <Tag size={13} />
                            </div>
                            <h2 className="text-xs font-semibold text-navy">
                                {packageFormMode === "add" ? "Thêm gói dịch vụ mới vào hệ thống" : `Cập nhật cấu hình gói [Mã: ${currentPackage.id}]`}
                            </h2>
                        </div>
                        <button onClick={() => setPackageFormMode(null)} className="text-teal hover:text-navy p-1 rounded-lg hover:bg-[#F5EFEB]">
                            <X size={14} />
                        </button>
                    </div>

                    <form onSubmit={handleSavePackage} className="grid grid-cols-12 gap-4">
                        {/* Cột trái upload hình ảnh đại diện và mô tả */}
                        <div className="col-span-12 md:col-span-4 space-y-3">
                            <div>
                                <label className="text-[10px] font-black text-navy uppercase tracking-wider block mb-1">Ảnh đại diện chính</label>
                                <div className="h-24 rounded-xl border-2 border-dashed border-sky bg-[#F5EFEB]/20 flex flex-col items-center justify-center text-center p-1.5 cursor-pointer hover:bg-beige/30 transition">
                                    <UploadCloud size={20} className="text-teal" />
                                    <span className="text-[10px] font-bold text-navy mt-1">Tải ảnh đại diện</span>
                                </div>
                            </div>

                            {/* Ảnh mô tả chi tiết đi kèm trong Form */}
                            <div>
                                <label className="text-[10px] font-black text-navy uppercase tracking-wider block mb-1">Ảnh mô tả phụ đi kèm</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {currentPackage.subImages && currentPackage.subImages.map((sub, idx) => (
                                        <div key={idx} className="aspect-video rounded-lg overflow-hidden border border-sky bg-slate-100 relative group">
                                            <img src={sub} alt="Sub description" className="w-full h-full object-cover" />
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const updatedSub = currentPackage.subImages.filter((_, subIdx) => subIdx !== idx);
                                                    setCurrentPackage({ ...currentPackage, subImages: updatedSub });
                                                }}
                                                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>
                                    ))}
                                    <div className="aspect-video rounded-lg border-2 border-dashed border-sky/80 flex items-center justify-center cursor-pointer bg-slate-50 hover:bg-slate-100">
                                        <Plus size={14} className="text-[#587C8D]" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Cột phải nhập liệu thông số chi tiết */}
                        <div className="col-span-12 md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-navy">Tên gói dịch vụ <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    placeholder="Nhập tên mô tả ngắn gói"
                                    value={currentPackage.name}
                                    onChange={(e) => setCurrentPackage({...currentPackage, name: e.target.value})}
                                    className="mt-1 w-full h-8 px-2.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] font-bold text-navy">Thuộc loại dịch vụ <span className="text-red-500">*</span></label>
                                <select
                                    value={currentPackage.categoryId}
                                    onChange={(e) => setCurrentPackage({...currentPackage, categoryId: e.target.value})}
                                    className="mt-1 w-full h-8 px-2.5 rounded-lg border border-sky bg-white text-xs font-bold text-navy outline-none focus:border-navy"
                                >
                                    <option value="">-- Chọn danh mục --</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>

                            <div>
                                <label className="text-[11px] font-bold text-navy">Giá bán cấu hình (VNĐ) <span className="text-red-500">*</span></label>
                                <input
                                    type="number"
                                    placeholder="Ví dụ: 250000"
                                    value={currentPackage.price}
                                    onChange={(e) => setCurrentPackage({...currentPackage, price: e.target.value})}
                                    className="mt-1 w-full h-8 px-2.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                />
                            </div>

                            <div>
                                <label className="text-[11px] font-bold text-navy">Trạng thái phát hành <span className="text-red-500">*</span></label>
                                <select
                                    value={currentPackage.status}
                                    onChange={(e) => setCurrentPackage({...currentPackage, status: e.target.value})}
                                    className="mt-1 w-full h-8 px-2.5 rounded-lg border border-sky bg-white text-xs font-bold text-navy outline-none focus:border-navy"
                                >
                                    <option value="Đang hoạt động">Đang hoạt động</option>
                                    <option value="Tạm dừng">Tạm dừng</option>
                                    <option value="Đã khóa">Đã khóa</option>
                                </select>
                            </div>

                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Mô tả tóm tắt nội dung thực hiện</label>
                                <textarea
                                    rows="2"
                                    placeholder="Ghi chú tóm tắt quy trình xử lý công việc cho khách hàng xem..."
                                    value={currentPackage.description}
                                    onChange={(e) => setCurrentPackage({...currentPackage, description: e.target.value})}
                                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none resize-none focus:border-navy"
                                />
                            </div>

                            <div className="sm:col-span-2 flex justify-end gap-2 pt-2 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setPackageFormMode(null)}
                                    className="px-3 h-8 rounded-lg border border-sky text-teal text-xs font-semibold hover:bg-beige/45 transition"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 h-8 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-[#587C8D] transition shadow-sm"
                                >
                                    Lưu cấu hình
                                </button>
                            </div>
                        </div>
                    </form>
                </section>
            )}

            {/* THANH ĐIỀU HƯỚNG PHÂN LOẠI GÓI DỊCH VỤ (TABS NAVIGATION) */}
            <div className="flex items-center gap-1.5 border-b border-sky/40 pb-2 overflow-x-auto scrollbar-none">
                <button
                    onClick={() => setSelectedCategoryId("all")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 flex items-center gap-1 ${
                        selectedCategoryId === "all"
                            ? "bg-navy text-white font-bold shadow-sm"
                            : "bg-white text-teal border border-sky hover:bg-[#F5EFEB]"
                    }`}
                >
                    <Layers size={12} />
                    Tất cả phân loại ({packages.length})
                </button>

                {categories.map((cat) => {
                    const CatIcon = cat.icon || Tag;
                    const count = packages.filter(p => p.categoryId === cat.id).length;
                    return (
                        <button
                            key={cat.id}
                            onClick={() => setSelectedCategoryId(cat.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 flex items-center gap-1 ${
                                selectedCategoryId === cat.id
                                    ? "bg-navy text-white font-bold shadow-sm"
                                    : "bg-white text-teal border border-sky hover:bg-[#F5EFEB]"
                            }`}
                        >
                            <CatIcon size={12} />
                            {cat.name} ({count})
                        </button>
                    );
                })}
            </div>

            {/* DANH SÁCH HIỂN THỊ DẠNG THẺ TAGS (ĐÃ SỬA THÀNH GRID 4 CỘT) */}
            {filteredPackages.length === 0 ? (
                <div className="bg-white rounded-xl border border-sky p-10 text-center text-teal shadow-sm">
                    <AlertCircle size={28} className="mx-auto text-sky mb-2" />
                    <p className="text-xs font-semibold text-navy">Chưa có gói dịch vụ nào thuộc phân loại này.</p>
                    <button onClick={openAddPackageForm} className="mt-2 text-xs text-navy font-bold underline hover:text-teal">
                        Tạo gói mới ngay
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {filteredPackages.map((item) => {
                        const boundCategory = categories.find(c => c.id === item.categoryId);
                        return (
                            <div
                                key={item.id}
                                className="bg-white border border-sky rounded-xl p-3 flex flex-col justify-between hover:border-teal hover:shadow transition-all duration-300 relative group"
                            >
                                <div className="space-y-2.5">

                                    {/* 1. Ảnh thumbnail & Tag trạng thái phát hành (Co tỷ lệ nhỏ hơn chút) */}
                                    <div className="relative h-28 w-full rounded-lg overflow-hidden bg-slate-50 border border-sky/35">
                                        <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-500" />
                                        <div className="absolute top-1.5 right-1.5">
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border shadow-sm ${
                                                item.status === "Đang hoạt động"
                                                    ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                                                    : item.status === "Tạm dừng"
                                                    ? "bg-orange-50 text-orange-500 border-orange-200"
                                                    : "bg-red-50 text-red-500 border-red-200"
                                            }`}>
                                                {item.status}
                                            </span>
                                        </div>
                                        <div className="absolute bottom-1.5 left-1.5 bg-black/60 backdrop-blur-xs px-1.5 py-0.2 rounded text-[8px] font-bold text-white uppercase tracking-wider">
                                            Mã: {item.id}
                                        </div>
                                    </div>

                                    {/* 2. HIỂN THỊ HÌNH ẢNH MÔ TẢ PHỤ KÈM THEO GÓI DỊCH VỤ */}
                                    {item.subImages && item.subImages.length > 0 && (
                                        <div className="space-y-1">
                                            <div className="flex items-center gap-1 text-[8px] font-black text-[#587C8D] uppercase tracking-wider">
                                                <ImageIcon size={10} />
                                                <span>Hình ảnh mô tả chi tiết:</span>
                                            </div>
                                            <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                                                {item.subImages.map((subImg, idx) => (
                                                    <div key={idx} className="w-14 h-10 rounded overflow-hidden border border-sky bg-slate-50 shrink-0">
                                                        <img src={subImg} alt={`Mô tả ${idx + 1}`} className="w-full h-full object-cover hover:scale-105 transition-transform" />
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* 3. Nội dung thông tin của gói */}
                                    <div className="space-y-1">
                                        <span className="text-[9px] font-semibold text-teal bg-[#F5EFEB] px-1.5 py-0.2 rounded flex items-center gap-1 w-max">
                                            {boundCategory ? boundCategory.name : "Độc lập"}
                                        </span>
                                        <h3 className="text-xs font-semibold text-navy leading-tight line-clamp-1 group-hover:text-teal transition-colors">
                                            {item.name}
                                        </h3>
                                        <p className="text-[10px] text-slate-400 font-medium line-clamp-2 leading-tight">
                                            {item.description || "Chưa có mô tả chi tiết quy trình cho cấu hình gói dịch vụ này."}
                                        </p>
                                    </div>
                                </div>

                                {/* Khung chân thẻ: Định giá & các nút bấm sửa xóa */}
                                <div className="mt-3 pt-2.5 border-t border-sky/30 flex items-center justify-between gap-1">
                                    <div className="space-y-0.5">
                                        <span className="text-[8px] text-slate-400 font-bold uppercase tracking-wider block">Giá niêm yết</span>
                                        <span className="text-xs font-semibold text-red-500 flex items-center gap-0.5">
                                            <Coins size={10} />
                                            {item.price.toLocaleString("vi-VN")}đ
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1">
                                        <button
                                            onClick={() => openEditPackageForm(item)}
                                            className="w-7 h-7 rounded-lg border border-sky text-navy flex items-center justify-center hover:bg-[#F5EFEB] transition"
                                            title="Sửa thông tin"
                                        >
                                            <Pencil size={12} />
                                        </button>
                                        <button
                                            onClick={() => handleDeletePackage(item.id)}
                                            className="w-7 h-7 rounded-lg border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50 transition"
                                            title="Xóa gói"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
