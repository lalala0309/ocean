import { ChevronDown, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import RadarMap from "../../components/map/RadarMap";
import ServiceSheet from "../../components/ServiceSheet";

const MOCK_PROVIDERS = [
    {
        id: "p1",
        name: "CleanHome Cần Thơ",
        type: "cleaning",
        rating: 4.9,
        distance: 0.6,
        lon: 105.7685,
        lat: 10.0298,
        address: "Đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ",
        avatar: "/avata-provider/dondep.png",
        verified: true,
        priceMin: 150000
    },
    {
        id: "p2",
        name: "Salon Tóc Xuân Khánh",
        type: "beauty",
        rating: 4.8,
        distance: 0.4,
        lon: 105.7702,
        lat: 10.0287,
        address: "Đường Mậu Thân, Xuân Khánh, Ninh Kiều, Cần Thơ",
        avatar: "/avata-provider/hair.jpg",
        verified: true,
        priceMin: 350000
    },
    {
        id: "p3",
        name: "Pet Spa Ninh Kiều",
        type: "pet",
        rating: 5.0,
        distance: 1.1,
        lon: 105.7660,
        lat: 10.0315,
        address: "Đường Nguyễn Văn Cừ, Xuân Khánh, Ninh Kiều, Cần Thơ",
        avatar: "/avata-provider/spathucung.jpg",
        verified: true,
        priceMin: 180000
    },
    {
        id: "p4",
        name: "Điện Lạnh Miền Tây",
        type: "repair",
        rating: 4.6,
        distance: 1.8,
        lon: 105.7728,
        lat: 10.0262,
        address: "Đường Trần Hưng Đạo, Xuân Khánh, Ninh Kiều, Cần Thơ",
        avatar: "/avata-provider/maylanh.jpg",
        verified: true,
        priceMin: 120000
    },
    {
        id: "p5",
        name: "Makeup Artist Ngọc Anh",
        type: "beauty",
        rating: 4.7,
        distance: 2.3,
        lon: 105.7642,
        lat: 10.0245,
        address: "Đường Nguyễn Việt Hồng, Xuân Khánh, Ninh Kiều, Cần Thơ",
        avatar: "/avata-provider/makeup.jpg",
        verified: false,
        priceMin: 300000
    }
];

const MOCK_SERVICES = [
    {
        id: "s1",
        title: "Dọn dẹp căn hộ toàn diện theo giờ",
        providerId: "p1",
        providerName: "CleanHome Cần Thơ",
        type: "cleaning",
        price: 150000,
        oldPrice: 200000,
        rating: 4.9,
        distance: 0.6,
        lon: 105.7685,
        lat: 10.0298,
        address: "Đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ",
        image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&auto=format&fit=crop&q=60"
    },
    {
        id: "s2",
        title: "Cắt tóc tạo kiểu nam/nữ chuyên nghiệp",
        providerId: "p2",
        providerName: "Salon Tóc Xuân Khánh",
        type: "beauty",
        price: 350000,
        oldPrice: 500000,
        rating: 4.8,
        distance: 0.4,
        lon: 105.7702,
        lat: 10.0287,
        address: "Đường Mậu Thân, Xuân Khánh, Ninh Kiều, Cần Thơ",
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=300&auto=format&fit=crop&q=60"
    },
    {
        id: "s3",
        title: "Combo tắm sấy & cắt móng thú cưng",
        providerId: "p3",
        providerName: "Pet Spa Ninh Kiều",
        type: "pet",
        price: 180000,
        oldPrice: 220000,
        rating: 5.0,
        distance: 1.1,
        lon: 105.7660,
        lat: 10.0315,
        address: "Đường Nguyễn Văn Cừ, Xuân Khánh, Ninh Kiều, Cần Thơ",
        image: "/service/PetLoverClub.jpg"
    },
    {
        id: "s4",
        title: "Vệ sinh máy lạnh & bảo dưỡng định kỳ",
        providerId: "p4",
        providerName: "Điện Lạnh Miền Tây",
        type: "repair",
        price: 120000,
        oldPrice: 160000,
        rating: 4.6,
        distance: 1.8,
        lon: 105.7728,
        lat: 10.0262,
        address: "Đường Trần Hưng Đạo, Xuân Khánh, Ninh Kiều, Cần Thơ",
        image: "/service/maylanh.jpg"
    },
    {
        id: "s5",
        title: "Trang điểm cá nhân dự tiệc",
        providerId: "p5",
        providerName: "Makeup Artist Ngọc Anh",
        type: "beauty",
        price: 300000,
        oldPrice: 400000,
        rating: 4.7,
        distance: 2.3,
        lon: 105.7642,
        lat: 10.0245,
        address: "Đường Nguyễn Việt Hồng, Xuân Khánh, Ninh Kiều, Cần Thơ",
        image: "/service/makeup.jpg"
    },
    {
        id: "s6",
        title: "Khử mùi diệt khuẩn nệm/sofa gia đình",
        providerId: "p1",
        providerName: "CleanHome Cần Thơ",
        type: "cleaning",
        price: 280000,
        rating: 4.8,
        distance: 0.6,
        lon: 105.7685,
        lat: 10.0298,
        address: "Đường 3/2, Xuân Khánh, Ninh Kiều, Cần Thơ",
        image: "/service/dondep.jpg"
    }
];

// ─── Distance helpers ─────────────────────────────────────────────────────────
function getDistanceKm([lon1, lat1], [lon2, lat2]) {
    const toRad = (value) => (value * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function filterProviders(list, { serviceType, radius, priceRange, userLocation }) {
    return list
        .map((item) => ({
            ...item,
            distance: getDistanceKm(userLocation, [item.lon, item.lat]),
        }))
        .filter(({ type, distance, priceMin }) => {
            if (serviceType !== "all" && type !== serviceType) return false;
            if (distance > parseFloat(radius)) return false;
            if (priceRange === "low" && priceMin >= 150000) return false;
            if (priceRange === "mid" && (priceMin < 150000 || priceMin > 300000)) return false;
            if (priceRange === "high" && priceMin <= 300000) return false;
            return true;
        });
}

function filterServices(list, { serviceType, radius, priceRange, userLocation }) {
    return list
        .map((item) => ({
            ...item,
            distance: getDistanceKm(userLocation, [item.lon, item.lat]),
        }))
        .filter(({ type, distance, price }) => {
            if (serviceType !== "all" && type !== serviceType) return false;
            if (distance > parseFloat(radius)) return false;
            if (priceRange === "low" && price >= 150000) return false;
            if (priceRange === "mid" && (price < 150000 || price > 300000)) return false;
            if (priceRange === "high" && price <= 300000) return false;
            return true;
        });
}

// ─── Select component ─────────────────────────────────────────────────────────
// Desktop: shows label above + full width. Mobile: compact, no label.
const FilterSelect = ({ label, value, onChange, options }) => (
    <div className="flex flex-col gap-1 flex-1">
        {/* Label chỉ hiện trên desktop */}
        <label className="hidden xl:block text-[12px] font-bold text-[#587C8D]">{label}</label>
        <div className="relative">
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full appearance-none bg-[#F5EFEB]/60 border border-[#CBD9E6] rounded-xl px-3 py-2 text-xs font-semibold text-[#2F416D] outline-none focus:border-[#2F416D] transition-colors cursor-pointer pr-8"
            >
                {options.map(({ value: v, label: l }) => (
                    <option key={v} value={v}>{l}</option>
                ))}
            </select>
            <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#587C8D] pointer-events-none" />
        </div>
    </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────
const DEFAULT_LOCATION = [105.85244, 21.02851];

const getSavedUserLocation = () => {
    try {
        const raw = localStorage.getItem("userLocation");
        if (!raw) return DEFAULT_LOCATION;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.longitude === "number" && typeof parsed.latitude === "number") {
            return [parsed.longitude, parsed.latitude];
        }
    } catch (e) {
        console.warn("Không đọc được userLocation từ localStorage", e);
    }
    return DEFAULT_LOCATION;
};

export default function ServiceBookingMap() {
    const mapInstanceRef = useRef(null);

    const [serviceType, setServiceType] = useState("all");
    const [radius, setRadius] = useState("3");
    const [priceRange, setPriceRange] = useState("all");

    const [hasSearched, setHasSearched] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [filteredProviders, setFilteredProviders] = useState([]);
    const [filteredServices, setFilteredServices] = useState([]);
    const [selectedItem, setSelectedItem] = useState(null);
    const headerRef = useRef(null);

    const [userLocation, setUserLocation] = useState(() => getSavedUserLocation());

    useEffect(() => {
        setUserLocation(getSavedUserLocation());
    }, []);

    const activeMarkers = [...filteredProviders, ...filteredServices.filter(
        (s) => !filteredProviders.find((p) => p.id === s.providerId)
    )];

    const handleSearch = () => {
        setIsSearching(true);
        setSelectedItem(null);
        setTimeout(() => {
            const filters = { serviceType, radius, priceRange, userLocation };
            setFilteredProviders(filterProviders(MOCK_PROVIDERS, filters));
            setFilteredServices(filterServices(MOCK_SERVICES, filters));
            setHasSearched(true);
            setIsSearching(false);
        }, 800);
    };

    const handleSelectCard = (item) => {
        if (item.providerId) {
            setSelectedItem(item);
        } else {
            setSelectedItem(null);
        }

        if (mapInstanceRef.current && window.ol) {
            mapInstanceRef.current.getView().animate({
                center: window.ol.proj.fromLonLat([item.lon, item.lat]),
                zoom: 15.5,
                duration: 450,
            });
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#F5EFEB] font-sans overflow-hidden">

            {/* ── Header / Filters ── */}
            <header
                ref={headerRef}
                className="bg-white border-b border-[#CBD9E6] shadow-sm px-3 sm:px-4 py-2 z-10 shrink-0"
            >
                <div className="max-w-7xl mx-auto flex flex-col xl:flex-row items-stretch xl:items-end gap-2 xl:gap-4">

                    {/* ── Title row: luôn hiện trên tất cả breakpoints ── */}
                    <div className="flex items-center gap-2.5 pt-2 shrink-0">
                        <div>
                            <h1 className="text-sm font-black text-[#2F416D] uppercase tracking-tight leading-none">
                                Tìm kiếm dịch vụ
                            </h1>
                            {/* Subtitle ẩn trên mobile để tiết kiệm chiều cao */}
                            <p className="hidden sm:block text-[10px] text-[#587C8D] font-semibold mt-0.5">
                                Bản đồ tìm kiếm dịch vụ gần bạn
                            </p>
                        </div>
                    </div>

                    {/* ── Filters row ── */}
                    {/*
                        Mobile  : 1 hàng, 3 select + nút kính lúp, không có label
                        Desktop : giữ nguyên layout cũ (xl:flex-row, label phía trên)
                    */}
                    <div className="flex items-center gap-2 flex-1 xl:items-end xl:flex-wrap sm:flex-nowrap">

                        {/* 3 selects — trên mobile chúng share 1 hàng ngang, co đều */}
                        <FilterSelect
                            label="Loại dịch vụ"
                            value={serviceType}
                            onChange={setServiceType}
                            options={[
                                { value: "all", label: "Tất cả" },
                                { value: "cleaning", label: "Dọn dẹp" },
                                { value: "beauty", label: "Làm đẹp" },
                                { value: "pet", label: "Thú cưng" },
                                { value: "repair", label: "Sửa chữa" },
                            ]}
                        />
                        <FilterSelect
                            label="Bán kính"
                            value={radius}
                            onChange={setRadius}
                            options={[
                                { value: "0.5", label: "500 m" },
                                { value: "1", label: "1 km" },
                                { value: "2", label: "2 km" },
                                { value: "3", label: "3 km" },
                                { value: "5", label: "5 km" },
                            ]}
                        />
                        <FilterSelect
                            label="Mức giá"
                            value={priceRange}
                            onChange={setPriceRange}
                            options={[
                                { value: "all", label: "Mọi giá" },
                                { value: "low", label: "< 150k" },
                                { value: "mid", label: "150–300k" },
                                { value: "high", label: "> 300k" },
                            ]}
                        />

                        {/* Search button:
                            Mobile  → icon-only (kính lúp), hình vuông nhỏ gọn
                            Desktop → label + icon giống cũ
                        */}
                        <div className="flex flex-col gap-1 shrink-0 xl:gap-1">
                            {/* Spacer label cho desktop để button căn đáy cùng hàng selects */}
                            <label className="hidden xl:block text-[11px] font-bold text-transparent select-none">_</label>

                            {/* Mobile: icon-only */}
                            <button
                                onClick={handleSearch}
                                disabled={isSearching}
                                aria-label="Tìm kiếm"
                                className="
                                    xl:hidden
                                    h-[36px] w-[36px]
                                    bg-[#2F416D] hover:bg-[#587C8D]
                                    disabled:opacity-50
                                    text-white rounded-xl
                                    flex items-center justify-center
                                    transition-all shadow-md hover:shadow-lg
                                    shrink-0
                                "
                            >
                                <Search
                                    size={15}
                                    className={isSearching ? "animate-spin" : ""}
                                />
                            </button>

                            {/* Desktop: text + icon */}
                            <button
                                onClick={handleSearch}
                                disabled={isSearching}
                                className="
                                    hidden xl:flex
                                    h-[38px] px-5
                                    bg-[#2F416D] hover:bg-[#587C8D]
                                    disabled:opacity-50
                                    text-white font-bold text-xs rounded-xl
                                    items-center gap-1.5
                                    transition-all shadow-md hover:shadow-lg
                                    whitespace-nowrap
                                "
                            >
                                <Search size={14} className={isSearching ? "animate-spin" : ""} />
                                {isSearching ? "Đang tìm kiếm ..." : "Tìm kiếm"}
                            </button>
                        </div>
                    </div>
                </div>
            </header>

            {/* ── Map + Sheet ── */}
            <div className="flex-1 relative min-h-0">
                <div className="h-[80vh]">
                    <RadarMap
                        userLocation={userLocation}
                        radiusKm={parseFloat(radius)}
                        markers={activeMarkers}
                        onMarkerClick={(item) => item && handleSelectCard(item)}
                        onMapReady={(map) => { mapInstanceRef.current = map; }}
                    />
                </div>

                {/* Popup chi tiết khi chọn item */}
                {selectedItem && (
                    <div className="absolute top-4 left-3 right-3 sm:left-4 sm:right-auto sm:w-80 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-[#CBD9E6] z-10 animate-in fade-in slide-in-from-top-3 duration-200">
                        <div className="flex justify-between items-start mb-1.5">
                            <h3 className="font-bold text-sm text-[#2F416D] line-clamp-1 flex-1 pr-2">
                                {selectedItem.name || selectedItem.title}
                            </h3>
                            <button
                                onClick={() => setSelectedItem(null)}
                                className="text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0"
                            >✕</button>
                        </div>
                        <p className="text-xs text-[#587C8D] flex items-center gap-1 mb-3">
                            <MapPin size={11} /> {selectedItem.address}
                        </p>
                        <div className="flex items-center justify-between border-t border-gray-100 pt-2.5">
                            <div>
                                <span className="text-[10px] text-gray-400 block">Giá từ</span>
                                <span className="text-sm font-extrabold text-red-500">
                                    {(selectedItem.priceMin ?? selectedItem.price).toLocaleString("vi-VN")}đ
                                </span>
                            </div>
                            {selectedItem.providerId && (
                                <button className="bg-[#2F416D] hover:bg-[#587C8D] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm">
                                    Đặt lịch ngay
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Bottom sheet kết quả */}
                <ServiceSheet
                    hasSearched={hasSearched}
                    isSearching={isSearching}
                    providers={filteredProviders}
                    services={filteredServices}
                    selectedItem={selectedItem}
                    radiusKm={radius}
                    priceRange={priceRange}
                    onSelectCard={handleSelectCard}
                    headerHeight={headerRef.current?.offsetHeight ?? 72}
                />
            </div>
        </div>
    );
}
