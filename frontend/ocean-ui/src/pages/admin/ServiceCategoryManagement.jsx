import { ArrowLeft, Edit2, Plus, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
    createServiceCategory,
    deleteServiceCategory,
    getServiceCategories,
    toggleServiceCategoryStatus,
    updateServiceCategory,
} from "../../api/ServiceApi";

import {
    getProvidersByServiceCategory,
} from "../../api/ProviderApi";



const ServiceCategoryManagement = () => {
    const [categories, setCategories] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [formData, setFormData] = useState({
        name: "",
        description: "",
    });

    const [viewingCategoryId, setViewingCategoryId] = useState(null);
    const [providers, setProviders] = useState([]);

    const fetchCategories = async () => {
        try {
            const data = await getServiceCategories();
            setCategories(data);
        } catch (error) {
            console.error("Lỗi tải loại dịch vụ:", error);
        }
    };

    useEffect(() => {
        fetchCategories();
    }, []);

    const parentCategories = useMemo(() => {
        return categories.filter((cat) => cat.parentId === null);
    }, [categories]);

    const activeCategory = categories.find(
        (cat) => cat.categoryId === viewingCategoryId
    );

    const activeProviders = providers;

    const openCreateModal = () => {
        setEditingCategory(null);
        setFormData({ name: "", description: "", });
        setShowModal(true);
    };

    const openEditModal = (category) => {
        setEditingCategory(category);
        setFormData({
            name: category.name,
            description: category.description || "",
        });
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingCategory(null);
        setFormData({
            name: "",
            description: "",
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name.trim()) {
            alert("Vui lòng nhập tên loại dịch vụ");
            return;
        }

        const payload = {
            name: formData.name.trim(),
            description: formData.description.trim(),
            parentId: null,
        };

        try {
            if (editingCategory) {
                await updateServiceCategory(editingCategory.categoryId, payload);
            } else {
                await createServiceCategory(payload);
            }

            await fetchCategories();
            closeModal();
        } catch (error) {
            console.error(error);
            alert("Có lỗi xảy ra, vui lòng thử lại");
        }
    };

    const handleToggleStatus = async (id) => {
        try {
            await toggleServiceCategoryStatus(id);
            await fetchCategories();
        } catch (error) {
            console.error(error);
            alert("Không thể cập nhật trạng thái");
        }
    };

    const handleDelete = async (category) => {

        if (category.partnerCount > 0) {
            alert(
                "Không thể xóa loại dịch vụ vì đang có nhà cung cấp sử dụng."
            );
            return;
        }

        const confirmed = window.confirm(
            `Bạn có chắc muốn xóa "${category.name}"?`
        );

        if (!confirmed) return;

        try {
            await deleteServiceCategory(category.categoryId);

            alert("Xóa loại dịch vụ thành công");

            await fetchCategories();
        } catch (error) {
            console.error(error);
            alert("Không thể xóa loại dịch vụ");
        }
    };

    const handleViewProviders = async (categoryId) => {
        try {
            const data = await getProvidersByServiceCategory(categoryId);

            setProviders(data);
            setViewingCategoryId(categoryId);
        } catch (error) {
            console.error("Lỗi tải đối tác:", error);
            alert("Không thể tải danh sách đối tác");
        }
    };

    return (
        <div className="w-full bg-white text-navy antialiased font-sans p-4">
            <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
                <div className="flex items-center gap-2.5">
                    {activeCategory && (
                        <button
                            onClick={() => setViewingCategoryId(null)}
                            className="p-1 hover:bg-sky/20 text-teal rounded-lg transition-colors border border-sky/40 cursor-pointer"
                        >
                            <ArrowLeft size={14} strokeWidth={2.5} />
                        </button>
                    )}

                    <div>
                        <h1 className="text-sm font-bold text-navy tracking-tight">
                            {activeCategory
                                ? `Đối tác thuộc: ${activeCategory.name}`
                                : "Quản lý loại dịch vụ"}
                        </h1>
                        <p className="text-[10px] text-teal/80 mt-0.5">
                            {activeCategory
                                ? `Mã danh mục: DV${String(activeCategory.categoryId).padStart(2, "0")}`
                                : "Danh sách phân loại dịch vụ hệ thống"}
                        </p>
                    </div>
                </div>

                {!activeCategory && (
                    <button
                        onClick={openCreateModal}
                        className="bg-navy hover:bg-navy/90 text-white text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                    >
                        <Plus size={13} strokeWidth={2.5} />
                        Thêm mới
                    </button>
                )}
            </div>

            <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
                {activeCategory ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse table-fixed">
                            <thead>
                                <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                                    <th className="py-2.5 px-4 w-20 text-center">STT</th>
                                    <th className="py-2.5 px-3">Nhà cung cấp</th>
                                    <th className="py-2.5 px-3">Chủ sở hữu</th>
                                    <th className="py-2.5 px-4 text-right w-40">Loại hình</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-sky/10 text-xs">
                                {activeProviders.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-8 text-center text-teal/70">
                                            Chưa có đối tác liên kết
                                        </td>
                                    </tr>
                                ) : (
                                    activeProviders.map((provider, index) => (
                                        <tr
                                            key={`${provider.name}-${index}`}
                                            className="hover:bg-sky/5 text-navy/80 transition-colors"
                                        >
                                            <td className="py-2.5 px-4 text-center text-teal/70">
                                                {index + 1}
                                            </td>

                                            <td className="py-2.5 px-3">
                                                <div className="flex items-center gap-2">
                                                    <img
                                                        src={
                                                            provider.avatarUrl
                                                                ? `http://localhost:8080${provider.avatarUrl}`
                                                                : "/default-avatar.png"
                                                        }
                                                        alt={provider.shopName}
                                                        className="w-7 h-7 rounded-md object-cover"
                                                    />
                                                    <span className="font-bold text-navy text-[12px]">
                                                        {provider.shopName}
                                                    </span>
                                                </div>
                                            </td>

                                            <td className="py-2.5 px-3 text-teal/90 font-medium">
                                                {provider.ownerFullName}
                                            </td>

                                            <td className="py-2.5 px-4 text-right">
                                                <span className="text-[10px] font-bold px-2.5 py-1 rounded bg-sky/20 text-teal border border-sky/40">
                                                    {provider.providerType === "ORGANIZATION" ? "Tập thể" : "Cá nhân"}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse table-fixed">
                            <thead>
                                <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                                    <th className="py-2.5 px-4 w-24">Mã ID</th>
                                    <th className="py-2.5 px-3 w-3/5">Tên danh mục</th>
                                    <th className="py-2.5 px-3 text-center w-44">
                                        Đối tác liên kết
                                    </th>
                                    <th className="py-2.5 px-4 text-right w-32">Hành động</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-sky/10 text-xs">
                                {parentCategories.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className="py-8 text-center text-teal/70">
                                            Chưa có loại dịch vụ nào
                                        </td>
                                    </tr>
                                ) : (
                                    parentCategories.map((cat) => {
                                        const providerCount = cat.partnerCount || 0;

                                        return (
                                            <tr
                                                key={cat.categoryId}
                                                className="hover:bg-sky/5 text-navy/80 transition-colors"
                                            >
                                                <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">
                                                    DV{String(cat.categoryId).padStart(2, "0")}
                                                </td>

                                                <td className="py-2.5 px-3 font-bold text-navy text-[12px]">
                                                    {cat.name}
                                                </td>

                                                <td className="py-2.5 px-3 text-center">
                                                    {providerCount > 0 ? (
                                                        <button
                                                            onClick={() => handleViewProviders(cat.categoryId)}
                                                            className="
                                text-[10px]
                                font-bold
                                px-2.5
                                py-1
                                rounded
                                border
                                transition-all
                                bg-white
                                text-teal
                                border-sky/60
                                hover:bg-teal
                                hover:text-white
                                hover:border-teal
                                cursor-pointer
                                shadow-2xs
                              "
                                                        >
                                                            Xem {providerCount} đối tác
                                                        </button>
                                                    ) : (
                                                        <span
                                                            className="
                                text-[10px]
                                font-bold
                                px-2.5
                                py-1
                                rounded
                                border
                                bg-slate-50
                                text-slate-400
                                border-slate-200
                              "
                                                        >
                                                            0 đối tác
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="py-2.5 px-4 text-right">
                                                    <div className="inline-flex items-center gap-3">
                                                        <button
                                                            onClick={() => openEditModal(cat)}
                                                            className="text-teal/70 hover:text-navy p-1 hover:bg-sky/10 rounded transition-colors cursor-pointer"
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Edit2 size={12} />
                                                        </button>

                                                        <button
                                                            onClick={() => handleDelete(cat)}
                                                            className="text-navy/30 hover:text-rose-600 p-1 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                                                            title="Xóa"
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
                )}
            </div>

            {showModal && (
                <div className="fixed inset-0 bg-black/10 backdrop-blur-[2px] flex items-center justify-center z-50">
                    <div className="bg-white w-full max-w-md rounded-xl border border-sky/40 shadow-xl">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-sky/30">
                            <div>
                                <h2 className="text-sm font-bold text-navy">
                                    {editingCategory ? "Sửa loại dịch vụ" : "Thêm loại dịch vụ"}
                                </h2>
                                <p className="text-[10px] text-teal/80 mt-0.5">
                                    {editingCategory
                                        ? "Cập nhật tên loại dịch vụ"
                                        : "Loại dịch vụ mới mặc định đang mở"}
                                </p>
                            </div>

                            <button
                                onClick={closeModal}
                                className="p-1 hover:bg-sky/20 rounded-lg text-teal"
                            >
                                <X size={15} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-4 space-y-3">
                            <div>
                                <label className="text-[11px] font-bold text-navy">
                                    Tên loại dịch vụ
                                </label>
                                <input
                                    value={formData.name}
                                    onChange={(e) =>
                                        setFormData({ ...formData, name: e.target.value })
                                    }
                                    placeholder="Nhập tên loại dịch vụ"
                                    className="mt-1.5 w-full border border-sky/40 rounded-lg px-3 py-2 text-[12px] outline-none focus:border-teal"
                                />
                                <div>
                                    <label className="text-[11px] font-bold text-navy">
                                        Mô tả
                                    </label>

                                    <textarea
                                        value={formData.description}
                                        onChange={(e) =>
                                            setFormData({
                                                ...formData,
                                                description: e.target.value,
                                            })
                                        }
                                        placeholder="Nhập mô tả loại dịch vụ"
                                        rows={4}
                                        className="
                      mt-1.5
                      w-full
                      border
                      border-sky/40
                      rounded-lg
                      px-3
                      py-2
                      text-[12px]
                      outline-none
                      resize-none
                      focus:border-teal
                    "
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-3 py-1.5 rounded-md border border-sky/40 text-[11px] font-bold text-teal hover:bg-sky/10"
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    className="px-4 py-1.5 rounded-md bg-navy text-white text-[11px] font-bold hover:bg-navy/90"
                                >
                                    {editingCategory ? "Cập nhật" : "Lưu"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ServiceCategoryManagement;
