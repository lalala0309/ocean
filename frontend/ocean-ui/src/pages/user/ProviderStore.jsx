import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Flame,
    Grid2X2,
    MessageCircle,
    Plus,
    Star
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getStoreCategoriesByProvider,
    getStoreServicesByCategory
} from "../../api/StoreApi";

import { getPublicProviderProfile } from "../../api/ProviderApi";

import ProviderServiceCard from "../../components/card/ProviderServiceCard";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";

const API_BASE_URL = "http://localhost:8080";

function getImageUrl(url) {
    if (!url) return null;
    if (url.startsWith("http")) return url;
    return `${API_BASE_URL}${url}`;
}


export default function ProviderStore() {
    const { profileId } = useParams();
    const navigate = useNavigate();
    const [selectedService, setSelectedService] = useState("all");
    const [categoryPage, setCategoryPage] = useState(0);
    const [favoriteIds, setFavoriteIds] = useState(new Set());
    const [store, setStore] = useState(null);
    const [categories, setCategories] = useState([]);
    const [services, setServices] = useState([]);
    const [allProviderServices, setAllProviderServices] = useState([]);
    const [serviceCounts, setServiceCounts] = useState({});
    const [loading, setLoading] = useState(true);

    const filterServicesByProvider = (list) => {
        return list.filter(
            (service) => Number(service.providerId) === Number(profileId)
        );
    };

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [profileId]);

    useEffect(() => {
        const loadStore = async () => {
            try {
                const [providerProfile, providerCategories] = await Promise.all([
                    getPublicProviderProfile(profileId),
                    getStoreCategoriesByProvider(profileId),
                ]);

                setStore(providerProfile);
                setCategories(providerCategories);
                setSelectedService("all");
                setCategoryPage(0);

                if (providerCategories.length === 0) {
                    setServiceCounts({});
                    setAllProviderServices([]);
                    setServices([]);
                    return;
                }

                /*
                 * Mỗi danh mục chỉ gọi API một lần.
                 * Kết quả này được dùng đồng thời để:
                 * - đếm số dịch vụ theo danh mục;
                 * - tạo danh sách tất cả dịch vụ;
                 * - lấy các dịch vụ đang giảm giá.
                 */
                const categoryResults = await Promise.all(
                    providerCategories.map(async (category) => {
                        const categoryServices = await getStoreServicesByCategory(
                            category.categoryId
                        );

                        return {
                            categoryId: category.categoryId,
                            services: filterServicesByProvider(categoryServices),
                        };
                    })
                );

                const counts = Object.fromEntries(
                    categoryResults.map(({ categoryId, services }) => [
                        categoryId,
                        services.length,
                    ])
                );

                /*
                 * Loại trùng trong trường hợp một dịch vụ xuất hiện
                 * ở nhiều response danh mục.
                 */
                const uniqueServices = Array.from(
                    new Map(
                        categoryResults
                            .flatMap(({ services }) => services)
                            .map((service) => [service.serviceId, service])
                    ).values()
                );

                setServiceCounts(counts);
                setAllProviderServices(uniqueServices);
                setServices(uniqueServices);
            } catch (error) {
                console.error("Load store failed:", error);
                setServiceCounts({});
                setAllProviderServices([]);
                setServices([]);
            } finally {
                setLoading(false);
            }
        };

        setLoading(true);
        loadStore();
    }, [profileId]);

    const discountServices = allProviderServices.filter(
        (service) =>
            service?.hasDiscount === true &&
            service?.isActive !== false &&
            service?.discountedMinPrice != null
    );

    const mapServiceToCardItem = (item) => ({
        id: item.serviceId,
        serviceId: item.serviceId,
        title: item.name,
        image: getImageUrl(item.imageUrl) || "/service/dondep.jpg",
        rating: item.ratingAvg ?? item.rating ?? store?.ratingAvg ?? 0,
        reviewCount: item.ratingCount ?? store?.ratingCount ?? 0,
        bookingCount: item.bookingCount ?? item.booked ?? 0,
        categoryName: item.categoryName?.trim(),
        parentCategoryName: item.parentCategoryName?.trim(),
        price: item.hasDiscount
            ? `${Number(item.discountedMinPrice ?? 0).toLocaleString("vi-VN")}đ`
            : item.originalMinPrice != null
                ? `${Number(item.originalMinPrice).toLocaleString("vi-VN")}đ`
                : item.price || "Liên hệ",
        oldPrice:
            item.hasDiscount && item.originalMinPrice != null
                ? `${Number(item.originalMinPrice).toLocaleString("vi-VN")}đ`
                : item.oldPrice,
        badge: item.tag,
        providerStatus: store?.status,
        isOpen: store?.isOpen,
        providerProfileId: profileId,
        isDiscount: item.hasDiscount ?? item.isDiscount,
        discountType: item.discountType,
        discountPercent: item.discountPercent,
        discountValue: item.discountValue,
    });

    const categoryItems = [
        { id: "all", name: "Tất cả dịch vụ", count: null, image: null },
        ...categories.map((item) => ({
            id: item.categoryId,
            name: item.name,
            count: serviceCounts[item.categoryId] ?? 0,
            image: "/service/spathucung.jpg",
        })),
    ];


    const ITEMS_PER_PAGE = 5;

    const visibleCategories = categoryItems.slice(
        categoryPage * ITEMS_PER_PAGE,
        categoryPage * ITEMS_PER_PAGE + ITEMS_PER_PAGE
    );

    const canPrev = categoryPage > 0;
    const canNext = (categoryPage + 1) * ITEMS_PER_PAGE < categoryItems.length;

    const selectedCategory = categories.find(
        (item) => item.categoryId === selectedService
    );

    useEffect(() => {
        const loadFavorites = async () => {
            try {
                const data = await getFavoriteServices();
                setFavoriteIds(new Set(data.map((item) => item.serviceId)));
            } catch (error) {
                console.error("Load favorites failed:", error);
            }
        };

        loadFavorites();
    }, []);

    const handleToggleFavorite = async (serviceId) => {
        try {
            if (favoriteIds.has(serviceId)) {
                await removeFavoriteService(serviceId);

                setFavoriteIds((prev) => {
                    const next = new Set(prev);
                    next.delete(serviceId);
                    return next;
                });
            } else {
                await addFavoriteService(serviceId);

                setFavoriteIds((prev) => {
                    const next = new Set(prev);
                    next.add(serviceId);
                    return next;
                });
            }
        } catch (error) {
            console.error("Toggle favorite failed:", error);
        }
    };

    if (loading) {
        return (
            <div className="p-10 text-center">
                Đang tải cửa hàng...
            </div>
        );
    }


    return (
        <div className="min-h-screen bg-beige/50 pb-8 select-none">
            <main className="mx-auto w-full max-w-[1780px] px-4 sm:px-6 xl:px-40 pt-3">
                <div className="rounded-md border border-sky/20 bg-white p-4 shadow-sm">
                    {/* Shop header */}
                    <section className="overflow-hidden rounded-md border border-sky/25 bg-white shadow-sm">
                        <div className="relative h-[250px] overflow-hidden">
                            <img
                                src={getImageUrl(store?.coverUrl) || "/service/dondep.jpg"}
                                alt={store?.shopName || "Cửa hàng"}
                                className="h-full w-full object-cover object-center"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-white/70 via-white/25 to-navy/10" />
                        </div>

                        <div className="px-7 pb-5">
                            <div className="-mt-4 flex items-center justify-between gap-4">
                                <div className="flex items-start gap-4">
                                    <div className="relative z-20 h-[110px] w-[110px] shrink-0 rounded-full border-[5px] border-white bg-white p-1 shadow-lg">
                                        <img
                                            src={getImageUrl(store?.avatarUrl) || "/avata-provider/dondep.jpg"}
                                            alt={store?.shopName || "Cửa hàng"}
                                            className="h-full w-full rounded-full object-cover"
                                        />
                                    </div>

                                    <div className="pt-7">

                                        <h1 className="text-[24px] font-extrabold leading-tight text-navy">
                                            {store?.shopName || "Cửa hàng"}
                                        </h1>

                                        <p className="mt-1 text-[13px] text-teal">
                                            {store?.description || "Cửa hàng chưa cập nhật mô tả"}
                                        </p>

                                        <div className="mt-2 flex flex-wrap items-center gap-4 text-[12px] text-slate-600">

                                            {/* Rating */}
                                            <span className="flex items-center gap-1">
                                                <Star size={14} className="text-amber-500 fill-amber-400" />
                                                {store?.ratingAvg ?? 0}
                                                <span className="text-slate-500">
                                                    ({store?.ratingCount ?? 0} đánh giá)
                                                </span>
                                            </span>

                                            {/* Phone */}
                                            {/* Booking */}
                                            <span className="flex items-center gap-1">
                                                <Star size={14} className="text-blue-500" />
                                                {store?.bookingCount ?? 0} lượt đặt
                                            </span>

                                            {/* Status */}
                                            <span className="flex items-center gap-1 font-semibold">
                                                <span
                                                    className={`h-2.5 w-2.5 rounded-full ${store?.status === "SUSPENDED"
                                                        ? "bg-amber-500"
                                                        : "bg-emerald-500"
                                                        }`}
                                                />

                                                <span
                                                    className={
                                                        store?.status === "SUSPENDED"
                                                            ? "text-amber-600"
                                                            : "text-emerald-600"
                                                    }
                                                >
                                                    {store?.status === "SUSPENDED"
                                                        ? "Tạm ngưng hoạt động"
                                                        : "Đang hoạt động"}
                                                </span>
                                            </span>

                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button className="rounded-xl border border-sky/30 bg-white px-5 py-2.5 text-[13px] font-bold text-navy shadow-sm hover:bg-beige">
                                        <MessageCircle className="mr-1.5 inline h-4 w-4" />
                                        Nhắn tin
                                    </button>

                                    <button className="rounded-xl bg-navy px-5 py-2.5 text-[13px] font-bold text-white shadow-sm hover:opacity-90">
                                        <Plus className="mr-1.5 inline h-4 w-4" />
                                        Theo dõi
                                    </button>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Tabs */}
                    <div className="mt-3 flex gap-8 border-b border-sky/20 px-1 text-[13px] font-bold text-navy">
                        {["Giới thiệu", "Dịch vụ", "Đánh giá", "Thông tin"].map(
                            (tab, index) => (
                                <button
                                    key={tab}
                                    className={`pb-3 ${index === 1
                                        ? "border-b-2 border-navy text-navy"
                                        : "text-navy/45"
                                        }`}
                                >
                                    {tab}
                                </button>
                            )
                        )}
                    </div>
                    {/* Service categories */}
                    <>
                        <section className="mt-5 rounded-md border border-sky/20 bg-white p-4 shadow-sm">
                            <div className="mb-3 flex items-center justify-between">
                                <h2 className="text-[18px] font-extrabold text-navy">
                                    Danh mục dịch vụ
                                </h2>

                                <div className="flex gap-2">
                                    <button
                                        disabled={!canPrev}
                                        onClick={() => setCategoryPage((prev) => prev - 1)}
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border ${canPrev
                                            ? "border-sky/30 bg-white text-navy hover:bg-beige"
                                            : "border-sky/20 bg-gray-50 text-navy/25"
                                            }`}
                                    >
                                        <ChevronLeft size={17} />
                                    </button>

                                    <button
                                        disabled={!canNext}
                                        onClick={() => setCategoryPage((prev) => prev + 1)}
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border ${canNext
                                            ? "border-sky/30 bg-white text-navy hover:bg-beige"
                                            : "border-sky/20 bg-gray-50 text-navy/25"
                                            }`}
                                    >
                                        <ChevronRight size={17} />
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-5 gap-5">
                                {visibleCategories.map((item) => {
                                    const isAll = item.id === "all";

                                    return (
                                        <button
                                            key={item.id}
                                            onClick={async () => {
                                                setSelectedService(item.id);

                                                if (item.id === "all") {
                                                    setServices(allProviderServices);
                                                    return;
                                                }

                                                const serviceData = await getStoreServicesByCategory(item.id);
                                                setServices(filterServicesByProvider(serviceData));
                                            }}
                                            className={`flex h-[72px] items-center rounded-xl border bg-white px-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${selectedService === item.id
                                                ? "border-blue-500 ring-1 ring-blue-500/40"
                                                : "border-sky/30"
                                                }`}
                                        >
                                            {isAll ? (
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                                                        <Grid2X2 size={22} />
                                                    </div>

                                                    <div>
                                                        <p className="text-[14px] font-extrabold text-navy">
                                                            Tất cả
                                                        </p>

                                                        <p className="mt-0.5 text-[12px] text-teal">
                                                            {Object.values(serviceCounts).reduce(
                                                                (sum, count) => sum + count,
                                                                0
                                                            )} gói
                                                        </p>

                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="flex min-w-0 items-center gap-2">
                                                    <div className="min-w-0 px-4">
                                                        <p className="truncate text-[14px] font-extrabold text-navy">
                                                            {item.name}
                                                        </p>
                                                        <p className="mt-0.5 text-[12px] text-teal">
                                                            {item.count} gói
                                                        </p>
                                                    </div>
                                                </div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </section>


                        {/* Dịch vụ giảm giá lấy từ dữ liệu thật của provider */}
                        {discountServices.length > 0 && (
                            <section className="mt-5 rounded-2xl border border-red-100 bg-gradient-to-r from-red-50/80 via-white to-orange-50/70 p-4 shadow-sm">
                                <div className="mb-4 flex items-center justify-between border-b border-red-100 pb-3">
                                    <h2 className="flex items-center gap-2 text-[18px] font-extrabold text-red-600">
                                        <Flame className="fill-red-500 text-red-500" size={20} />
                                        Dịch vụ đang giảm giá
                                    </h2>

                                    <span className="text-[12px] font-semibold text-red-500/80">
                                        {discountServices.length} ưu đãi
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                                    {discountServices.map((item) => (
                                        <ProviderServiceCard
                                            key={item.serviceId}
                                            item={mapServiceToCardItem(item)}
                                            isFavorite={favoriteIds.has(item.serviceId)}
                                            onToggleFavorite={handleToggleFavorite}
                                        />
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Packages */}
                        <section className="mt-5 rounded-2xl border border-sky/20 bg-white p-4 shadow-sm">
                            <div className="mb-4 flex items-center justify-between">
                                <h2 className="text-[18px] font-extrabold text-navy">
                                    Dịch vụ:{" "}
                                    <span className="text-blue-600">
                                        {selectedService === "all"
                                            ? "Tất cả dịch vụ"
                                            : selectedCategory?.name}
                                    </span>
                                </h2>

                                <button className="rounded-xl border border-sky/30 bg-white px-4 py-2 text-[13px] font-semibold text-navy hover:bg-beige">
                                    Mới nhất
                                    <ChevronDown className="ml-1 inline h-4 w-4" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                                {services.map((item) => (
                                    <ProviderServiceCard
                                        key={item.serviceId}
                                        item={mapServiceToCardItem(item)}
                                        isFavorite={favoriteIds.has(item.serviceId)}
                                        onToggleFavorite={handleToggleFavorite}
                                    />
                                ))}
                            </div>

                            <div className="mt-4 flex justify-center">
                                <button className="flex items-center gap-2 rounded-xl border border-sky/30 bg-white px-10 py-2.5 text-[13px] font-bold text-navy shadow-sm hover:bg-beige">
                                    Xem thêm gói dịch vụ
                                    <ChevronDown size={16} />
                                </button>
                            </div>
                        </section>
                    </>


                    <p className="mt-2 text-[10px] text-navy/30">
                        Profile ID: {profileId}
                    </p>
                </div>



            </main>
        </div>
    );
}

function InfoItem({ title, desc }) {
    return (
        <div className="rounded-xl bg-beige/60 px-5 py-3">
            <p className="text-[14px] font-extrabold text-navy">{title}</p>
            <p className="mt-1 text-[12px] text-teal">{desc}</p>
        </div>
    );
}
