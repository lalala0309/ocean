import {
    ArrowLeft, CheckCircle2, ClipboardList, FileText,
    FolderPlus, Info, Layers, Pencil, Plus, ShieldCheck,
    Tag, Trash2, UploadCloud, X
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getProviderProfile } from "../../api/ProviderApi";
import {
    createProviderServiceCategory,
    createService,
    createServicePackage,
    deleteProviderServiceCategory,
    deleteService,
    deleteServiceImage,
    deleteServicePackage,
    getCategoriesByProvider,
    getPackagesByService,
    getServiceById,
    updateProviderServiceCategory,
    updateService,
    updateServicePackage,
    uploadServiceImages,
    uploadServiceThumbnail
} from "../../api/ServiceApi";

// ─── AUTO RESIZE TEXTAREA ─────────────────────────────────────────────────────
function AutoResizeTextarea({ value, onChange, placeholder, rows = 2, className = "" }) {
    const textareaRef = useRef(null);
    const adjustHeight = () => {
        const t = textareaRef.current;
        if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; }
    };
    useEffect(() => { adjustHeight(); }, [value]);
    return (
        <textarea ref={textareaRef} rows={rows} placeholder={placeholder}
            value={value} onChange={onChange} onInput={adjustHeight}
            className={`w-full px-2.5 py-1.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none resize-none focus:border-navy transition-all duration-100 ${className}`}
        />
    );
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const emptyService = {
    serviceId: null, categoryId: "", name: "", shortDescription: "",
    description: "", steps: "", notes: "", policy: "", condition: "", isActive: true
};

const emptyPackage = {
    packageId: null, name: "", description: "",
    basePrice: "", durationMinutes: "", unit: "", isActive: true
};

const SERVER_URL = "http://localhost:8082";
const resolveUrl = (url) => url?.startsWith("http") ? url : `${SERVER_URL}${url}`;

// ─── 1. VIEW: CẤU HÌNH LOẠI DỊCH VỤ ─────────────────────────────────────────
function CategoryView({ providerProfile, onBack, services }) {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading]       = useState(true);
    const [saving, setSaving]         = useState(false);
    const [isEditing, setIsEditing]   = useState(false);
    const [editingId, setEditingId]   = useState(null);
    const [form, setForm]             = useState({ name: "", description: "" });

    useEffect(() => {
        if (providerProfile?.profileId) loadCategories();
    }, [providerProfile]);

    const loadCategories = async () => {
        try {
            setLoading(true);
            const data = await getCategoriesByProvider(providerProfile.profileId);
            setCategories(data);
        } catch (err) {
            console.error("Lỗi tải danh mục:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleResetToAdd = () => {
        setForm({ name: "", description: "" });
        setIsEditing(false);
        setEditingId(null);
    };

    const handleEditClick = (cat) => {
        setForm({ name: cat.name, description: cat.description || "" });
        setIsEditing(true);
        setEditingId(cat.categoryId);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        try {
            setSaving(true);
            if (isEditing) {
                const updated = await updateProviderServiceCategory(editingId, {
                    name: form.name, description: form.description,
                });
                setCategories(prev => prev.map(c => c.categoryId === editingId ? updated : c));
            } else {
                const newCat = await createProviderServiceCategory({
                    name: form.name,
                    description: form.description,
                    providerId: providerProfile.profileId,
                    parentId:   providerProfile.serviceCategoryId,
                });
                setCategories(prev => [...prev, newCat]);
            }
            handleResetToAdd();
        } catch (err) {
            console.error("Lỗi lưu danh mục:", err);
            alert("Có lỗi xảy ra khi lưu.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (cat) => {
        if (!window.confirm(`Xóa loại dịch vụ "${cat.name}"?`)) return;
        try {
            await deleteProviderServiceCategory(cat.categoryId);
            setCategories(prev => prev.filter(c => c.categoryId !== cat.categoryId));
            if (editingId === cat.categoryId) handleResetToAdd();
        } catch (err) {
            console.error("Lỗi xóa:", err);
            alert("Có lỗi xảy ra khi xóa.");
        }
    };

    return (
        <div className="space-y-4 max-w-7xl mx-auto p-3 select-none animate-in fade-in duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sky/40 pb-3">
                <div>
                    <h1 className="text-xl font-black text-navy uppercase tracking-tight">Cấu hình loại dịch vụ</h1>
                    <p className="text-xs text-teal font-bold mt-0.5">
                        Hình thức kinh doanh:&nbsp;
                        <span className="text-navy">{providerProfile?.serviceCategoryName || "Đang tải..."}</span>
                    </p>
                </div>
                <button onClick={onBack}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-sky bg-white text-navy text-xs font-semibold hover:bg-beige transition">
                    <ArrowLeft size={14} />
                </button>
            </div>
            <div className="grid grid-cols-12 gap-3 items-start">
                <div className="col-span-12 lg:col-span-4 bg-white border-2 border-navy/20 rounded-md p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b border-sky/40 pb-2">
                        <h3 className="text-xs font-extrabold text-navy flex items-center gap-2 uppercase">
                            {isEditing ? "Cập nhật loại dịch vụ" : "Tạo loại dịch vụ mới"}
                        </h3>
                        {isEditing && (
                            <button type="button" onClick={handleResetToAdd}
                                className="text-xs font-bold text-red-500 hover:underline">Hủy</button>
                        )}
                    </div>
                    {providerProfile?.serviceCategoryName && (
                        <div className="bg-beige/60 border border-sky/40 rounded-lg px-3 py-2 text-[11px]">
                            <span className="font-bold text-navy">Thuộc hình thức: </span>
                            <span className="text-teal font-semibold">{providerProfile.serviceCategoryName}</span>
                        </div>
                    )}
                    <form onSubmit={handleSave} className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Tên loại dịch vụ <span className="text-red-500">*</span>
                            </label>
                            <input type="text" placeholder="Nhập tên loại dịch vụ..."
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                required />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-navy block mb-1">Mô tả chi tiết</label>
                            <AutoResizeTextarea rows={3} placeholder="Nhập nội dung mô tả..."
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </div>
                        <div className="flex justify-end gap-2 pt-2 border-t border-sky/20">
                            <button type="button" onClick={handleResetToAdd}
                                className="px-3 h-8 rounded-lg border border-sky text-teal text-xs font-semibold hover:bg-beige">
                                Làm mới
                            </button>
                            <button type="submit" disabled={saving}
                                className="px-8 h-8 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-teal transition disabled:opacity-60">
                                {saving ? "Đang lưu..." : "Lưu"}
                            </button>
                        </div>
                    </form>
                </div>
                <div className="col-span-12 lg:col-span-8 bg-white border border-sky/70 rounded-md overflow-hidden shadow-sm">
                    {loading ? (
                        <div className="py-12 text-center text-xs text-slate-400 font-semibold">Đang tải danh mục...</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left table-fixed">
                                <thead>
                                    <tr className="bg-beige border-b border-sky text-[12px] font-bold text-navy">
                                        <th className="py-3 px-4 w-1/3">Tên loại dịch vụ</th>
                                        <th className="py-3 px-4">Mô tả chi tiết</th>
                                        <th className="py-3 px-4 w-20 text-center">Số DV</th>
                                        <th className="py-3 px-4 w-24 text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-sky/40 text-xs font-medium text-navy">
                                    {categories.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="py-8 text-center text-slate-400 font-semibold">
                                                Chưa có loại dịch vụ nào. Hãy tạo mới!
                                            </td>
                                        </tr>
                                    ) : categories.map((cat) => {
                                        const count = services.filter(
                                            s => String(s.categoryId) === String(cat.categoryId)
                                        ).length;
                                        return (
                                            <tr key={cat.categoryId} className="hover:bg-beige/40 transition align-top">
                                                <td className="py-3 px-4 font-bold break-words pr-2 text-navy">{cat.name}</td>
                                                <td className="py-3 px-4 text-slate-500 font-normal whitespace-pre-wrap break-words leading-relaxed">
                                                    {cat.description || "---"}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <span className="bg-sky text-navy px-2 py-0.5 rounded-full text-[10px] font-bold inline-block">{count}</span>
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button onClick={() => handleEditClick(cat)}
                                                            className="w-7 h-7 rounded-md border border-sky text-navy flex items-center justify-center hover:bg-beige">
                                                            <Pencil size={12} />
                                                        </button>
                                                        <button onClick={() => handleDelete(cat)}
                                                            className="w-7 h-7 rounded-md border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50">
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── 2. VIEW: QUẢN LÝ DỊCH VỤ ────────────────────────────────────────────────
// packages/setPackages được quản lý nội bộ, không nhận từ props
function MainServiceView({ categories, services, setServices, providerProfile, onGoToCategory }) {

    const [selectedCategoryId, setSelectedCategoryId] = useState("all");
    const [selectedServiceId, setSelectedServiceId]   = useState(null);
    const [activeImage, setActiveImage]               = useState("");

    // ── Image states ──────────────────────────────────────────────────────────
    const [thumbnail, setThumbnail]         = useState({ file: null, preview: "" });
    const [detailImages, setDetailImages]   = useState([]);
    const [deletedImageIds, setDeletedImageIds] = useState([]);

    // ── Service form states ───────────────────────────────────────────────────
    const [serviceFormMode, setServiceFormMode] = useState(null);
    const [currentService, setCurrentService]   = useState(emptyService);
    const [savingService, setSavingService]     = useState(false);

    // ── Package states ────────────────────────────────────────────────────────
    const [packages, setPackages]               = useState([]);
    const [packagesLoading, setPackagesLoading] = useState(false);
    const [packageFormMode, setPackageFormMode] = useState(null);
    const [currentPackage, setCurrentPackage]   = useState(emptyPackage);
    const [savingPackage, setSavingPackage]     = useState(false);

    // ── Derived ───────────────────────────────────────────────────────────────
    const filteredServices = selectedCategoryId === "all"
        ? services
        : services.filter(s => String(s.categoryId) === String(selectedCategoryId));

    const activeServiceObj = services.find(s => String(s.serviceId) === String(selectedServiceId));

    // ── Sync activeImage khi đổi service ─────────────────────────────────────
    useEffect(() => {
        setActiveImage(activeServiceObj?.imageUrl ? resolveUrl(activeServiceObj.imageUrl) : "");
    }, [activeServiceObj]);

    // ── Load packages khi chọn service ───────────────────────────────────────
    useEffect(() => {
        if (!selectedServiceId) { setPackages([]); return; }
        const load = async () => {
            try {
                setPackagesLoading(true);
                const data = await getPackagesByService(selectedServiceId);
                setPackages(data);
            } catch (err) {
                console.error("Lỗi tải gói:", err);
            } finally {
                setPackagesLoading(false);
            }
        };
        load();
    }, [selectedServiceId]);

    // ── Image handlers ────────────────────────────────────────────────────────
    const resetImageState = () => {
        setThumbnail({ file: null, preview: "" });
        setDetailImages([]);
        setDeletedImageIds([]);
    };

    const handleThumbnailSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setThumbnail({ file, preview: URL.createObjectURL(file) });
        e.target.value = "";
    };

    const handleThumbnailRemove = () => setThumbnail({ file: null, preview: "" });

    const handleDetailSelect = (e) => {
        const files = Array.from(e.target.files || []);
        const newItems = files.map(file => ({
            id: `new-${Date.now()}-${Math.random()}`,
            src: URL.createObjectURL(file),
            file,
        }));
        setDetailImages(prev => [...prev, ...newItems]);
        e.target.value = "";
    };

    const handleDetailRemove = (id) => {
        if (id.startsWith("existing-")) {
            const imageId = Number(id.replace("existing-", ""));
            setDeletedImageIds(prev => [...prev, imageId]);
        }
        setDetailImages(prev => prev.filter(img => img.id !== id));
    };

    // ── Service form handlers ─────────────────────────────────────────────────
    const openAddServiceForm = () => {
        resetImageState();
        setCurrentService({
            ...emptyService,
            categoryId: selectedCategoryId !== "all" ? selectedCategoryId : categories[0]?.categoryId || "",
        });
        setServiceFormMode("add");
    };

    const openEditServiceForm = (ser, e) => {
        if (e) e.stopPropagation();
        resetImageState();
        setCurrentService({ ...ser });
        if (ser.imageUrl) setThumbnail({ file: null, preview: resolveUrl(ser.imageUrl) });
        if (ser.images?.length) {
            setDetailImages(ser.images.map(img => ({
                id: `existing-${img.imageId}`,
                src: resolveUrl(img.imageUrl),
            })));
        }
        setServiceFormMode("edit");
    };

    const handleSaveService = async (e) => {
        e.preventDefault();
        if (!currentService.name || !currentService.categoryId) return;
        try {
            setSavingService(true);
            const payload = {
                categoryId:       Number(currentService.categoryId),
                name:             currentService.name,
                shortDescription: currentService.shortDescription,
                description:      currentService.description,
                steps:            currentService.steps,
                notes:            currentService.notes,
                policy:           currentService.policy,
                condition:        currentService.condition,
                isActive:         currentService.isActive !== false,
            };

            let serviceResult = serviceFormMode === "add"
                ? await createService(payload)
                : await updateService(currentService.serviceId, payload);

            // Xóa ảnh cũ bị remove
            if (deletedImageIds.length > 0) {
                await Promise.all(
                    deletedImageIds.map(imageId => deleteServiceImage(serviceResult.serviceId, imageId))
                );
            }

            // Upload thumbnail mới
            if (thumbnail.file) {
                const user = JSON.parse(localStorage.getItem("user"));
                await uploadServiceThumbnail(serviceResult.serviceId, thumbnail.file, user.authId);
            }

            // Upload ảnh chi tiết mới
            const newDetailFiles = detailImages.filter(img => img.file).map(img => img.file);
            if (newDetailFiles.length > 0) {
                const user = JSON.parse(localStorage.getItem("user"));
                await uploadServiceImages(serviceResult.serviceId, newDetailFiles, user.authId);
            }

            // Fetch lại service để đồng bộ
            const freshService = await getServiceById(serviceResult.serviceId);

            if (serviceFormMode === "add") {
                setServices(prev => [...prev, freshService]);
                setSelectedServiceId(freshService.serviceId);
            } else {
                setServices(prev =>
                    prev.map(s => String(s.serviceId) === String(freshService.serviceId) ? freshService : s)
                );
            }
            setServiceFormMode(null);
        } catch (err) {
            console.error("Lỗi lưu dịch vụ:", err);
            alert("Có lỗi xảy ra khi lưu dịch vụ.");
        } finally {
            setSavingService(false);
        }
    };

    const handleDeleteService = async (serviceId, e) => {
        if (e) e.stopPropagation();
        if (!window.confirm("Xác nhận xóa dịch vụ? Tất cả gói bên trong sẽ bị gỡ bỏ.")) return;
        try {
            await deleteService(serviceId);
            setServices(prev => prev.filter(s => String(s.serviceId) !== String(serviceId)));
            if (String(selectedServiceId) === String(serviceId)) {
                setSelectedServiceId(null);
                setPackages([]);
            }
        } catch (err) {
            console.error("Lỗi xóa dịch vụ:", err);
            alert("Có lỗi xảy ra khi xóa dịch vụ.");
        }
    };

    // ── Package handlers ──────────────────────────────────────────────────────
    const resetPackageForm = () => {
        setPackageFormMode(null);
        setCurrentPackage(emptyPackage);
    };

    const openEditPackageForm = (pkg, e) => {
        if (e) e.stopPropagation();
        setCurrentPackage({
            packageId:       pkg.packageId,
            name:            pkg.name || "",
            description:     pkg.description || "",
            basePrice:       pkg.basePrice || "",
            durationMinutes: pkg.durationMinutes || "",
            unit:            pkg.unit || "",
            isActive:        pkg.isActive !== false,
        });
        setPackageFormMode("edit");
    };

    const handleSavePackage = async (e) => {
        e.preventDefault();
        if (!currentPackage.name || !currentPackage.basePrice) return;
        try {
            setSavingPackage(true);
            const payload = {
                serviceId:       Number(selectedServiceId),
                name:            currentPackage.name,
                description:     currentPackage.description,
                basePrice:       Number(currentPackage.basePrice),
                durationMinutes: currentPackage.durationMinutes ? Number(currentPackage.durationMinutes) : null,
                unit:            currentPackage.unit,
                isActive:        currentPackage.isActive !== false,
            };

            if (packageFormMode === "edit") {
                const updated = await updateServicePackage(currentPackage.packageId, payload);
                setPackages(prev => prev.map(p => p.packageId === updated.packageId ? updated : p));
            } else {
                const created = await createServicePackage(payload);
                setPackages(prev => [...prev, created]);
            }
            resetPackageForm();
        } catch (err) {
            console.error("Lỗi lưu gói:", err);
            alert("Có lỗi xảy ra khi lưu gói.");
        } finally {
            setSavingPackage(false);
        }
    };

    const handleDeletePackage = async (packageId, e) => {
        if (e) e.stopPropagation();
        if (!window.confirm("Xóa gói dịch vụ này?")) return;
        try {
            await deleteServicePackage(packageId);
            setPackages(prev => prev.filter(p => p.packageId !== packageId));
            if (currentPackage.packageId === packageId) resetPackageForm();
        } catch (err) {
            console.error("Lỗi xóa gói:", err);
            alert("Có lỗi xảy ra khi xóa gói.");
        }
    };

    return (
        <div className="space-y-4 max-w-7xl mx-auto p-2 select-none animate-in fade-in duration-300">
            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sky/40 pb-3">
                <div>
                    <h1 className="text-xl font-black text-navy uppercase tracking-tight">
                        {selectedServiceId && !serviceFormMode ? "Chi tiết dịch vụ" : "Quản lý dịch vụ"}
                    </h1>
                    <p className="text-xs text-teal font-bold mt-0.5">
                        Hình thức kinh doanh: {providerProfile?.serviceCategoryName || "Đang tải..."}
                    </p>
                </div>
                {!serviceFormMode && (
                    <div className="flex items-center gap-2">
                        {selectedServiceId ? (
                            <button onClick={() => { setSelectedServiceId(null); resetPackageForm(); }}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-sky bg-white text-navy text-xs font-semibold hover:bg-beige transition shadow-sm">
                                <ArrowLeft size={14} />
                            </button>
                        ) : (
                            <>
                                <button onClick={onGoToCategory}
                                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-sky bg-white text-navy text-xs font-semibold hover:bg-beige transition shadow-sm">
                                    <FolderPlus size={14} /> Loại dịch vụ
                                </button>
                                <button onClick={openAddServiceForm}
                                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy text-white text-xs font-bold hover:bg-teal transition shadow-sm">
                                    <Plus size={14} /> Thêm dịch vụ
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* ── FORM THÊM / CẬP NHẬT DỊCH VỤ ── */}
            {serviceFormMode && (
                <section className="bg-white border border-sky/60 rounded-md p-5 shadow-sm space-y-4 animate-in slide-in-from-bottom duration-200">
                    <div className="flex items-center justify-between border-b border-sky/30 pb-3">
                        <div className="flex items-center text-navy">
                            <Tag size={15} className="mr-2 text-teal" />
                            <h2 className="text-xs font-extrabold uppercase tracking-wider">
                                {serviceFormMode === "add" ? "Tạo mới dịch vụ" : "Chỉnh sửa dịch vụ"}
                            </h2>
                        </div>
                        <button type="button" onClick={() => setServiceFormMode(null)}
                            className="p-1.5 text-xs text-navy bg-beige hover:bg-sky/40 rounded-lg transition">
                            <X size={13} />
                        </button>
                    </div>
                    <form onSubmit={handleSaveService} className="grid grid-cols-12 gap-4">
                        {/* CỘT TRÁI: ẢNH */}
                        <div className="col-span-12 md:col-span-4 space-y-4">
                            <div>
                                <label className="text-[11px] font-bold text-navy block mb-1.5">Ảnh đại diện dịch vụ</label>
                                {thumbnail.preview ? (
                                    <div className="relative group h-36 w-full rounded-xl overflow-hidden border border-sky/60 shadow-sm">
                                        <img src={thumbnail.preview} alt="thumbnail" className="w-full h-full object-cover" />
                                        <button type="button" onClick={handleThumbnailRemove}
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                            <X size={11} />
                                        </button>
                                        <label className="absolute inset-0 flex items-end justify-center pb-2.5 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="bg-black/55 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full">Đổi ảnh</span>
                                            <input type="file" accept="image/*" hidden onChange={handleThumbnailSelect} />
                                        </label>
                                    </div>
                                ) : (
                                    <label className="h-36 rounded-xl border-2 border-dashed border-sky bg-beige/30 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-navy hover:bg-beige/50 transition">
                                        <UploadCloud size={26} className="text-teal" />
                                        <span className="text-[10px] font-bold text-navy">Tải ảnh đại diện lên</span>
                                        <span className="text-[9px] text-slate-400">PNG, JPG, WEBP</span>
                                        <input type="file" accept="image/*" hidden onChange={handleThumbnailSelect} />
                                    </label>
                                )}
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-[11px] font-bold text-navy">
                                        Ảnh mô tả chi tiết
                                        {detailImages.length > 0 && (
                                            <span className="ml-1.5 text-[10px] font-semibold text-teal bg-teal/10 px-1.5 py-0.5 rounded-full">
                                                {detailImages.length}
                                            </span>
                                        )}
                                    </label>
                                    <label className="flex items-center gap-1 px-2 py-1 rounded-lg border border-sky bg-white text-navy text-[10px] font-semibold hover:bg-beige cursor-pointer transition">
                                        <Plus size={11} /> Thêm ảnh
                                        <input type="file" multiple accept="image/*" hidden onChange={handleDetailSelect} />
                                    </label>
                                </div>
                                {detailImages.length === 0 ? (
                                    <label className="h-20 rounded-xl border-2 border-dashed border-sky/50 bg-beige/20 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-navy transition">
                                        <UploadCloud size={18} className="text-slate-300" />
                                        <span className="text-[10px] text-slate-400">Chưa có ảnh chi tiết</span>
                                        <input type="file" multiple accept="image/*" hidden onChange={handleDetailSelect} />
                                    </label>
                                ) : (
                                    <div className="grid grid-cols-3 gap-2">
                                        {detailImages.map((img) => (
                                            <div key={img.id} className="relative group aspect-square rounded-lg overflow-hidden border border-sky/60 bg-beige/10">
                                                <img src={img.src} alt="" className="w-full h-full object-cover" />
                                                <button type="button" onClick={() => handleDetailRemove(img.id)}
                                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md z-10">
                                                    <X size={9} />
                                                </button>
                                                {img.file ? (
                                                    <span className="absolute bottom-1 left-1 bg-teal/80 text-white text-[8px] font-bold px-1 rounded">Mới</span>
                                                ) : (
                                                    <span className="absolute bottom-1 left-1 bg-navy/60 text-white text-[8px] font-bold px-1 rounded">Cũ</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* CỘT PHẢI: FIELDS */}
                        <div className="col-span-12 md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-navy">Loại danh mục <span className="text-red-500">*</span></label>
                                <select value={currentService.categoryId}
                                    onChange={(e) => setCurrentService({ ...currentService, categoryId: e.target.value })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-semibold text-navy outline-none focus:border-navy" required>
                                    <option value="" disabled>-- Chọn danh mục --</option>
                                    {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Tên dịch vụ <span className="text-red-500">*</span></label>
                                <input type="text" placeholder="Tên gọi dịch vụ..."
                                    value={currentService.name}
                                    onChange={(e) => setCurrentService({ ...currentService, name: e.target.value })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy" required />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Mô tả tóm tắt</label>
                                <input type="text" placeholder="Giới thiệu sơ lược..."
                                    value={currentService.shortDescription || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, shortDescription: e.target.value })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy" />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Mô tả chi tiết</label>
                                <AutoResizeTextarea placeholder="Nội dung mô tả..."
                                    value={currentService.description || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, description: e.target.value })} />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Quy trình thực hiện</label>
                                <AutoResizeTextarea placeholder="• Bước 1: ...&#10;• Bước 2: ..."
                                    value={currentService.steps || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, steps: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Lưu ý sau sử dụng</label>
                                <AutoResizeTextarea placeholder="• Ghi chú..."
                                    value={currentService.notes || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, notes: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Chính sách bảo hành</label>
                                <AutoResizeTextarea placeholder="• Quy định bảo hành..."
                                    value={currentService.policy || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, policy: e.target.value })} />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Điều kiện áp dụng</label>
                                <AutoResizeTextarea placeholder="• Các điều khoản..."
                                    value={currentService.condition || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, condition: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Trạng thái</label>
                                <select value={currentService.isActive ? "true" : "false"}
                                    onChange={(e) => setCurrentService({ ...currentService, isActive: e.target.value === "true" })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-semibold text-navy outline-none focus:border-navy">
                                    <option value="true">Đang hoạt động</option>
                                    <option value="false">Tạm dừng</option>
                                </select>
                            </div>
                        </div>

                        <div className="col-span-12 flex justify-end gap-2 pt-3 border-t border-sky/20">
                            <button type="button" onClick={() => setServiceFormMode(null)}
                                className="px-4 h-9 rounded-lg border border-sky text-teal text-xs font-semibold hover:bg-beige">Hủy bỏ</button>
                            <button type="submit" disabled={savingService}
                                className="px-8 h-9 rounded-lg bg-navy text-white text-xs font-bold hover:bg-teal disabled:opacity-60">
                                {savingService ? "Đang lưu..." : "Lưu"}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* ── DANH SÁCH / CHI TIẾT ── */}
            {!serviceFormMode && (
                <div>
                    {!selectedServiceId ? (
                        <div className="space-y-4">
                            {/* FILTER */}
                            <div className="flex flex-wrap items-center gap-1.5 border-b border-sky/30 pb-2">
                                <button onClick={() => setSelectedCategoryId("all")}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${selectedCategoryId === "all" ? "bg-navy text-white shadow-sm" : "bg-white text-navy border border-sky hover:bg-beige"}`}>
                                    Tất cả ({services.length})
                                </button>
                                {categories.map((cat) => {
                                    const count = services.filter(s => String(s.categoryId) === String(cat.categoryId)).length;
                                    return (
                                        <button key={cat.categoryId} onClick={() => setSelectedCategoryId(cat.categoryId)}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${String(selectedCategoryId) === String(cat.categoryId) ? "bg-navy text-white shadow-sm" : "bg-white text-navy border border-sky hover:bg-beige"}`}>
                                            {cat.name} ({count})
                                        </button>
                                    );
                                })}
                            </div>

                            {/* GRID CARD */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2">
                                {filteredServices.length === 0 ? (
                                    <div className="col-span-4 py-12 text-center text-xs text-slate-400 font-semibold bg-slate-50 border border-dashed border-sky rounded-lg">
                                        Chưa có dịch vụ nào. Nhấn "Thêm dịch vụ mới" để bắt đầu.
                                    </div>
                                ) : filteredServices.map((ser) => (
                                    <div key={ser.serviceId} onClick={() => setSelectedServiceId(ser.serviceId)}
                                        className="bg-white border border-sky rounded-lg p-3 flex flex-col justify-between hover:border-navy hover:shadow-sm transition-all group cursor-pointer">
                                        <div className="space-y-2">
                                            <div className="h-32 w-full rounded overflow-hidden border border-sky/30 bg-beige/20">
                                                {ser.imageUrl ? (
                                                    <img src={resolveUrl(ser.imageUrl)} alt={ser.name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                        <UploadCloud size={28} />
                                                    </div>
                                                )}
                                            </div>
                                            <h3 className="text-xs font-bold text-navy line-clamp-1">{ser.name}</h3>
                                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-tight font-normal">
                                                {ser.shortDescription || "Chưa cập nhật mô tả."}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-sky/30 pt-2 mt-3 text-[11px]">
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${ser.isActive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                                                {ser.isActive ? "Hoạt động" : "Tạm dừng"}
                                            </span>
                                            <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                                                <button onClick={(e) => openEditServiceForm(ser, e)}
                                                    className="w-6 h-6 rounded border border-sky flex items-center justify-center text-navy hover:bg-beige">
                                                    <Pencil size={11} />
                                                </button>
                                                <button onClick={(e) => handleDeleteService(ser.serviceId, e)}
                                                    className="w-6 h-6 rounded border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50">
                                                    <Trash2 size={11} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : activeServiceObj && (
                        <div className="space-y-5 animate-in fade-in duration-200">
                            {/* THÔNG TIN CHI TIẾT */}
                            <div className="bg-white border border-sky rounded-md p-4 md:p-6 shadow-xs">
                                <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-3.5 bg-navy rounded-full"></div>
                                        <h2 className="text-xs font-extrabold text-navy uppercase">Thông Tin Chi Tiết Dịch Vụ</h2>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <button onClick={(e) => openEditServiceForm(activeServiceObj, e)}
                                            className="px-2.5 py-1 text-[11px] font-semibold border border-sky rounded bg-white text-navy flex items-center gap-1 hover:bg-beige transition">
                                            <Pencil size={11} /> Chỉnh sửa
                                        </button>
                                        <button onClick={(e) => handleDeleteService(activeServiceObj.serviceId, e)}
                                            className="px-2.5 py-1 text-[11px] font-semibold border border-red-100 rounded bg-red-50 text-red-500 flex items-center gap-1 hover:bg-red-100 transition">
                                            <Trash2 size={11} /> Xóa bỏ
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-12 gap-6 items-start">
                                    <div className="col-span-12 md:col-span-5 space-y-2.5 sticky top-2">
                                        <div className="w-full aspect-square bg-beige/10 rounded-md border border-sky/50 overflow-hidden flex items-center justify-center">
                                            {activeImage
                                                ? <img src={activeImage} alt={activeServiceObj.name} className="w-full h-full object-cover" />
                                                : <UploadCloud size={40} className="text-slate-200" />}
                                        </div>
                                        {activeServiceObj.images?.length > 0 && (
                                            <div className="grid grid-cols-4 gap-2">
                                                {activeServiceObj.images.map((img) => {
                                                    const url = resolveUrl(img.imageUrl);
                                                    return (
                                                        <img key={img.imageId} src={url} alt=""
                                                            onClick={() => setActiveImage(url)}
                                                            className={`h-20 w-full object-cover rounded border cursor-pointer ${activeImage === url ? "border-navy" : "border-sky"}`} />
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-span-12 md:col-span-7 text-xs text-slate-600 space-y-4">
                                        <div>
                                            <h3 className="text-base font-bold text-navy leading-tight">{activeServiceObj.name}</h3>
                                            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                                                <div>Trạng thái:&nbsp;
                                                    <span className={`font-bold px-1.5 rounded text-[10px] ${activeServiceObj.isActive ? "text-emerald-600 bg-emerald-50" : "text-red-500 bg-red-50"}`}>
                                                        {activeServiceObj.isActive ? "Đang hoạt động" : "Tạm dừng"}
                                                    </span>
                                                </div>
                                                <div className="w-px h-2.5 bg-slate-200"></div>
                                                <div>Danh mục:&nbsp;
                                                    <span className="text-slate-600 font-medium">
                                                        {categories.find(c => String(c.categoryId) === String(activeServiceObj.categoryId))?.name || "---"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        {activeServiceObj.shortDescription && (
                                            <p className="font-normal text-slate-500 text-xs italic border-l-2 border-slate-300 pl-3 py-0.5 leading-relaxed">
                                                {activeServiceObj.shortDescription}
                                            </p>
                                        )}
                                        <div className="space-y-4 border-t border-slate-100 pt-3">
                                            {activeServiceObj.description && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <FileText size={13} className="text-slate-400" /><span>Mô tả dịch vụ</span>
                                                    </div>
                                                    <p className="whitespace-pre-line text-slate-500 pl-4">{activeServiceObj.description}</p>
                                                </div>
                                            )}
                                            {activeServiceObj.steps && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <ClipboardList size={13} className="text-slate-400" /><span>Quy trình thực hiện</span>
                                                    </div>
                                                    <div className="whitespace-pre-wrap text-slate-500 pl-4">{activeServiceObj.steps}</div>
                                                </div>
                                            )}
                                            {activeServiceObj.notes && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <Info size={13} className="text-slate-400" /><span>Hướng dẫn & Lưu ý</span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap text-slate-500 pl-4">{activeServiceObj.notes}</p>
                                                </div>
                                            )}
                                            {activeServiceObj.policy && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <ShieldCheck size={13} className="text-slate-400" /><span>Chính sách bảo hành</span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap text-slate-500 pl-4">{activeServiceObj.policy}</p>
                                                </div>
                                            )}
                                            {activeServiceObj.condition && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <CheckCircle2 size={13} className="text-slate-400" /><span>Điều khoản áp dụng</span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap text-slate-400 italic pl-4">{activeServiceObj.condition}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* GÓI PHÂN LOẠI */}
                            <div className="border-t border-sky/30 pt-3">
                                <div className="text-[11px] font-extrabold text-navy uppercase tracking-wider mb-2.5 flex items-center gap-1">
                                    <Layers size={13} className="text-teal" /> Phân loại cấu hình gói dịch vụ
                                </div>
                                <div className="grid grid-cols-12 gap-3 items-start">
                                    {/* FORM GÓI */}
                                    <div className="col-span-12 lg:col-span-5 bg-white border border-sky rounded-md p-4 shadow-sm space-y-3">
                                        <div className="flex items-center justify-between border-b border-sky/30 pb-2">
                                            <h3 className="text-xs font-bold text-navy flex items-center gap-1">
                                                <Plus size={13} className="text-teal" />
                                                {packageFormMode === "edit" ? "Cập nhật gói" : "Thêm gói mới"}
                                            </h3>
                                            {packageFormMode && (
                                                <button type="button" onClick={resetPackageForm}
                                                    className="text-xs font-bold text-red-500 hover:underline">Hủy</button>
                                            )}
                                        </div>
                                        <form onSubmit={handleSavePackage} className="space-y-3">
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">
                                                    Tên gói <span className="text-red-500">*</span>
                                                </label>
                                                <input type="text" placeholder="Gói cơ bản, Gói nâng cao..."
                                                    value={currentPackage.name}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, name: e.target.value })}
                                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                                    required />
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="text-[11px] font-bold text-navy block">
                                                        Giá (đ) <span className="text-red-500">*</span>
                                                    </label>
                                                    <input type="number" min="0" placeholder="150000"
                                                        value={currentPackage.basePrice}
                                                        onChange={(e) => setCurrentPackage({ ...currentPackage, basePrice: e.target.value })}
                                                        className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy"
                                                        required />
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-bold text-navy block">Đơn vị</label>
                                                    <input type="text" placeholder="lần, giờ, buổi, gói..."
                                                        value={currentPackage.unit}
                                                        onChange={(e) => setCurrentPackage({ ...currentPackage, unit: e.target.value })}
                                                        className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy" />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">Thời lượng</label>
                                                <input type="number" min="0" placeholder="60"
                                                    value={currentPackage.durationMinutes}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, durationMinutes: e.target.value })}
                                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-medium outline-none focus:border-navy" />
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">Trạng thái</label>
                                                <select value={currentPackage.isActive ? "true" : "false"}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, isActive: e.target.value === "true" })}
                                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-xs font-semibold text-navy outline-none focus:border-navy">
                                                    <option value="true">Đang hoạt động</option>
                                                    <option value="false">Tạm dừng</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">Mô tả gói</label>
                                                <AutoResizeTextarea rows={2} placeholder="Quyền lợi, nội dung bao gồm..."
                                                    value={currentPackage.description}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, description: e.target.value })} />
                                            </div>
                                            <div className="flex justify-end gap-2 pt-2 border-t border-sky/20">
                                                <button type="button" onClick={resetPackageForm}
                                                    className="px-3 h-8 rounded-lg border border-sky text-teal text-xs font-semibold hover:bg-beige">Làm mới</button>
                                                <button type="submit" disabled={savingPackage}
                                                    className="px-5 h-8 rounded-lg bg-navy text-white text-xs font-semibold hover:bg-teal transition shadow-sm disabled:opacity-60">
                                                    {savingPackage ? "Đang lưu..." : packageFormMode === "edit" ? "Cập nhật" : "Thêm gói"}
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    {/* DANH SÁCH GÓI */}
                                    <div className="col-span-12 lg:col-span-7 bg-white border border-sky rounded-md p-4 shadow-sm">
                                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-2.5">
                                            Danh sách gói ({packages.length})
                                        </div>
                                        {packagesLoading ? (
                                            <div className="text-center py-8 text-xs text-slate-400">Đang tải...</div>
                                        ) : packages.length === 0 ? (
                                            <div className="text-center py-8 text-xs text-slate-400 bg-slate-50 border border-dashed border-sky rounded-lg">
                                                Chưa cấu hình gói nào cho dịch vụ này.
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto pr-1">
                                                {packages.map((pkg) => {
                                                    const isEditingThis = currentPackage.packageId === pkg.packageId;
                                                    return (
                                                        <div key={pkg.packageId}
                                                            className={`py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${isEditingThis ? "bg-beige/40 px-2 rounded" : ""}`}>
                                                            <div className="space-y-0.5 flex-1">
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="text-xs font-bold text-navy">{pkg.name}</h4>
                                                                    <span className={`px-1.5 rounded text-[9px] font-bold ${pkg.isActive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                                                                        {pkg.isActive ? "Hoạt động" : "Tạm dừng"}
                                                                    </span>
                                                                </div>
                                                                <p className="text-[11px] text-slate-500 font-normal line-clamp-2 leading-tight">
                                                                    {pkg.description || "Không có mô tả."}
                                                                </p>
                                                                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                                                                    {pkg.durationMinutes && <span>⏱ {pkg.durationMinutes} phút</span>}
                                                                    {pkg.unit && <span>• Đơn vị: {pkg.unit}</span>}
                                                                </div>
                                                            </div>
                                                            <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-1.5 w-full sm:w-auto shrink-0 border-t sm:border-0 pt-2 sm:pt-0 border-slate-100">
                                                                <span className="text-xs font-bold text-navy">
                                                                    {Number(pkg.basePrice).toLocaleString("vi-VN")} ₫
                                                                </span>
                                                                <div className="flex items-center gap-1">
                                                                    <button onClick={(e) => openEditPackageForm(pkg, e)}
                                                                        className={`w-6 h-6 rounded border flex items-center justify-center transition ${isEditingThis ? "bg-navy text-white border-navy" : "bg-white border-sky text-navy hover:bg-beige"}`}>
                                                                        <Pencil size={11} />
                                                                    </button>
                                                                    <button onClick={(e) => handleDeletePackage(pkg.packageId, e)}
                                                                        className="w-6 h-6 rounded bg-white border border-sky text-red-500 flex items-center justify-center hover:bg-red-50">
                                                                        <Trash2 size={11} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── 3. ROOT COMPONENT ───────────────────────────────────────────────────────
export default function ServicePackages() {
    const [categories, setCategories]   = useState([]);
    const [services, setServices]       = useState([]);
    const [currentView, setCurrentView] = useState("services");
    const [providerProfile, setProviderProfile] = useState(null);
    const [loading, setLoading]         = useState(true);

    useEffect(() => { loadAll(); }, []);

    const loadAll = async () => {
        try {
            setLoading(true);
            const user    = JSON.parse(localStorage.getItem("user"));
            const profile = await getProviderProfile(user.authId);
            setProviderProfile(profile);
            if (profile?.profileId) {
                const cats = await getCategoriesByProvider(profile.profileId);
                setCategories(cats);
                if (cats.length > 0) {
                    const { getServicesByCategoryIds } = await import("../../api/ServiceApi");
                    const svcs = await getServicesByCategoryIds(cats.map(c => c.categoryId));
                    setServices(svcs);
                }
            }
        } catch (error) {
            console.error("Load data failed:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleBackFromCategory = async () => {
        if (providerProfile?.profileId) {
            try {
                const cats = await getCategoriesByProvider(providerProfile.profileId);
                setCategories(cats);
                if (cats.length > 0) {
                    const { getServicesByCategoryIds } = await import("../../api/ServiceApi");
                    const svcs = await getServicesByCategoryIds(cats.map(c => c.categoryId));
                    setServices(svcs);
                }
            } catch (err) {
                console.error("Reload failed:", err);
            }
        }
        setCurrentView("services");
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-24 text-xs text-slate-400 font-semibold">
                Đang tải dữ liệu...
            </div>
        );
    }

    if (currentView === "categories") {
        return (
            <CategoryView
                providerProfile={providerProfile}
                onBack={handleBackFromCategory}
                services={services}
            />
        );
    }

    return (
        <MainServiceView
            categories={categories}
            services={services}
            setServices={setServices}
            providerProfile={providerProfile}
            onGoToCategory={() => setCurrentView("categories")}
        />
    );
}
