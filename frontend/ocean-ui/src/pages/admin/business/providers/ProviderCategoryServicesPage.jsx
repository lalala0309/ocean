import { ArrowLeft, PackageSearch } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { getStoreServicesByCategory } from "../../../../api/StoreApi";
import ProviderServiceGrid from "../../../../components/admin/business/providers/detail/ProviderServiceGrid";

const mockServices = [
    { serviceId: 1001, categoryId: 1, name: "Vệ sinh nhà theo giờ", description: "Vệ sinh phòng khách, phòng ngủ, bếp và khu vực sinh hoạt.", imageUrl: "https://picsum.photos/seed/service-1001/700/700", originalMinPrice: 150000, ratingAvg: 4.9, ratingCount: 52, bookingCount: 86 },
    { serviceId: 1002, categoryId: 1, name: "Vệ sinh căn hộ", description: "Vệ sinh căn hộ diện tích từ 40 đến 80m².", imageUrl: "https://picsum.photos/seed/service-1002/700/700", originalMinPrice: 350000, ratingAvg: 4.8, ratingCount: 34, bookingCount: 61 },
    { serviceId: 1003, categoryId: 2, name: "Vệ sinh máy lạnh", description: "Làm sạch dàn lạnh, lưới lọc và kiểm tra máy.", imageUrl: "https://picsum.photos/seed/service-1003/700/700", originalMinPrice: 120000, ratingAvg: 4.7, ratingCount: 28, bookingCount: 49 },
    { serviceId: 1004, categoryId: 3, name: "Giặt sofa tại nhà", description: "Giặt sofa vải, khử mùi và làm sạch bụi bẩn.", imageUrl: "https://picsum.photos/seed/service-1004/700/700", originalMinPrice: 300000, ratingAvg: 4.6, ratingCount: 19, bookingCount: 37 },
];

export default function ProviderCategoryServicesPage() {
    const { providerId, categoryId } = useParams();
    const { state } = useLocation();
    const navigate = useNavigate();
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        getStoreServicesByCategory(categoryId)
            .then((items) => {
                const filtered = items.filter((item) => Number(item.providerId) === Number(providerId));
                if (active) setServices(filtered.length ? filtered : mockServices.filter((item) => Number(item.categoryId) === Number(categoryId)));
            })
            .catch(() => {
                if (active) setServices(mockServices.filter((item) => Number(item.categoryId) === Number(categoryId)));
            })
            .finally(() => active && setLoading(false));
        return () => { active = false; };
    }, [categoryId, providerId]);

    const categoryName = state?.categoryName || `Danh mục ${categoryId}`;

    return (
        <div className="min-h-screen bg-[#F5EFEB]">
            <div className="bg-navy px-4 py-4 text-white sm:px-8">
                <div className="mx-auto flex max-w-[1440px] items-center gap-3">
                    <button type="button" onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 hover:bg-white/25"><ArrowLeft size={21} /></button>
                    <div><p className="text-xs font-bold uppercase tracking-wider text-white/60">Danh mục dịch vụ</p><h1 className="text-xl font-black">{categoryName}</h1></div>
                </div>
            </div>
            <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-8">
                <div className="mb-5 flex items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-teal/65">Nhà cung cấp #{providerId}</p><h2 className="mt-1 text-2xl font-black text-navy">Tất cả dịch vụ</h2></div><span className="text-sm font-semibold text-teal">{services.length} dịch vụ</span></div>
                {loading ? <div className="rounded-xl border border-sky/40 bg-white py-20 text-center font-semibold text-teal">Đang tải dịch vụ...</div> : services.length ? <ProviderServiceGrid services={services} providerId={providerId} onPressService={(service) => navigate(`/admin/business/providers/${providerId}/services/${service.serviceId}`, { state: { provider: state?.provider, service } })} /> : <div className="rounded-xl border border-sky/40 bg-white py-20 text-center"><PackageSearch className="mx-auto text-teal/60" size={36} /><p className="mt-3 font-black text-navy">Chưa có dịch vụ</p><p className="mt-1 text-sm text-teal">Nhà cung cấp chưa tạo dịch vụ nào trong danh mục này.</p></div>}
            </main>
        </div>
    );
}
