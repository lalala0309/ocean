import {
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Grid2X2,
    Heart,
    MessageCircle,
    Phone,
    Plus,
    ShieldCheck,
    Sparkles,
    Star
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
    getStoreCategories,
    getStoreServicesByCategory
} from "../../api/StoreApi";

import { getPublicProviderProfile } from "../../api/ProviderApi";

const serviceCategories = [
    { id: 1, name: "Vệ sinh", count: 12, image: "/service/dondep.jpg" },
    { id: 2, name: "Máy lạnh", count: 6, image: "/service/maylanh.jpg" },
    { id: 3, name: "Nấu ăn", count: 5, image: "/service/daubep.jpg" },
    { id: 4, name: "Thú cưng", count: 4, image: "/service/spathucung.jpg" },
];

const servicePackages = {
    1: [
        {
            id: 1,
            name: "Vệ sinh nhà cơ bản",
            description: "Dọn dẹp phòng khách, phòng ngủ, bếp, nhà tắm.",
            price: "250.000đ",
            rating: 4.8,
            booked: 412,
            image: "/service/dondep.jpg",
            tag: "Bán chạy",
        },
        {
            id: 2,
            name: "Vệ sinh tổng quát",
            description: "Vệ sinh toàn bộ nhà, lau chùi kỹ các khu vực.",
            price: "500.000đ",
            rating: 4.9,
            booked: 318,
            image: "/service/dondep.jpg",
            tag: "Yêu thích",
        },
        {
            id: 3,
            name: "Vệ sinh theo giờ",
            description: "Linh hoạt theo thời gian bạn chọn. Tối thiểu 2 giờ.",
            price: "120.000đ/giờ",
            rating: 4.7,
            booked: 156,
            image: "/service/dondep.jpg",
        },
        {
            id: 4,
            name: "Vệ sinh chuyên sâu",
            description: "Loại bỏ bụi bẩn cứng đầu, vệ sinh kỹ từng khu vực.",
            price: "800.000đ",
            rating: 4.9,
            booked: 203,
            image: "/service/dondep.jpg",
        },
        {
            id: 5,
            name: "Khử khuẩn nhà cửa",
            description: "Phun khử khuẩn, làm sạch không gian sống an toàn.",
            price: "300.000đ",
            rating: 4.8,
            booked: 98,
            image: "/service/dondep.jpg",
        },
    ],
    2: [
        {
            id: 6,
            name: "Vệ sinh máy lạnh treo tường",
            description: "Làm sạch dàn lạnh, lưới lọc và kiểm tra hoạt động.",
            price: "180.000đ",
            rating: 4.8,
            booked: 120,
            image: "/service/maylanh.jpg",
        },
    ],
    3: [
        {
            id: 7,
            name: "Nấu bữa ăn gia đình",
            description: "Chuẩn bị bữa ăn tại nhà theo thực đơn đã chọn.",
            price: "350.000đ",
            rating: 4.9,
            booked: 88,
            image: "/service/daubep.jpg",
        },
    ],
    4: [
        {
            id: 8,
            name: "Tắm thú cưng tại nhà",
            description: "Tắm, sấy và chăm sóc cơ bản cho thú cưng.",
            price: "180.000đ",
            rating: 5,
            booked: 214,
            image: "/service/spathucung.jpg",
        },
    ],
};

const aiSuggestions = [
    {
        id: 2,
        label: "Phù hợp nhất",
        name: "Vệ sinh tổng quát",
        desc: "Làm sạch toàn bộ không gian nhà cửa của bạn.",
        price: "500.000đ",
        rating: 4.9,
        booked: 318,
        image: "/service/dondep.jpg",
        color: "from-violet-50 to-blue-50",
        badge: "bg-violet-500",
    },
    {
        id: 5,
        label: "Được đặt nhiều",
        name: "Khử khuẩn nhà cửa",
        desc: "Phun khử khuẩn, bảo vệ sức khỏe gia đình.",
        price: "300.000đ",
        rating: 4.8,
        booked: 98,
        image: "/service/dondep.jpg",
        color: "from-blue-50 to-sky-50",
        badge: "bg-blue-500",
    },
    {
        id: 3,
        label: "Tiết kiệm thời gian",
        name: "Vệ sinh theo giờ",
        desc: "Linh hoạt theo thời gian bạn chọn.",
        price: "120.000đ/giờ",
        rating: 4.7,
        booked: 156,
        image: "/service/dondep.jpg",
        color: "from-emerald-50 to-teal-50",
        badge: "bg-emerald-500",
    },
    {
        id: 6,
        label: "Khách hàng mới chọn",
        name: "Vệ sinh máy lạnh",
        desc: "Làm sạch dàn lạnh, kiểm tra và bảo dưỡng.",
        price: "180.000đ",
        rating: 4.8,
        booked: 120,
        image: "/service/maylanh.jpg",
        color: "from-orange-50 to-amber-50",
        badge: "bg-orange-500",
    },
];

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
    const [favorites, setFavorites] = useState([]);
    const [store, setStore] = useState(null);
    const [categories, setCategories] = useState([]);
    const [services, setServices] = useState([]);
    const [packages, setPackages] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [profileId]);

    useEffect(() => {
        const loadStore = async () => {
            try {
                const data = await getPublicProviderProfile(profileId);

                console.log("STORE DATA:", data);

                setStore(data);

                const categoryData = await getStoreCategories();

                const providerCategories = categoryData.filter(
                    (item) => item.parentId !== null
                );

                setCategories(providerCategories);

                // load category đầu tiên
                if (providerCategories.length > 0) {
                    const firstCategory = providerCategories[0];

                    setSelectedService(firstCategory.categoryId);

                    const serviceData =
                        await getStoreServicesByCategory(
                            firstCategory.categoryId
                        );

                    setServices(serviceData);

                    console.log("SERVICES:", serviceData);
                }

            } catch (error) {
                console.error("Load store failed:", error);
            } finally {
                setLoading(false);
            }
        };

        loadStore();
    }, [profileId]);

    const categoryItems = [
        { id: "all", name: "Tất cả dịch vụ", count: null, image: null },
        ...categories.map((item) => ({
            id: item.categoryId,
            name: item.name,
            count: item.partnerCount ?? 0,
            image: "/service/spathucung.jpg",
        })),
    ];

    const handleViewService = (service) => {
        navigate(`/user/provider-store/${profileId}/service/${service.serviceId}`);
    };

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

    if (loading) {
        return (
            <div className="p-10 text-center">
                Đang tải cửa hàng...
            </div>
        );
    }


    return (
        <div className="min-h-screen bg-beige/50 pb-8 select-none">
            <main className="mx-auto w-full max-w-[1780px] px-4 sm:px-6 xl:px-8 pt-3">
                <div className="rounded-md border border-sky/20 bg-white p-4 shadow-sm">
                    {/* Shop header */}
                    <section className="overflow-hidden rounded-md border border-sky/25 bg-white shadow-sm">
                        <div className="relative h-[150px] overflow-hidden">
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
                                        <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600">
                                            <ShieldCheck size={12} />
                                            Đã xác minh
                                        </div>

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
                                <span className="flex items-center gap-1">
                                    <Phone size={14} className="text-teal" />
                                    {store?.shopPhone || "Chưa cập nhật"}
                                </span>

                                {/* Status */}
                              <span className="flex items-center gap-1 font-semibold">
                                    <span
                                        className={`h-2.5 w-2.5 rounded-full ${
                                            store?.isOpen ? "bg-emerald-500" : "bg-red-500"
                                        }`}
                                    />
                                    <span className={store?.isOpen ? "text-emerald-600" : "text-red-500"}>
                                        {store?.isOpen ? "Đang mở cửa" : "Tạm đóng"}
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
                                    className={`pb-3 ${
                                        index === 1
                                            ? "border-b-2 border-navy text-navy"
                                            : "text-navy/45"
                                    }`}
                                >
                                    {tab}
                                </button>
                            )
                        )}
                    </div>

                    {/* AI suggestions */}
                    <section className="mt-5 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50/80 to-sky-50/70 p-4">
                        <div className="mb-4 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-5 w-5 text-blue-600" />
                                    <h2 className="text-[18px] font-extrabold text-navy">
                                        Đề xuất cho bạn
                                    </h2>
                                    <span className="rounded-full bg-violet-500 px-2 py-0.5 text-[11px] font-bold text-white">
                                        AI
                                    </span>
                                </div>
                                <p className="mt-1 text-[12px] text-teal">
                                    Dựa trên lịch sử sử dụng và nhu cầu của bạn
                                </p>
                            </div>

                            <button className="flex items-center gap-1 text-[13px] font-bold text-blue-600 hover:underline">
                                Xem tất cả đề xuất
                                <ChevronRight size={16} />
                            </button>
                        </div>

                        <div className="grid grid-cols-5 gap-5">
                            {aiSuggestions.map((item) => (
                                <div
                                    key={item.id}
                                    className={`rounded-xl border border-white/70 bg-gradient-to-br ${item.color} p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md`}
                                >
                                    <div className="mb-2">
                                        <span
                                            className={`rounded-full ${item.badge} px-2 py-0.5 text-[10px] font-bold text-white`}
                                        >
                                            {item.label}
                                        </span>
                                    </div>

                                    <div className="relative h-[105px] overflow-hidden">
                                        <img
                                            src={item.image}
                                            alt={item.name}
                                            className="h-full w-full object-cover"
                                        />

                                        <span
                                            className={`absolute left-2 top-2 rounded-md ${item.badge} px-2 py-1 text-[10px] font-bold text-white`}
                                        >
                                            AI Đề xuất
                                        </span>
                                    </div>

                                    <div className="mt-3">
                                        <h3 className="line-clamp-1 text-[14px] font-extrabold text-navy">
                                            {item.name}
                                        </h3>

                                        <p className="mt-1 line-clamp-2 min-h-[34px] text-[12px] text-navy/60">
                                            {item.desc}
                                        </p>

                                        <div className="mt-2 flex items-center gap-1 text-[12px]">
                                            <Star
                                                size={13}
                                                className="fill-amber-500 stroke-amber-500"
                                            />

                                            <span className="font-bold text-orange-500">
                                                {item.rating}
                                            </span>

                                            <span className="text-gray-500">
                                                • Đã đặt {item.booked}
                                            </span>
                                        </div>

                                        <div className="mt-3">
                                            <p className="text-[18px] font-extrabold text-blue-600">
                                                {item.price}
                                            </p>

                                            <div className="mt-3 flex items-center gap-2">
                                                <button
                                                    className="flex-1 rounded-xl bg-blue-500 py-2.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-blue-600"
                                                >
                                                    Đặt ngay
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        setFavorites((prev) =>
                                                            prev.includes(item.id)
                                                                ? prev.filter((id) => id !== item.id)
                                                                : [...prev, item.id]
                                                        )
                                                    }
                                                    className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                                                        favorites.includes(item.id)
                                                            ? "border-red-300 bg-red-50 text-red-500"
                                                            : "border-pink-200 text-pink-500 hover:bg-pink-50"
                                                    }`}
                                                >
                                                    <Heart
                                                        size={16}
                                                        fill={
                                                            favorites.includes(item.id)
                                                                ? "currentColor"
                                                                : "none"
                                                        }
                                                    />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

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
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                                            canPrev
                                                ? "border-sky/30 bg-white text-navy hover:bg-beige"
                                                : "border-sky/20 bg-gray-50 text-navy/25"
                                        }`}
                                    >
                                        <ChevronLeft size={17} />
                                    </button>

                                    <button
                                        disabled={!canNext}
                                        onClick={() => setCategoryPage((prev) => prev + 1)}
                                        className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                                            canNext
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
                                                    const allServices = await Promise.all(
                                                        categories.map((category) =>
                                                            getStoreServicesByCategory(category.categoryId)
                                                        )
                                                    );

                                                    setServices(allServices.flat());
                                                    return;
                                                }

                                                const serviceData = await getStoreServicesByCategory(item.id);
                                                setServices(serviceData);
                                            }}
                                            className={`flex h-[72px] items-center rounded-xl border bg-white px-3 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                                                selectedService === item.id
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

                        <div className="grid grid-cols-5 gap-2">
                            {services.map((item) => (
                                <div
                                    key={item.serviceId}
                                    onClick={() => handleViewService(item)}
                                    className="group cursor-pointer overflow-hidden rounded-md border border-sky/25 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div className="relative h-[118px] overflow-hidden bg-sky/20">
                                        <img
                                            src={getImageUrl(item.imageUrl)}
                                            alt={item.name}
                                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                        />

                                        {item.tag && (
                                            <span className="absolute left-2 top-2 rounded-md bg-red-500 px-2 py-1 text-[11px] font-bold text-white">
                                                {item.tag}
                                            </span>
                                        )}
                                    </div>

                                    <div className="p-3">
                                        <h3 className="line-clamp-1 text-[14px] font-extrabold text-navy">
                                            {item.name}
                                        </h3>

                                        <p className="mt-2 line-clamp-2 min-h-[38px] text-[12px] leading-[19px] text-navy/60">
                                            {item.description}
                                        </p>

                                        <div className="mt-2 flex items-center gap-1 text-[12px] text-navy/60">
                                            <Star
                                                size={13}
                                                className="fill-amber-500 stroke-amber-500"
                                            />
                                            <span className="font-bold text-orange-500">
                                                {item.rating}
                                            </span>
                                            <span>• Đã đặt {item.booked}</span>
                                        </div>

                                        <div className="mt-3">
                                            <p className="text-[18px] font-extrabold text-blue-600">
                                                {item.price}
                                            </p>

                                            <div className="mt-3 flex items-center gap-2">
                                                <button
                                                    className="flex-1 rounded-lg bg-navy py-2 text-[12px] font-bold text-white transition hover:opacity-90"
                                                >
                                                    Đặt dịch vụ
                                                </button>

                                                <button
                                                    onClick={() =>
                                                        setFavorites((prev) =>
                                                            prev.includes(item.serviceId)
                                                                ? prev.filter((id) => id !== item.serviceId)
                                                                : [...prev, item.serviceId]
                                                        )
                                                    }
                                                    className={`rounded-lg border p-2 transition-all ${
                                                        favorites.includes(item.serviceId)
                                                            ? "border-red-300 bg-red-50 text-red-500"
                                                            : "border-pink-200 text-pink-500 hover:bg-pink-50"
                                                    }`}
                                                >
                                                    <Heart
                                                        size={16}
                                                        fill={
                                                            favorites.includes(item.serviceId)
                                                                ? "currentColor"
                                                                : "none"
                                                        }
                                                    />
                                                </button>
                                            </div>
                                        </div>

                                    </div>
                                </div>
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
