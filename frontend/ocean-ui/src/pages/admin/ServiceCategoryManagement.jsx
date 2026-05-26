import React, { useState } from "react";
import { Plus, ArrowLeft, Edit2, Trash2 } from "lucide-react";
import ProviderList from "../../components/layouts/public/ProviderList"; // Import component vừa tách

const ServiceCategoryManagement = () => {
  const [categories, setCategories] = useState([
    {
      id: "DV01",
      title: "Làm Đẹp Tại Nhà",
      code: "BEAUTY_HOME",
      totalProviders: 3,
      currentProviders: [
        { name: "Thẩm Mỹ Viện HouseSpa", owner: "Nguyễn Thị Mai", avatar: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=80&auto=format&fit=crop&q=60", isGroup: true },
        { name: "Spa Ánh Dương", owner: "Trần Bình An", avatar: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=80&auto=format&fit=crop&q=60", isGroup: true },
        { name: "Hồng Ngọc Makeup", owner: "Lê Hồng Ngọc", avatar: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=80&auto=format&fit=crop&q=60", isGroup: false }
      ]
    },
    {
      id: "DV02",
      title: "Chăm Sóc Thú Cưng",
      code: "PET_CARE",
      totalProviders: 1,
      currentProviders: [
        { name: "Hệ Thống Thú Y PetCare", owner: "Phạm Minh Quốc", avatar: "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=80&auto=format&fit=crop&q=60", isGroup: true }
      ]
    },
    {
      id: "DV03",
      title: "Chăm Sóc Nhà Cửa",
      code: "CLEAN_HOME",
      totalProviders: 2,
      currentProviders: [
        { name: "Dịch Vụ Sạch HouseClean", owner: "Lê Văn Nam", avatar: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=80&auto=format&fit=crop&q=60", isGroup: true },
        { name: "Công Ty Dịch Vụ Xanh", owner: "Đặng Hoàng Bách", avatar: "https://images.unsplash.com/photo-1628177142898-93e36e4e3a50?w=80&auto=format&fit=crop&q=60", isGroup: true }
      ]
    },
    { id: "DV04", title: "Sửa Chữa Điện Nước", code: "REPAIR_ELEC", totalProviders: 0, currentProviders: [] },
  ]);

  const [viewingCategoryId, setViewingCategoryId] = useState(null);

  const handleDelete = (id, title) => {
    if (window.confirm(`Bạn có chắc chắn muốn xóa danh mục "${title}" không?`)) {
      setCategories(categories.filter(cat => cat.id !== id));
      if (viewingCategoryId === id) setViewingCategoryId(null);
    }
  };

  const activeCategory = categories.find(cat => cat.id === viewingCategoryId);

  return (
    <div className="w-full bg-white text-navy antialiased font-sans p-4">

      {/* TIÊU ĐỀ */}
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
              {activeCategory ? `Đối tác thuộc: ${activeCategory.title}` : "Quản lý loại dịch vụ"}
            </h1>
            <p className="text-[10px] text-teal/80 mt-0.5">
              {activeCategory ? `Mã danh mục: ${activeCategory.code}` : "Danh sách phân loại dịch vụ hệ thống"}
            </p>
          </div>
        </div>

        {!activeCategory && (
          <button className="bg-navy hover:bg-navy/90 text-white text-[11px] font-bold px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer">
            <Plus size={13} strokeWidth={2.5} /> Thêm mới
          </button>
        )}
      </div>

      {/* NỘI DUNG CHÍNH */}
      <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">

        {activeCategory ? (
          <ProviderList providers={activeCategory.currentProviders} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse table-fixed">
              <thead>
                <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                  <th className="py-2.5 px-4 w-24">Mã ID</th>
                  <th className="py-2.5 px-3 w-3/5">Tên danh mục</th>
                  <th className="py-2.5 px-3 text-center w-44">Đối tác liên kết</th>
                  <th className="py-2.5 px-4 text-right w-32">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky/10 text-xs">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-sky/5 text-navy/80 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">{cat.id}</td>
                    <td className="py-2.5 px-3 font-bold text-navy text-[12px]">{cat.title}</td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => cat.totalProviders > 0 && setViewingCategoryId(cat.id)}
                        disabled={cat.totalProviders === 0}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded border transition-all ${
                          cat.totalProviders > 0
                            ? "bg-white text-teal border-sky/60 hover:bg-teal hover:text-white hover:border-teal cursor-pointer shadow-2xs"
                            : "text-navy/30 border-transparent bg-transparent cursor-not-allowed"
                        }`}
                      >
                        {cat.totalProviders > 0 ? `Xem ${cat.totalProviders} Đối tác` : "0 Đối tác"}
                      </button>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button className="text-teal/70 hover:text-navy p-1 hover:bg-sky/10 rounded transition-colors cursor-pointer">
                          <Edit2 size={12} />
                        </button>
                        <button
                          onClick={() => handleDelete(cat.id, cat.title)}
                          className="text-navy/30 hover:text-rose-600 p-1 hover:bg-rose-50 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>
    </div>
  );
};

export default ServiceCategoryManagement;