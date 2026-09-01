import {
    ArrowLeft,
    BadgeCheck,
    Building2,
    CalendarCheck2,
    ChevronRight,
    Grid2X2,
    Layers3,
    Mail,
    MapPin,
    PackageSearch,
    Phone,
    Star,
    Store,
    Users,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import { getPublicProviderProfile } from "../../../../api/ProviderApi";
import {
    getStoreCategoriesByProvider,
    getStoreServicesByCategory,
} from "../../../../api/StoreApi";
import ProviderServiceGrid from "../../../../components/admin/business/providers/detail/ProviderServiceGrid";
import { mockProviders } from "./ProvidersPage";

const API_BASE_URL = "http://localhost:8080";

const getImageUrl = (url) => {
    if (!url) return null;
    return url.startsWith("http") ? url : `${API_BASE_URL}${url}`;
};

const formatNumber = (value) => Number(value ?? 0).toLocaleString("vi-VN");

const mockProviderCategories = [
    { categoryId: 1, name: "Vệ sinh nhà" },
    { categoryId: 2, name: "Máy lạnh" },
    { categoryId: 3, name: "Sofa và nệm" },
    { categoryId: 4, name: "Tổng vệ sinh" },
];

const mockProviderServices = [
    { serviceId: 1001, categoryId: 1, name: "Vệ sinh nhà theo giờ", description: "Vệ sinh phòng khách, phòng ngủ, bếp và khu vực sinh hoạt.", imageUrl: "https://picsum.photos/seed/service-1001/700/700", originalMinPrice: 150000, ratingAvg: 4.9, ratingCount: 52, bookingCount: 86, estimatedDuration: "2 - 3 giờ" },
    { serviceId: 1002, categoryId: 1, name: "Vệ sinh căn hộ", description: "Vệ sinh căn hộ diện tích từ 40 đến 80m².", imageUrl: "https://picsum.photos/seed/service-1002/700/700", originalMinPrice: 350000, ratingAvg: 4.8, ratingCount: 34, bookingCount: 61, estimatedDuration: "3 - 4 giờ" },
    { serviceId: 1003, categoryId: 2, name: "Vệ sinh máy lạnh", description: "Làm sạch dàn lạnh, lưới lọc và kiểm tra hoạt động của máy.", imageUrl: "https://picsum.photos/seed/service-1003/700/700", originalMinPrice: 120000, ratingAvg: 4.7, ratingCount: 28, bookingCount: 49, estimatedDuration: "45 - 60 phút" },
    { serviceId: 1004, categoryId: 3, name: "Giặt sofa tại nhà", description: "Giặt sofa vải, khử mùi và làm sạch bụi bẩn.", imageUrl: "https://picsum.photos/seed/service-1004/700/700", originalMinPrice: 300000, ratingAvg: 4.6, ratingCount: 19, bookingCount: 37, estimatedDuration: "2 giờ" },
    { serviceId: 1005, categoryId: 3, name: "Vệ sinh nệm", description: "Hút bụi, giặt và khử khuẩn nệm tại nhà.", imageUrl: "https://picsum.photos/seed/service-1005/700/700", originalMinPrice: 250000, ratingAvg: 4.5, ratingCount: 15, bookingCount: 26, estimatedDuration: "1 - 2 giờ" },
    { serviceId: 1006, categoryId: 4, name: "Tổng vệ sinh sau xây dựng", description: "Vệ sinh chuyên sâu sau khi xây dựng hoặc sửa chữa.", imageUrl: "https://picsum.photos/seed/service-1006/700/700", originalMinPrice: 1200000, ratingAvg: 4.9, ratingCount: 16, bookingCount: 22, estimatedDuration: "6 - 8 giờ" },
];

export default function ProviderDetailPage() {
    const { profileId, providerId } = useParams();
    const { state } = useLocation();
    const id = profileId ?? providerId;
    const navigate = useNavigate();
    const stateProvider = useMemo(() => {
        const selectedProvider = state?.provider
            ?? mockProviders.find((item) => Number(item.providerId) === Number(providerId));

        return selectedProvider
            ? {
                ...selectedProvider,
                profileId: selectedProvider.providerId,
                shopName: selectedProvider.providerName,
                providerType: selectedProvider.providerType,
                ratingAvg: selectedProvider.rating,
                ratingCount: selectedProvider.reviewCount,
                fullAddress: selectedProvider.address,
                coverUrl: selectedProvider.coverUrl,
            }
            : null;
    }, [providerId, state?.provider]);
    const [provider, setProvider] = useState(stateProvider);
    const [categories, setCategories] = useState([]);
    const [services, setServices] = useState([]);
    const [activeCategory, setActiveCategory] = useState("all");
    const [activeTab, setActiveTab] = useState("INFORMATION");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    useEffect(() => {
        let cancelled = false;

        const loadProvider = async () => {
            if (!id) {
                setError("Không tìm thấy mã nhà cung cấp.");
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            if (providerId) {
                setProvider(stateProvider);
                setCategories(mockProviderCategories);
                setServices(mockProviderServices);
                setLoading(false);
                return;
            }

            try {
                const [profile, providerCategories] = await Promise.all([
                    getPublicProviderProfile(id),
                    getStoreCategoriesByProvider(id),
                ]);

                const categoryResults = await Promise.all(
                    providerCategories.map(async (category) => ({
                        categoryId: category.categoryId,
                        services: await getStoreServicesByCategory(category.categoryId),
                    }))
                );

                const providerServices = Array.from(
                    new Map(
                        categoryResults
                            .flatMap((result) => result.services)
                            .filter((service) => Number(service.providerId) === Number(id))
                            .map((service) => [service.serviceId, service])
                    ).values()
                );

                if (!cancelled) {
                    setProvider(profile);
                    setCategories(providerCategories);
                    setServices(providerServices);
                }
            } catch (loadError) {
                console.error("Load provider detail failed:", loadError);
                if (!cancelled) {
                    setProvider(stateProvider);
                    setCategories([]);
                    setServices([]);
                    setError(stateProvider ? "" : (
                        loadError?.response?.status === 404
                            ? "Nhà cung cấp không tồn tại hoặc đã bị gỡ."
                            : "Không thể tải thông tin nhà cung cấp. Vui lòng thử lại."
                    ));
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadProvider();
        return () => {
            cancelled = true;
        };
    }, [id, stateProvider]);

    const categoryCounts = useMemo(() => {
        return categories.reduce((counts, category) => {
            counts[category.categoryId] = services.filter(
                (service) => Number(service.categoryId) === Number(category.categoryId)
            ).length;
            return counts;
        }, {});
    }, [categories, services]);

    const visibleServices = activeCategory === "all"
        ? services
        : services.filter((service) => Number(service.categoryId) === Number(activeCategory));

    if (loading) {
        return <ProviderDetailShell><div className="py-24 text-center text-sm font-semibold text-teal">Đang tải thông tin nhà cung cấp...</div></ProviderDetailShell>;
    }

    if (error || !provider) {
        return (
            <ProviderDetailShell>
                <div className="mx-auto max-w-xl py-24 text-center">
                    <Store className="mx-auto h-12 w-12 text-sky" />
                    <h1 className="mt-4 text-xl font-extrabold text-navy">Không thể mở trang nhà cung cấp</h1>
                    <p className="mt-2 text-sm text-teal">{error}</p>
                    <button onClick={() => navigate(-1)} className="mt-6 inline-flex items-center gap-2 rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white">
                        <ArrowLeft size={16} /> Quay lại
                    </button>
                </div>
            </ProviderDetailShell>
        );
    }

    const isSuspended = provider.status === "SUSPENDED" || provider.isOpen === false;
    const location = [provider.fullAddress, provider.address, provider.ward, provider.province]
        .filter(Boolean)
        .join(", ");

    const tabs = [
        { key: "INFORMATION", label: "Thông tin" },
        { key: "SERVICES", label: "Dịch vụ", count: services.length },
        { key: "CATEGORIES", label: "Danh mục", count: categories.length },
    ];

    return (
        <ProviderDetailShell>
            <div className="mb-4 flex items-center justify-between gap-3">
                <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-bold text-teal transition hover:text-navy">
                    <ArrowLeft size={17} /> Nhà cung cấp
                </button>
                <span className="font-mono text-xs text-teal/70">ID: {provider.profileId || id}</span>
            </div>

            <header className="overflow-hidden rounded-xl border border-sky/50 bg-white shadow-sm">
                <div className="relative h-48 bg-sky/20 sm:h-56">
                    <img src={getImageUrl(provider.coverUrl) || "/service/dondep.jpg"} alt="Ảnh bìa nhà cung cấp" className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
                </div>
                <div className="px-5 pb-5 sm:px-7">
                    <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end">
                        <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl border-4 border-white bg-sky shadow-md">
                            {getImageUrl(provider.avatarUrl) ? <img src={getImageUrl(provider.avatarUrl)} alt={provider.shopName || "Nhà cung cấp"} className="h-full w-full object-cover" /> : <Building2 size={38} className="text-navy" />}
                        </div>
                        <div className="min-w-0 flex-1 pb-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="truncate text-2xl font-black text-navy">{provider.shopName || "Nhà cung cấp"}</h1>
                                <BadgeCheck size={20} className="shrink-0 text-emerald-500" />
                            </div>
                            <p className="mt-1 text-sm font-semibold text-teal">{provider.providerType === "ORGANIZATION" ? "Nhà cung cấp tổ chức" : "Nhà cung cấp cá nhân"}</p>
                        </div>
                        <span className={`mb-1 inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-bold ${isSuspended ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                            <span className={`mr-2 h-2 w-2 rounded-full ${isSuspended ? "bg-amber-500" : "bg-emerald-500"}`} />
                            {isSuspended ? "Tạm ngưng" : "Đang hoạt động"}
                        </span>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-sky/20 pt-4 text-sm text-teal">
                        <span className="inline-flex items-center gap-1.5 font-bold text-amber-600"><Star size={16} fill="currentColor" /> {Number(provider.ratingAvg ?? 0).toFixed(1)} <span className="font-normal text-teal">({formatNumber(provider.ratingCount)} đánh giá)</span></span>
                        <span className="inline-flex items-center gap-1.5"><CalendarCheck2 size={16} /> {formatNumber(provider.bookingCount)} lượt đặt</span>
                        {provider.providerType === "ORGANIZATION" && <span className="inline-flex items-center gap-1.5"><Users size={16} /> {formatNumber(provider.staffCount)} nhân viên</span>}
                    </div>
                </div>
                <nav className="flex overflow-x-auto border-t border-sky/20 px-3 sm:px-5" aria-label="Thông tin nhà cung cấp">
                    {tabs.map((tab) => <button key={tab.key} type="button" onClick={() => setActiveTab(tab.key)} className={`relative shrink-0 px-4 py-4 text-sm font-bold transition ${activeTab === tab.key ? "text-navy" : "text-teal/65 hover:text-navy"}`}>
                        {tab.label}{tab.count !== undefined && <span className="ml-1.5 text-xs font-semibold text-teal/60">({tab.count})</span>}
                        {activeTab === tab.key && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-navy" />}
                    </button>)}
                </nav>
            </header>

            <main className="mt-5">
                {activeTab === "INFORMATION" && <InformationPanel provider={provider} location={location} />}
                {activeTab === "CATEGORIES" && <CategoryPanel categories={categories} categoryCounts={categoryCounts} onSelect={(categoryId, categoryName) => navigate(`/admin/business/providers/${id}/categories/${categoryId}`, { state: { provider, categoryName } })} />}
                {activeTab === "SERVICES" && <section className="rounded-xl border border-sky/40 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-teal/65">Danh sách cung cấp</p><h2 className="mt-1 text-xl font-black text-navy">Dịch vụ của nhà cung cấp</h2></div><span className="text-sm font-semibold text-teal">{visibleServices.length} dịch vụ</span></div>
                    <div className="mt-5 flex gap-2 overflow-x-auto border-b border-sky/20 pb-3">
                        <CategoryButton active={activeCategory === "all"} onClick={() => setActiveCategory("all")}><Grid2X2 size={16} /> Tất cả</CategoryButton>
                        {categories.map((category) => <CategoryButton key={category.categoryId} active={Number(activeCategory) === Number(category.categoryId)} onClick={() => setActiveCategory(category.categoryId)}>{category.name ?? category.categoryName}</CategoryButton>)}
                    </div>
                    {visibleServices.length ? <div className="mt-5"><ProviderServiceGrid services={visibleServices} providerId={id} onPressService={(service) => navigate(`/admin/business/providers/${id}/services/${service.serviceId}`, { state: { provider, service } })} /></div> : <EmptySection title="Chưa có dịch vụ" text="Loại dịch vụ này chưa có gói dịch vụ nào." />}
                </section>}
            </main>
        </ProviderDetailShell>
    );
}

function InformationPanel({ provider, location }) {
    const information = [
        { icon: Store, label: "Tên nhà cung cấp", value: provider.shopName },
        { icon: Phone, label: "Số điện thoại", value: provider.shopPhone || provider.phone },
        { icon: Mail, label: "Email", value: provider.ownerEmail || provider.email },
        { icon: MapPin, label: "Địa chỉ", value: location },
        { icon: CalendarCheck2, label: "Ngày tham gia", value: provider.joinedAt || "Đang cập nhật" },
    ];

    return (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <section className="rounded-xl border border-sky/40 bg-white shadow-sm">
                <div className="border-b border-sky/20 px-5 py-4 sm:px-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-teal/65">Hồ sơ nhà cung cấp</p>
                    <h2 className="mt-1 text-xl font-black text-navy">Thông tin chi tiết</h2>
                </div>
                <div className="grid gap-x-8 px-5 py-2 sm:grid-cols-2 sm:px-6">
                    {information.map((item) => <InfoRow key={item.label} icon={item.icon} label={item.label} value={item.value || "Đang cập nhật"} />)}
                </div>
                <div className="border-t border-sky/20 px-5 py-5 sm:px-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-teal/65">Giới thiệu</p>
                    <p className="mt-2 max-w-3xl text-sm leading-7 text-teal">{provider.description || "Nhà cung cấp chưa cập nhật phần giới thiệu."}</p>
                </div>
            </section>

            <section className="rounded-xl border border-sky/40 bg-white p-5 shadow-sm sm:p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-teal/65">Chủ sở hữu</p>
                <div className="mt-4 flex items-center gap-3 border-b border-sky/20 pb-5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-sky text-navy"><Building2 size={22} /></div>
                    <div className="min-w-0"><p className="truncate font-black text-navy">{provider.ownerFullName || provider.ownerName || "Đang cập nhật"}</p><p className="mt-1 truncate text-xs text-teal">{provider.ownerEmail || provider.email || "Chưa có email"}</p></div>
                    <ChevronRight size={18} className="ml-auto shrink-0 text-teal/60" />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3">
                    <StatTile label="Đánh giá" value={Number(provider.ratingAvg ?? 0).toFixed(1)} icon={Star} />
                    <StatTile label="Lượt đặt" value={formatNumber(provider.bookingCount)} icon={CalendarCheck2} />
                    <StatTile label="Dịch vụ" value={formatNumber(provider.serviceCount ?? 0)} icon={PackageSearch} />
                    <StatTile label="Nhân viên" value={formatNumber(provider.staffCount)} icon={Users} />
                </div>
            </section>
        </div>
    );
}

function CategoryPanel({ categories, categoryCounts, onSelect }) {
    return (
        <section className="max-w-4xl rounded-xl border border-sky/40 bg-white shadow-sm">
            <div className="border-b border-sky/20 px-5 py-4 sm:px-6"><p className="text-xs font-bold uppercase tracking-wider text-teal/65">Phân loại dịch vụ</p><h2 className="mt-1 text-xl font-black text-navy">Danh mục</h2></div>
            {categories.length ? <div>{categories.map((category, index) => <button key={category.categoryId} type="button" onClick={() => onSelect(category.categoryId, category.name ?? category.categoryName)} className={`flex w-full items-center gap-4 px-5 py-4 text-left transition hover:bg-[#F8FAFC] sm:px-6 ${index < categories.length - 1 ? "border-b border-sky/20" : ""}`}>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky/60 text-navy"><Layers3 size={21} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-black text-navy">{category.name ?? category.categoryName}</span><span className="mt-1 block text-xs text-teal">{categoryCounts[category.categoryId] ?? 0} dịch vụ</span></span><ChevronRight size={19} className="text-teal/60" />
            </button>)}</div> : <EmptySection title="Chưa có danh mục" text="Nhà cung cấp chưa đăng ký danh mục dịch vụ." />}
        </section>
    );
}

function StatTile({ icon: Icon, label, value }) {
    return <div className="rounded-lg bg-[#F8FAFC] px-3 py-3"><Icon size={16} className="text-teal" /><p className="mt-2 text-lg font-black text-navy">{value}</p><p className="text-xs text-teal/75">{label}</p></div>;
}

function ProviderDetailShell({ children }) {
    return <div className="min-h-screen bg-[#F5EFEB] pb-12"><div className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-10">{children}</div></div>;
}

function InfoRow({ icon: Icon, label, value }) {
    return <div className="flex items-start gap-3"><Icon size={18} className="mt-0.5 shrink-0 text-teal" /><div><p className="text-xs font-bold uppercase tracking-wide text-teal/70">{label}</p><p className="mt-1 font-semibold text-navy">{value}</p></div></div>;
}

function CategoryButton({ active, onClick, children }) {
    return <button type="button" onClick={onClick} className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-bold ${active ? "border-navy bg-navy text-white" : "border-sky/40 bg-white text-navy hover:bg-beige"}`}>{children}</button>;
}

function EmptySection({ title, text }) {
    return <div className="mt-5 rounded-xl bg-beige/60 px-5 py-10 text-center"><p className="font-bold text-navy">{title}</p><p className="mt-1 text-sm text-teal">{text}</p></div>;
}
