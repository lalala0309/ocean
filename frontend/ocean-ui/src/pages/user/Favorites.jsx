import React, { useState, useEffect } from 'react';
import { useNavigate } from "react-router-dom";
import {
    Trash2,
    ShoppingBag,
    Store,
    CalendarCheck,
    ChevronRight,
    X,
    Tag
} from 'lucide-react';

import {
  getFavoriteServices,
  removeFavoriteService,
} from "../../api/favoriteApi";

export default function App() {

    const navigate = useNavigate();

    const [favorites, setFavorites] = useState([]);
    const [selectedProviderId, setSelectedProviderId] = useState('all');

    // State quản lý thông báo thành công (Toast notification)
    const [toastMessage, setToastMessage] = useState(null);

    const loadFavorites = async () => {
        try {
            const data = await getFavoriteServices();

            const grouped = {};

            data.forEach((item) => {
                const providerId = item.providerId || "unknown";

                if (!grouped[providerId]) {
                    grouped[providerId] = {
                        providerId,
                        providerName: item.providerName,
                        role: item.parentCategoryName || item.categoryName || "Dịch vụ tại nhà",
                        avatar: item.providerAvatar
                            ? `http://localhost:8080${item.providerAvatar}`
                            : "",
                        services: [],
                    };
                }

                grouped[providerId].services.push({
                    id: item.serviceId,
                    title: item.serviceName,
                    type: item.categoryName || "DỊCH VỤ",

                    minPrice: item.minPrice,
                    packageCount: item.packageCount,

                    desc: item.shortDescription || "Chưa có mô tả",

                    image: item.serviceImageUrl
                        ? `http://localhost:8080${item.serviceImageUrl}`
                        : "",
                });
            });

            setFavorites(Object.values(grouped));
        } catch (error) {
            console.error("Lỗi tải danh sách yêu thích:", error);
            showToast("Không thể tải danh sách yêu thích.");
        }
    };

    useEffect(() => {
        loadFavorites();
    }, []);

    // Tính tổng số dịch vụ hiện có trên toàn bộ danh sách yêu thích
    const totalAllServicesCount = favorites.reduce((sum, p) => sum + p.services.length, 0);

    // Lấy danh sách dịch vụ hiển thị ở cột bên phải dựa trên bộ lọc nhà cung cấp
    const displayedServices = favorites.flatMap(provider => {
        if (selectedProviderId !== 'all' && provider.providerId !== selectedProviderId) {
            return [];
        }
        return provider.services.map(service => ({
            ...service,
            providerId: provider.providerId,
            providerName: provider.providerName,
            providerAvatar: provider.avatar,
            providerRole: provider.role
        }));
    });

    // Thao tác xóa dịch vụ
    const handleRemoveService = async (providerId, serviceId) => {
        try {
            await removeFavoriteService(serviceId);

            setFavorites((prev) =>
                prev
                    .map((provider) => ({
                        ...provider,
                        services: provider.services.filter(
                            (service) => Number(service.id) !== Number(serviceId)
                        ),
                    }))
                    .filter((provider) => provider.services.length > 0)
            );

            showToast("Đã xóa dịch vụ khỏi danh mục yêu thích.");
        } catch (error) {
            console.error("Lỗi xóa yêu thích:", error);
            showToast("Không thể xóa dịch vụ.");
        }
    };

    // Thao tác xóa nhà cung cấp trống
    const handleRemoveProvider = (e, providerId) => {
        e.stopPropagation();
        const updated = favorites.filter(p => p.providerId !== providerId);
        setFavorites(updated);

        if (selectedProviderId === providerId) {
            setSelectedProviderId('all');
        }
        showToast("Đã xóa đối tác khỏi danh sách yêu thích.");
    };

    // Thao tác hiển thị Toast thông báo
    const showToast = (message) => {
        setToastMessage(message);
        setTimeout(() => {
            setToastMessage(null);
        }, 4000);
    };

    // Xử lý đặt lịch
    const handleGoToServiceDetail = (service) => {
        navigate(`/user/service/${service.id}`);
    };

    const getInitials = (name) => {
        return name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
    };

    return (
        <div className="bg-[#F5EFEB] h-[600px] overflow-hidden text-[#2F416D] pt-3 pb-5 antialiased font-sans flex flex-col justify-between">

            {/* THANH TOAST THÔNG BÁO CAO CẤP */}
            {toastMessage && (
                <div className="fixed top-4 right-4 z-50 bg-[#2F416D] text-[#F5EFEB] px-4 py-3 rounded-2xl shadow-lg border border-[#587C8D]/20 max-w-sm animate-bounce flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span className="text-xs font-semibold">{toastMessage}</span>
                    <button onClick={() => setToastMessage(null)} className="text-[#CBD9E6] hover:text-white ml-auto">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* BỐ CỤC CHÍNH (Tỷ lệ 1:3) */}
            <div className="max-w-7xl w-full mx-auto flex-1">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 items-start">

                    {/* CỘT TRÁI (25%): BỘ LỌC DANH SÁCH ĐỐI TÁC (CÓ THANH CUỘN) */}
                    <div className="lg:col-span-1">
                        <div className="bg-white p-3 rounded-2xl border border-[#CBD9E6]/40 shadow-xs">
                            <div className="flex justify-between items-center px-1 mb-2.5">
                                <h2 className="text-[10px] font-black text-[#587C8D] uppercase">
                                    Danh sách nhà cung cấp dịch vụ ({favorites.length})
                                </h2>
                            </div>

                            {/* Thiết lập chiều cao và cuộn dọc độc lập cho danh sách đối tác */}
                            <div className="space-y-1 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
                                {/* Lựa chọn hiển thị toàn bộ dịch vụ */}
                                <button
                                    onClick={() => setSelectedProviderId('all')}
                                    className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between text-xs ${selectedProviderId === 'all'
                                        ? 'bg-[#2F416D] text-white font-bold shadow-xs'
                                        : 'text-[#2F416D] hover:bg-[#F5EFEB]/50 border border-transparent'
                                        }`}
                                    >
                                    <span className="flex items-center gap-2">
                                        <Store className="w-4 h-4" />
                                        <span>Tất cả nhà cung cấp dịch vụ</span>
                                    </span>

                                </button>

                                {/* Vòng lặp danh sách các nhà cung cấp */}
                                {favorites.map((provider) => {
                                    const isSelected = selectedProviderId === provider.providerId;
                                    const serviceCount = provider.services.length;

                                    return (
                                        <div
                                            key={provider.providerId}
                                            onClick={() => setSelectedProviderId(provider.providerId)}
                                            className={`group w-full text-left px-2.5 py-2 rounded-xl transition-all flex items-center justify-between cursor-pointer border ${isSelected
                                                ? 'bg-white border-[#2F416D] ring-2 ring-[#CBD9E6]/40 shadow-xs font-bold'
                                                : 'bg-transparent border-transparent hover:bg-[#F5EFEB]/30'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="relative w-8.5 h-8.5 rounded-full overflow-hidden bg-[#F5EFEB] flex items-center justify-center border border-[#CBD9E6]/40 flex-shrink-0 shadow-xs">
                                                    {provider.avatar ? (
                                                        <img src={provider.avatar} alt={provider.providerName} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span className="text-[11px] font-bold text-[#587C8D]">{getInitials(provider.providerName)}</span>
                                                    )}
                                                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                                                </div>

                                                <div className="min-w-0">
                                                    <p className={`text-xs truncate leading-tight ${isSelected ? 'text-[#2F416D]' : 'text-[#2F416D]/90 font-semibold'}`}>
                                                        {provider.providerName}
                                                    </p>
                                                    <p className="text-[10px] text-[#587C8D] truncate mt-0.5 font-normal">{provider.role}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1 flex-shrink-0 pl-1">
                                                {serviceCount > 0 ? (
                                                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${isSelected ? 'bg-[#CBD9E6]/40 text-[#2F416D]' : 'bg-[#F5EFEB] text-[#587C8D]'}`}>
                                                        {serviceCount}
                                                    </span>
                                                ) : (
                                                    <button
                                                        onClick={(e) => handleRemoveProvider(e, provider.providerId)}
                                                        className="p-1 text-[#587C8D] hover:text-rose-500 rounded-md hover:bg-rose-50 transition-colors"
                                                        title="Xóa đối tác không có dịch vụ"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                )}
                                                <ChevronRight className={`w-3 h-3 text-[#CBD9E6] group-hover:text-[#587C8D] transition-colors ${isSelected ? 'text-[#2F416D]' : ''}`} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* CỘT PHẢI (75%): DANH SÁCH CÁC GÓI DỊCH VỤ CHI TIẾT (BỔ SUNG KHUNG VIỀN BAO QUANH) */}
                    <div className="lg:col-span-3">
                        <div className="bg-white p-3 rounded-2xl border border-[#CBD9E6]/40 shadow-xs">

                            {/* Thanh thông tin bộ lọc phía trong khung viền */}
                            <div className="flex justify-between items-center bg-[#CBD9E6]/30 px-4 py-2 rounded-xl text-[10px] font-bold text-[#587C8D] uppercase mb-3">
                                <span>Danh mục dịch vụ yêu thích</span>
                            </div>

                            {/* Cân chỉnh chiều cao cuộn max-h-[490px] để cân xứng hoàn hảo với khung viền mới */}
                            <div className="max-h-[500px] overflow-y-auto pr-1 space-y-2 scrollbar-thin">
                                {displayedServices.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-2">
                                        {displayedServices.map((service) => (
                                            <div
                                                key={service.id}
                                                className="bg-[#F5EFEB]/30 rounded-2xl p-3 sm:p-4 border border-[#CBD9E6]/20 shadow-xs hover:bg-[#F5EFEB]/50 transition-all duration-300 flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center"
                                            >
                                                <div className="flex items-start gap-4 flex-1 min-w-0">
                                                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-[#CBD9E6]/30 flex-shrink-0">
                                                        {service.image ? (
                                                            <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-[#587C8D]/40">
                                                                <Tag className="w-6 h-6" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="space-y-1 flex-1 min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="text-[9px] font-bold bg-tealtext-white py-0.2 rounded uppercase">
                                                                {service.type}
                                                            </span>
                                                            {selectedProviderId === 'all' && (
                                                                <span className="text-[10px] text-[#587C8D] font-bold flex items-center gap-1">
                                                                    • {service.providerName}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <h3 className="font-extrabold text-sm sm:text-base text-[#2F416D] leading-snug tracking-tight">
                                                            {service.title}
                                                        </h3>

                                                        <p className="text-xs text-[#587C8D] line-clamp-2 leading-relaxed font-normal">
                                                            {service.desc}
                                                        </p>

                                                        <div className="flex items-center gap-3 pt-0.5">
                                                            <span className="text-[11px] text-[#587C8D] font-semibold">
                                                                {service.packageCount || 0} gói dịch vụ
                                                            </span>

                                                            <span className="text-sm font-black text-red-500">
                                                                {service.minPrice
                                                                    ? `Giá chỉ từ ${Number(service.minPrice).toLocaleString("vi-VN")}đ`
                                                                    : ""}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center w-full sm:w-auto gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#CBD9E6]/20 flex-shrink-0">
                                                    <button
                                                        onClick={() => handleRemoveService(service.providerId, service.id)}
                                                        className="p-2 text-[#587C8D] hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all order-2 sm:order-1 cursor-pointer"
                                                        title="Xóa dịch vụ này khỏi danh sách yêu thích"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>

                                                    <button
                                                        onClick={() => handleGoToServiceDetail(service)}
                                                        className="flex items-center gap-1.5 bg-[#2F416D] hover:bg-[#2F416D]/90 text-white text-[11px] font-bold px-3.5 py-2 rounded-xl shadow-xs active:scale-95 transition-all order-1 sm:order-2 cursor-pointer w-auto justify-center"
                                                    >
                                                        <CalendarCheck className="w-3.5 h-3.5" /> Đặt dịch vụ ngay
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-16 bg-[#F5EFEB]/20 rounded-3xl border border-[#CBD9E6]/30 shadow-xs space-y-3">
                                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto text-[#587C8D]/40">
                                            <ShoppingBag className="w-6 h-6" />
                                        </div>
                                        <div className="space-y-0.5">
                                            <p className="text-[#2F416D] font-bold text-sm">Không tìm thấy dịch vụ yêu thích</p>
                                            <p className="text-xs text-[#587C8D] max-w-xs mx-auto px-4">
                                                Nhà cung cấp này hiện tại chưa có dịch vụ nào trong danh sách yêu thích.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
}