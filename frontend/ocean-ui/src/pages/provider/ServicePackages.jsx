import {
    AlertCircle, ArrowLeft, Coins,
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

const initialCategories = [
    { id: "cat-1", name: "Chăm sóc nhà cửa", icon: Home, description: "Các dịch vụ vệ sinh, dọn dẹp và chăm sóc không gian sống tại nhà." },
    { id: "cat-2", name: "Sửa chữa gia đình", icon: Wrench, description: "Sửa chữa điện nước, nội thất và các thiết bị gia dụng hỏng hóc." },
    { id: "cat-3", name: "Làm nail", icon: Lock, description: "Chăm sóc móng tay, móng chân và các dịch vụ làm đẹp liên quan." },
];

const initialPackages = [
    {
        id: "01",
        image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=400",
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
        subImages: ["https://images.unsplash.com/photo-1497366216548-37526070297c?w=150"],
        name: "Tổng vệ sinh sau xây dựng",
        categoryId: "cat-1",
        price: 850000,
        status: "Đang hoạt động",
        description: "Vệ sinh chuyên sâu tẩy sạch sơn mài, xi măng bám sàn và hút sạch bụi bẩn thô."
    },
    {
        id: "03",
        image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400",
        subImages: ["https://images.unsplash.com/photo-1517646287270-a5a9ca602e5c?w=150"],
        name: "Vệ sinh máy lạnh",
        categoryId: "cat-1",
        price: 180000,
        status: "Tạm dừng",
        description: "Bảo dưỡng xịt rửa lưới lọc, thông ống nước ngưng điều hòa treo tường."
    },
    {
        id: "04",
        image: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?w=400",
        subImages: ["https://images.unsplash.com/photo-1504148455328-c376907d081c?w=150"],
        name: "Sửa điện nước tại nhà",
        categoryId: "cat-2",
        price: 250000,
        status: "Đang hoạt động",
        description: "Khắc phục nhanh sự cố rò rỉ nước, chập mạch điện hoặc hỏng thiết bị vệ sinh."
    },
    {
        id: "05",
        image: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=400",
        subImages: ["https://images.unsplash.com/photo-1519014816548-bf5fe059798b?w=150"],
        name: "Sơn gel cơ bản",
        categoryId: "cat-3",
        price: 120000,
        status: "Đã khóa",
        description: "Nhặt da chăm sóc móng chuẩn quy trình và sơn gel màu sắc tùy chọn."
    },
];

// ─── 1. View: Quản lý Loại gói dịch vụ (Bố cục 2 cột cố định, List dòng) ───
function CategoryView({ categories, setCategories, packages, onBack }) {
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ name: "", description: "" });

    const handleResetToAdd = () => {
        setForm({ name: "", description: "" });
        setIsEditing(false);
        setEditingId(null);
    };

    const handleEditClick = (cat) => {
        setForm({ name: cat.name, description: cat.description });
        setIsEditing(true);
        setEditingId(cat.id);
    };

    const handleSave = (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;

        if (isEditing) {
            setCategories(categories.map(c =>
                c.id === editingId ? { ...c, name: form.name, description: form.description } : c
            ));
        } else {
            setCategories([...categories, {
                id: `cat-${Date.now()}`,
                name: form.name,
                description: form.description,
                icon: Layers
            }]);
        }
        handleResetToAdd();
    };

    return (
        <div className="space-y-4 max-w-7xl mx-auto p-2 select-none animate-in fade-in duration-300">

            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#CBD9E6]/40 pb-3">
                <div className="flex items-center gap-3">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky bg-white text-navy text-xs font-semibold hover:bg-[#F5EFEB] transition"
                    >
                        <ArrowLeft size={13} />
                        Quay lại
                    </button>
                    <div>
                        <h1 className="text-xl font-black text-[#2F416D] uppercase tracking-tight">
                            Loại gói dịch vụ
                        </h1>
                        <p className="text-xs text-[#587C8D] font-bold mt-0.5">
                            Quản lý danh mục phân loại theo cấu trúc 2 cột cố định.
                        </p>
                    </div>
                </div>
                <button
                    onClick={handleResetToAdd}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2F416D] text-white text-xs font-semibold hover:bg-[#587C8D] transition shadow-sm"
                >
                    <Plus size={14} />
                    Thêm mới (Reset form)
                </button>
            </div>

            {/* LAYOUT 2 CỘT CỐ ĐỊNH */}
            <div className="grid grid-cols-12 gap-5 items-start">

                {/* CỘT TRÁI: FORM THÊM / CHỈNH SỬA (LUÔN HIỂN THỊ) */}
                <div className="col-span-12 lg:col-span-4 bg-white border-2 border-[#2F416D]/30 rounded-xl p-4 shadow-sm space-y-3 sticky top-4">
                    <div className="flex items-center justify-between border-b border-sky/40 pb-2">
                        <h3 className="text-xs font-bold text-navy flex items-center gap-2 uppercase tracking-wider">
                            <Layers size={14} />
                            {isEditing ? "Cập nhật loại dịch vụ" : "Tạo loại dịch vụ mới"}
                        </h3>
                        {isEditing && (
                            <button
                                type="button"
                                onClick={handleResetToAdd}
                                className="text-xs font-bold text-red-500 hover:underline"
                            >
                                Hủy sửa
                            </button>
                        )}
                    </div>
                    <form onSubmit={handleSave} className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Tên loại dịch vụ <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                placeholder="Ví dụ: Sửa chữa gia đình, Làm nail..."
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Mô tả chi tiết
                            </label>
                            <textarea
                                rows="4"
                                placeholder="Nhập mô tả tóm tắt..."
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none resize-none focus:border-navy"
                            />
                        </div>
                        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                            <button
                                type="button"
                                onClick={handleResetToAdd}
                                className="px-3 h-8 rounded-lg border border-sky text-teal text-xs font-semibold hover:bg-[#F5EFEB] transition"
                            >
                                Làm mới form
                            </button>
                            <button
                                type="submit"
                                className="px-4 h-8 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-[#587C8D] transition shadow-sm"
                            >
                                {isEditing ? "Lưu chỉnh sửa" : "Tạo mới ngay"}
                            </button>
                        </div>
                    </form>
                </div>

                {/* CỘT PHẢI: DANH SÁCH LOẠI DỊCH VỤ DẠNG DÒNG (LIST DẠNG BẢNG - TỰ CO GIÃN CHIỀU CAO THEO NỘI DUNG) */}
                <div className="col-span-12 lg:col-span-8 bg-white border border-sky/70 rounded-xl overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse table-fixed">
                            <thead>
                                <tr className="bg-slate-50 border-b border-sky text-[11px] font-bold text-navy uppercase tracking-wider">
                                    <th className="py-3 px-4 w-14 text-center">Icon</th>
                                    <th className="py-3 px-4 w-1/4">Tên loại dịch vụ</th>
                                    <th className="py-3 px-4">Mô tả chi tiết</th>
                                    <th className="py-3 px-4 w-20 text-center">Số gói</th>
                                    <th className="py-3 px-4 w-24 text-center">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-sky/40 text-xs font-medium text-[#2F416D]">
                                {categories.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" className="py-8 text-center text-slate-400 font-semibold">
                                            Không có dữ liệu loại dịch vụ nào hiển thị.
                                        </td>
                                    </tr>
                                ) : (
                                    categories.map((cat) => {
                                        const CatIcon = cat.icon || Tag;
                                        const count = packages.filter(p => p.categoryId === cat.id).length;
                                        const isCurrentSelected = editingId === cat.id;

                                        return (
                                            <tr
                                                key={cat.id}
                                                className={`hover:bg-slate-50/60 transition align-top ${
                                                    isCurrentSelected ? "bg-amber-50/40 font-semibold text-amber-900" : ""
                                                }`}
                                            >
                                                <td className="py-3 px-4 text-center">
                                                    <div className={`w-7 h-7 mx-auto rounded-lg flex items-center justify-center ${isCurrentSelected ? 'bg-amber-100 text-amber-700' : 'bg-navy/5 text-navy'}`}>
                                                        <CatIcon size={14} />
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 font-bold break-words pr-2">
                                                    {cat.name}
                                                </td>
                                                {/* Ô này tự động co giãn dòng theo nội dung, ngắt chữ thông minh không dùng cố định line-clamp */}
                                                <td className="py-3 px-4 text-slate-400 font-normal whitespace-pre-wrap break-words leading-relaxed">
                                                    {cat.description || "---"}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <span className="bg-[#F5EFEB] text-teal px-2 py-0.5 rounded-full text-[10px] font-bold inline-block">
                                                        {count}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button
                                                            onClick={() => handleEditClick(cat)}
                                                            className={`w-7 h-7 rounded-md border flex items-center justify-center transition-all ${
                                                                isCurrentSelected ? 'bg-amber-400 text-white border-amber-400' : 'border-sky hover:bg-[#F5EFEB] text-navy'
                                                            }`}
                                                            title="Sửa bản ghi này"
                                                        >
                                                            <Pencil size={12} />
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                if (window.confirm(`Xóa loại dịch vụ "${cat.name}"?`)) {
                                                                    setCategories(categories.filter(c => c.id !== cat.id));
                                                                    if (editingId === cat.id) handleResetToAdd();
                                                                }
                                                            }}
                                                            className="w-7 h-7 rounded-md border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50 transition"
                                                            title="Xóa danh mục"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

            </div>
        </div>
    );
}

// ─── 2. View: Quản lý Gói dịch vụ (Ẩn hoàn toàn danh sách khi bật Form) ──────
function PackageView({ categories, packages, setPackages, onGoToCategory }) {
    const [selectedCategoryId, setSelectedCategoryId] = useState("all");
    const [packageFormMode, setPackageFormMode] = useState(null); // 'add' | 'edit' | null
    const [currentPackage, setCurrentPackage] = useState({
        id: "", image: "", subImages: [], name: "", categoryId: "", price: "", status: "Đang hoạt động", description: ""
    });

    const openAddPackageForm = () => {
        setCurrentPackage({
            id: "",
            image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400",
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
            alert("Vui lòng nhập đầy đủ các trường thông tin bắt buộc!");
            return;
        }
        if (packageFormMode === "add") {
            setPackages([...packages, {
                ...currentPackage,
                id: String(packages.length + 1).padStart(2, "0"),
                price: Number(currentPackage.price)
            }]);
        } else {
            setPackages(packages.map(p =>
                p.id === currentPackage.id ? { ...currentPackage, price: Number(currentPackage.price) } : p
            ));
        }
        setPackageFormMode(null);
    };

    const handleDeletePackage = (id) => {
        if (window.confirm("Bạn có chắc chắn muốn xóa gói dịch vụ này?")) {
            setPackages(packages.filter(p => p.id !== id));
        }
    };

    const filteredPackages = selectedCategoryId === "all"
        ? packages
        : packages.filter(p => p.categoryId === selectedCategoryId);

    return (
        <div className="space-y-4 max-w-7xl mx-auto p-2 select-none animate-in fade-in duration-300">

            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#CBD9E6]/40 pb-3">
                <div>
                    <h1 className="text-xl font-black text-[#2F416D] uppercase tracking-tight">
                        Quản lý gói dịch vụ
                    </h1>
                    <p className="text-xs text-[#587C8D] font-bold mt-0.5">
                        {packageFormMode ? "Màn hình nhập liệu chi tiết gói dịch vụ riêng biệt." : "Mặc định hiển thị danh sách các gói sản phẩm và bộ lọc dịch vụ."}
                    </p>
                </div>

                {/* Chỉ hiển thị các nút thao tác chung ở danh sách mặc định */}
                {!packageFormMode && (
                    <div className="flex items-center gap-2">
                        <button
                            onClick={onGoToCategory}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-sky bg-white text-navy text-xs font-semibold hover:bg-[#F5EFEB] transition shadow-sm"
                        >
                            <FolderPlus size={14} />
                            Cấu hình Loại gói dịch vụ
                        </button>
                        <button
                            onClick={openAddPackageForm}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#2F416D] text-white text-xs font-semibold hover:bg-[#587C8D] transition shadow-sm"
                        >
                            <Plus size={14} />
                            Thêm gói mới
                        </button>
                    </div>
                )}
            </div>

            {/* CHẾ ĐỘ FORM ĐANG BẬT -> HIỂN THỊ CHIẾM TOÀN BỘ NỘI DUNG LÀM VIỆC (ẨN HOÀN TOÀN DANH SÁCH) */}
            {packageFormMode ? (
                <section className="bg-white border-2 border-navy/40 rounded-xl p-5 shadow-md animate-in slide-in-from-bottom duration-200 space-y-4">
                    <div className="flex items-center justify-between border-b border-sky/40 pb-3">
                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-navy/10 text-navy flex items-center justify-center">
                                <Tag size={15} />
                            </div>
                            <h2 className="text-sm font-black text-navy uppercase tracking-wider">
                                {packageFormMode === "add" ? "Form tạo mới gói dịch vụ" : `Form chỉnh sửa gói dịch vụ [Mã: ${currentPackage.id}]`}
                            </h2>
                        </div>
                        <button
                            type="button"
                            onClick={() => setPackageFormMode(null)}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
                        >
                            <X size={13} />
                            Thoát & Quay lại danh sách
                        </button>
                    </div>

                    <form onSubmit={handleSavePackage} className="grid grid-cols-12 gap-5">
                        <div className="col-span-12 md:col-span-4 space-y-4">
                            <div>
                                <label className="text-[10px] font-black text-navy uppercase tracking-wider block mb-1">Ảnh đại diện chính</label>
                                <div className="h-32 rounded-xl border-2 border-dashed border-sky bg-[#F5EFEB]/20 flex flex-col items-center justify-center text-center p-3 cursor-pointer hover:bg-beige/30 transition">
                                    <UploadCloud size={24} className="text-teal" />
                                    <span className="text-xs font-bold text-navy mt-1">Thay đổi ảnh đại diện</span>
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-black text-navy uppercase tracking-wider block mb-1">Ảnh phụ đính kèm</label>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {currentPackage.subImages && currentPackage.subImages.map((sub, idx) => (
                                        <div key={idx} className="aspect-video rounded-lg overflow-hidden border border-sky bg-slate-100 relative group">
                                            <img src={sub} alt="Sub" className="w-full h-full object-cover" />
                                            <button
                                                type="button"
                                                onClick={() => setCurrentPackage({
                                                    ...currentPackage,
                                                    subImages: currentPackage.subImages.filter((_, i) => i !== idx)
                                                })}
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

                        <div className="col-span-12 md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="text-[11px] font-bold text-navy">Tên gói dịch vụ <span className="text-red-500">*</span></label>
                                <input
                                    type="text"
                                    placeholder="Nhập tên gói dịch vụ..."
                                    value={currentPackage.name}
                                    onChange={(e) => setCurrentPackage({ ...currentPackage, name: e.target.value })}
                                    className="mt-1 w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Thuộc loại danh mục dịch vụ <span className="text-red-500">*</span></label>
                                <select
                                    value={currentPackage.categoryId}
                                    onChange={(e) => setCurrentPackage({ ...currentPackage, categoryId: e.target.value })}
                                    className="mt-1 w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-xs font-bold text-navy outline-none focus:border-navy"
                                    required
                                >
                                    <option value="">-- Chọn một danh mục phân loại --</option>
                                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Giá bán niêm yết (VNĐ) <span className="text-red-500">*</span></label>
                                <input
                                    type="number"
                                    placeholder="Ví dụ: 350000"
                                    value={currentPackage.price}
                                    onChange={(e) => setCurrentPackage({ ...currentPackage, price: e.target.value })}
                                    className="mt-1 w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Trạng thái áp dụng <span className="text-red-500">*</span></label>
                                <select
                                    value={currentPackage.status}
                                    onChange={(e) => setCurrentPackage({ ...currentPackage, status: e.target.value })}
                                    className="mt-1 w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-xs font-bold text-navy outline-none focus:border-navy"
                                    required
                                >
                                    <option value="Đang hoạt động">Đang hoạt động</option>
                                    <option value="Tạm dừng">Tạm dừng</option>
                                    <option value="Đã khóa">Đã khóa</option>
                                </select>
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Mô tả tổng quan quy trình</label>
                                <textarea
                                    rows="4"
                                    placeholder="Ghi chú thêm thông tin hoặc các chính sách đi kèm của gói dịch vụ này..."
                                    value={currentPackage.description}
                                    onChange={(e) => setCurrentPackage({ ...currentPackage, description: e.target.value })}
                                    className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none resize-none focus:border-navy"
                                />
                            </div>
                            <div className="sm:col-span-2 flex justify-end gap-2 pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setPackageFormMode(null)}
                                    className="px-4 h-9 rounded-lg border border-sky text-teal text-xs font-semibold hover:bg-[#F5EFEB] transition"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    className="px-5 h-9 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-[#587C8D] transition shadow-sm"
                                >
                                    Xác nhận và lưu gói
                                </button>
                            </div>
                        </div>
                    </form>
                </section>
            ) : (
                /* CHẾ ĐỘ MẶC ĐỊNH -> CHỈ HIỂN THỊ DANH SÁCH PACKAGES VÀ TABS BỘ LỌC */
                <div className="space-y-4">
                    {/* BỘ LỌC LOẠI DỊCH VỤ (TABS NHÓM) */}
                    <div className="flex items-center gap-1.5 border-b border-sky/40 pb-2 overflow-x-auto scrollbar-none">
                        <button
                            onClick={() => setSelectedCategoryId("all")}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition shrink-0 flex items-center gap-1 ${
                                selectedCategoryId === "all"
                                    ? "bg-navy text-white shadow-sm"
                                    : "bg-white text-teal border border-sky hover:bg-[#F5EFEB]"
                            }`}
                        >
                            <Layers size={12} />
                            Tất cả gói ({packages.length})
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
                                            ? "bg-navy text-white shadow-sm"
                                            : "bg-white text-teal border border-sky hover:bg-[#F5EFEB]"
                                    }`}
                                >
                                    <CatIcon size={12} />
                                    {cat.name} ({count})
                                </button>
                            );
                        })}
                    </div>

                    {/* GRID HIỂN THỊ DANH SÁCH SẢN PHẨM */}
                    {filteredPackages.length === 0 ? (
                        <div className="bg-white rounded-xl border border-sky p-10 text-center shadow-sm">
                            <AlertCircle size={28} className="mx-auto text-sky mb-2" />
                            <p className="text-xs font-semibold text-navy">Chưa có gói dịch vụ nào thuộc phân loại này.</p>
                            <button onClick={openAddPackageForm} className="mt-2 text-xs text-navy font-bold underline hover:text-teal">
                                Khởi tạo gói dịch vụ mới
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
                            {filteredPackages.map((item) => {
                                const boundCategory = categories.find(c => c.id === item.categoryId);
                                return (
                                    <div
                                        key={item.id}
                                        className="bg-white border border-sky rounded-xl p-3 flex flex-col justify-between hover:border-teal hover:shadow transition-all duration-300 group"
                                    >
                                        <div className="space-y-2.5">
                                            <div className="relative h-28 w-full rounded-lg overflow-hidden bg-slate-50 border border-sky/35">
                                                <img src={item.image} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
                                                <div className="absolute bottom-1.5 left-1.5 bg-black/60 px-1.5 rounded text-[8px] font-bold text-white uppercase tracking-wider">
                                                    Mã: {item.id}
                                                </div>
                                            </div>

                                            {item.subImages && item.subImages.length > 0 && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1 text-[8px] font-black text-[#587C8D] uppercase tracking-wider">
                                                        <ImageIcon size={10} />
                                                        <span>Ảnh mô tả chi tiết:</span>
                                                    </div>
                                                    <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                                                        {item.subImages.map((subImg, idx) => (
                                                            <div key={idx} className="w-14 h-10 rounded overflow-hidden border border-sky bg-slate-50 shrink-0">
                                                                <img src={subImg} alt={`Mô tả ${idx + 1}`} className="w-full h-full object-cover" />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}

                                            <div className="space-y-1">
                                                <span className="text-[9px] font-semibold text-teal bg-[#F5EFEB] px-1.5 py-0.5 rounded flex items-center gap-1 w-max">
                                                    {boundCategory ? boundCategory.name : "Độc lập"}
                                                </span>
                                                <h3 className="text-xs font-semibold text-navy leading-tight line-clamp-1 group-hover:text-teal transition-colors">
                                                    {item.name}
                                                </h3>
                                                <p className="text-[10px] text-slate-400 font-medium line-clamp-2 leading-tight">
                                                    {item.description || "Chưa có mô tả chi tiết cho gói."}
                                                </p>
                                            </div>
                                        </div>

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
                                                    title="Chỉnh sửa gói dịch vụ"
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
            )}
        </div>
    );
}

// ─── 3. Root Component ──────────────────────────────────────────────────────
export default function ServicePackages() {
    const [categories, setCategories] = useState(initialCategories);
    const [packages, setPackages] = useState(initialPackages);
    const [currentView, setCurrentView] = useState("packages");

    if (currentView === "categories") {
        return (
            <CategoryView
                categories={categories}
                setCategories={setCategories}
                packages={packages}
                onBack={() => setCurrentView("packages")}
            />
        );
    }

    return (
        <PackageView
            categories={categories}
            packages={packages}
            setPackages={setPackages}
            onGoToCategory={() => setCurrentView("categories")}
        />
    );
}
