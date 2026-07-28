import { ChevronDown, MapPin, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import RadarMap from "../../components/map/RadarMap";
import ServiceSheet from "../../components/ServiceSheet";
import {
    getMapSearchCategories,
    searchProvidersForMap,
} from "../../api/searchApi";

const DEFAULT_AVATAR = "https://cdn-icons-png.flaticon.com/512/149/149071.png";
const DEFAULT_SERVICE_IMAGE =
    "https://cdn-icons-png.flaticon.com/512/3004/3004613.png";

const FilterSelect = ({
        label,
        value,
        onChange,
        options,
        className = "",
    }) => (
    <div className={`flex flex-col gap-1 ${className}`}>
        <label className="hidden xl:block text-[12px] font-bold text-[#587C8D]">
            {label}
        </label>

        <div className="relative">
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full appearance-none bg-[#F5EFEB]/60 border border-[#CBD9E6] rounded-xl px-3 py-2 text-xs font-semibold text-[#2F416D] outline-none focus:border-[#2F416D] transition-colors cursor-pointer pr-8"
            >
                {options.map(({ value: v, label: l }) => (
                    <option key={v} value={v}>
                        {l}
                    </option>
                ))}
            </select>

            <ChevronDown
                size={13}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#587C8D] pointer-events-none"
            />
        </div>
    </div>
);

const getSavedUserLocation = () => {
    try {
        const raw = localStorage.getItem("userLocation");
        if (!raw) return null;

        const parsed = JSON.parse(raw);

        if (
            parsed &&
            typeof parsed.longitude === "number" &&
            typeof parsed.latitude === "number"
        ) {
            return [parsed.longitude, parsed.latitude];
        }
    } catch (error) {
        console.warn("Không đọc được userLocation:", error);
    }

    return null;
};

const saveUserLocation = (longitude, latitude) => {
    localStorage.setItem(
        "userLocation",
        JSON.stringify({ longitude, latitude })
    );
};

const getCurrentBrowserLocation = () =>
    new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error("Trình duyệt không hỗ trợ định vị."));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                resolve([
                    position.coords.longitude,
                    position.coords.latitude,
                ]);
            },
            reject,
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000,
            }
        );
    });

const getPriceFilter = (priceRange) => {
    if (priceRange === "low") {
        return { minPrice: null, maxPrice: 150000 };
    }

    if (priceRange === "mid") {
        return { minPrice: 150000, maxPrice: 300000 };
    }

    if (priceRange === "high") {
        return { minPrice: 300000, maxPrice: null };
    }

    return { minPrice: null, maxPrice: null };
};

const buildImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith("http") || url.startsWith("blob:")) return url;
    return `http://localhost:8080${url}`;
};

const getProviderPackages = (provider) => {
    const packages =
        provider.packages ||
        provider.services ||
        provider.servicePackages ||
        provider.serviceItems ||
        provider.providerServices ||
        [];

    return Array.isArray(packages) ? packages : [];
};

const normalizeServicePackage = (pkg, provider, categoryMap = {}) => {
    const serviceName =
        pkg.serviceName ||
        pkg.service?.name ||
        provider.serviceName ||
        "Dịch vụ";

    const packageName = pkg.packageName || pkg.name || pkg.title || "";

    const imageUrl =
        buildImageUrl(
            pkg.serviceImageUrl ||
                pkg.service?.imageUrl ||
                pkg.imageUrl ||
                pkg.packageImageUrl ||
                provider.serviceImageUrl
        ) || DEFAULT_SERVICE_IMAGE;

    const priceValue = Number(
        pkg.basePrice ?? pkg.price ?? pkg.minPrice ?? provider.minPrice ?? 0
    );

    const distanceKm = Number(provider.distanceKm ?? 0);
    const categoryName = categoryMap[pkg.categoryId] || "Dịch vụ";
    return {
        id: pkg.serviceId || pkg.packageId,
        serviceId: pkg.serviceId,
        packageId: pkg.packageId,

        title: serviceName,
        name: serviceName,
        serviceName,
        packageName,

        image: imageUrl,

        providerId: provider.providerId,
        providerName: provider.shopName || "Nhà cung cấp",

        provider: {
            profileId: provider.providerId,
            name: provider.shopName || "Nhà cung cấp",
            avatar: buildImageUrl(provider.avatarUrl) || DEFAULT_AVATAR,
            verified: true,
        },

        location: `Cách bạn ${distanceKm.toFixed(2)} km`,

        rating: Number(pkg.ratingAvg ?? provider.ratingAvg ?? 0).toFixed(1),
        reviewCount: provider.ratingCount || 0,

        price: priceValue
            ? `${priceValue.toLocaleString("vi-VN")}đ`
            : "Liên hệ",

        basePrice: priceValue,
        distance: distanceKm,
        distanceKm,

        badge: categoryName,  
        categoryId: pkg.categoryId,
        categoryName,

        isDiscount: false,
        discountPercent: null,
        oldPrice: null,

        type: "service",
    };
};

const groupServicesByLowestPrice = (services) => {
    const map = new Map();

    services.forEach((service) => {
        const key = `${service.providerId}-${service.serviceId || service.serviceName}`;

        const currentPrice = Number(service.basePrice || 0);
        const oldService = map.get(key);
        const oldPrice = Number(oldService?.basePrice || 0);

        if (!oldService || oldPrice === 0 || (currentPrice > 0 && currentPrice < oldPrice)) {
            map.set(key, {
                ...service,
                packageName: "",
                badge: service.badge, // giữ nguyên tên loại dịch vụ đã tính, không ghi đè cứng
                price: currentPrice
                    ? `${currentPrice.toLocaleString("vi-VN")}đ`
                    : "Liên hệ",
                basePrice: currentPrice,
            });
        }
    });

    return Array.from(map.values());
};

export default function ServiceBookingMap() {
    const mapInstanceRef = useRef(null);
    const headerRef = useRef(null);

    const [serviceType, setServiceType] = useState("");

    const [categoryOptions, setCategoryOptions] = useState([
        { value: "", label: "Loại dịch vụ" },
    ]);

    const [radius, setRadius] = useState("3");
    const [priceRange, setPriceRange] = useState("all");

    const [hasSearched, setHasSearched] = useState(false);
    const [isSearching, setIsSearching] = useState(false);
    const [isLocating, setIsLocating] = useState(false);

    const [filteredProviders, setFilteredProviders] = useState([]);
    const [filteredServices, setFilteredServices] = useState([]);

    const [selectedItem, setSelectedItem] = useState(null);
    const [errorMessage, setErrorMessage] = useState("");

    const [userLocation, setUserLocation] = useState(() =>
        getSavedUserLocation()
    );

    useEffect(() => {
        loadCategories();

        const savedLocation = getSavedUserLocation();
        if (savedLocation) {
            setUserLocation(savedLocation);
            return;
        }

        requestCurrentLocation(false);
    }, []);

    const [categoryMap, setCategoryMap] = useState({}); // { [categoryId]: name }

    const loadCategories = async () => {
        try {
            const data = await getMapSearchCategories();

            const options = (data || [])
                .filter((item) => item.parentId == null)
                .map((item) => ({ value: String(item.categoryId), label: item.name }));

            setCategoryOptions([{ value: "", label: "Loại dịch vụ" }, ...options]);

            // map toàn bộ category (kể cả con) để tra tên
            const map = {};
            (data || []).forEach((item) => {
                map[item.categoryId] = item.name;
            });
            setCategoryMap(map);
        } catch (error) {
            console.error("Lỗi tải danh mục dịch vụ:", error);
        }
    };

    const requestCurrentLocation = async (showError = true) => {
        try {
            setIsLocating(true);

            const [longitude, latitude] = await getCurrentBrowserLocation();

            saveUserLocation(longitude, latitude);
            setUserLocation([longitude, latitude]);
            setErrorMessage("");

            return [longitude, latitude];
        } catch (error) {
            console.error("Không lấy được vị trí hiện tại:", error);

            if (showError) {
                setErrorMessage(
                    "Không lấy được vị trí hiện tại. Vui lòng cho phép trình duyệt truy cập vị trí."
                );
            }

            return null;
        } finally {
            setIsLocating(false);
        }
    };

    const handleSearch = async () => {
        try {
            setIsSearching(true);
            setSelectedItem(null);
            setErrorMessage("");

            let currentLocation = userLocation;

            if (!currentLocation) {
                currentLocation = await requestCurrentLocation(true);
            }

            if (!currentLocation) {
                setHasSearched(true);
                return;
            }

            const [longitude, latitude] = currentLocation;
            const { minPrice, maxPrice } = getPriceFilter(priceRange);
            const payload = {
                longitude,
                latitude,
                serviceCategoryId:
                    !serviceType
                        ? null
                        : Number(serviceType),
                radiusKm: Number(radius),
                minPrice,
                maxPrice,
            };
            const result = await searchProvidersForMap(payload);

            console.log("===== MAP PROVIDERS RESULT =====", result);
            console.log("Provider đầu tiên:", result?.[0]);
            console.log("Packages:", result?.[0]?.packages);

            const resultList = Array.isArray(result) ? result : [];

            const rawServices = resultList.flatMap((provider) =>
                getProviderPackages(provider).map((pkg) =>
                    normalizeServicePackage(pkg, provider, categoryMap)
                )
            );

            const groupedServices = groupServicesByLowestPrice(rawServices);

            const providers = resultList
                .filter((item) => item.longitude != null && item.latitude != null)
                .map((item) => {
                    const rawProviderServices = getProviderPackages(item).map((pkg) =>
                        normalizeServicePackage(pkg, item, categoryMap)
                    );

                    const providerServices =
                        groupServicesByLowestPrice(rawProviderServices);

                    return {
                        id: item.providerId,
                        providerId: item.providerId,
                        userId: item.userId,

                        name: item.shopName || "Nhà cung cấp",
                        shopName: item.shopName || "Nhà cung cấp",

                        lon: Number(item.longitude),
                        lat: Number(item.latitude),

                        longitude: Number(item.longitude),
                        latitude: Number(item.latitude),

                        distance: Number(item.distanceKm ?? 0),
                        distanceKm: Number(item.distanceKm ?? 0),

                        priceMin: Number(item.minPrice ?? 0),
                        minPrice: Number(item.minPrice ?? 0),

                        rating: Number(item.ratingAvg ?? 0),
                        ratingAvg: Number(item.ratingAvg ?? 0),
                        ratingCount: Number(item.ratingCount ?? 0),

                        avatar: buildImageUrl(item.avatarUrl) || DEFAULT_AVATAR,
                        avatarUrl: buildImageUrl(item.avatarUrl) || DEFAULT_AVATAR,

                        isOpen: item.isOpen,
                        address: item.address || "Nhà cung cấp dịch vụ",

                        services: providerServices,
                        serviceCount: providerServices.length,

                        type: "provider",
                        verified: true,
                    };
                });

            setFilteredProviders(providers);
            setFilteredServices(groupedServices);
            setHasSearched(true);

            if (providers.length === 0 && groupedServices.length === 0) {
                setErrorMessage(
                    "Không tìm thấy nhà cung cấp hoặc dịch vụ phù hợp trong khu vực này."
                );
            }
        } catch (error) {
            console.error("Lỗi quét nhà cung cấp:", error);

            setFilteredProviders([]);
            setFilteredServices([]);
            setHasSearched(true);
            setErrorMessage(
                "Không thể quét nhà cung cấp dịch vụ. Vui lòng thử lại."
            );
        } finally {
            setIsSearching(false);
        }
    };

    const handleSelectCard = (item) => {
        if (!item) return;

        setSelectedItem(item);

        if (
            item.type === "provider" &&
            mapInstanceRef.current &&
            window.ol &&
            item.lon &&
            item.lat
        ) {
            mapInstanceRef.current.getView().animate({
                center: window.ol.proj.fromLonLat([item.lon, item.lat]),
                zoom: 15.5,
                duration: 450,
            });
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#F5EFEB] font-sans overflow-hidden">
            <header
                ref={headerRef}
                className="bg-white border-b border-[#CBD9E6] shadow-sm px-3 sm:px-4 py-2 z-50 shrink-0"
            >
                <div className="max-w-7xl mx-auto flex flex-col xl:flex-row items-stretch xl:items-end gap-2 xl:gap-4">
                    <div className="flex items-center gap-2.5 pt-2 shrink-0">
                        <div>
                            <h1 className="text-sm font-black text-[#2F416D] uppercase tracking-tight leading-none">
                                Tìm kiếm dịch vụ
                            </h1>
                            <p className="hidden sm:block text-[10px] text-[#587C8D] font-semibold mt-0.5">
                                Bản đồ tìm kiếm nhà cung cấp gần bạn
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-1 xl:items-end xl:flex-wrap sm:flex-nowrap">
                        <FilterSelect
                            className="flex-[2]"
                            label="Loại dịch vụ"
                            value={serviceType}
                            onChange={setServiceType}
                            options={categoryOptions}
                        />
                        <FilterSelect
                            className="flex-1"
                            label="Bán kính"
                            value={radius}
                            onChange={setRadius}
                            options={[
                                { value: "0.5", label: "500 m" },
                                { value: "1", label: "1 km" },
                                { value: "2", label: "2 km" },
                                { value: "3", label: "3 km" },
                                { value: "5", label: "5 km" },
                                { value: "10", label: "10 km" },
                            ]}
                        />

                        <FilterSelect
                            className="flex-1"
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

                        <div className="flex flex-col gap-1 shrink-0 xl:gap-1">
                            <label className="hidden xl:block text-[11px] font-bold text-transparent select-none">
                                _
                            </label>

                            <button
                                type="button"
                                onClick={handleSearch}
                                disabled={isSearching || isLocating}
                                aria-label="Tìm kiếm"
                                className="xl:hidden h-[36px] w-[36px] bg-[#2F416D] hover:bg-[#587C8D] disabled:opacity-50 text-white rounded-xl flex items-center justify-center transition-all shadow-md hover:shadow-lg shrink-0"
                            >
                                <Search
                                    size={15}
                                    className={
                                        isSearching || isLocating
                                            ? "animate-spin"
                                            : ""
                                    }
                                />
                            </button>

                            <button
                                type="button"
                                onClick={handleSearch}
                                disabled={isSearching || isLocating}
                                title="Quét nhà cung cấp"
                                className="hidden xl:flex h-[38px] w-[38px] bg-[#2F416D] hover:bg-[#587C8D] disabled:opacity-50 text-white rounded-xl items-center justify-center transition-all shadow-md hover:shadow-lg"
                            >
                                <Search
                                    size={16}
                                    className={
                                        isSearching || isLocating
                                            ? "animate-spin"
                                            : ""
                                    }
                                />
                            </button>
                        </div>
                    </div>
                </div>

                {errorMessage && (
                    <div className="max-w-7xl mx-auto mt-2 text-[11px] font-semibold text-red-500">
                        {errorMessage}
                    </div>
                )}
            </header>

            <div className="flex-1 relative min-h-0">
                <div className="h-[80vh]">
                    {userLocation ? (
                        <RadarMap
                            userLocation={userLocation}
                            radiusKm={parseFloat(radius)}
                            markers={filteredProviders}
                            onMarkerClick={(item) =>
                                item && handleSelectCard(item)
                            }
                            onMapReady={(map) => {
                                mapInstanceRef.current = map;
                            }}
                        />
                    ) : (
                        <div className="h-full flex items-center justify-center bg-[#F5EFEB]">
                            <div className="bg-white border border-[#CBD9E6] rounded-2xl p-5 shadow-md text-center max-w-sm">
                                <p className="text-sm font-bold text-[#2F416D]">
                                    Cần vị trí hiện tại để quét dịch vụ gần bạn.
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        requestCurrentLocation(true)
                                    }
                                    disabled={isLocating}
                                    className="mt-4 bg-[#2F416D] hover:bg-[#587C8D] disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl"
                                >
                                    {isLocating
                                        ? "Đang lấy vị trí ..."
                                        : "Lấy vị trí hiện tại"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {selectedItem && selectedItem.type === "provider" && (
                    <div className="absolute top-4 left-3 right-3 sm:left-4 sm:right-auto sm:w-80 bg-white/95 backdrop-blur-md p-4 rounded-2xl shadow-xl border border-[#CBD9E6] z-10">
                        <div className="flex justify-between items-start mb-1.5">
                            <h3 className="font-bold text-sm text-[#2F416D] line-clamp-1 flex-1 pr-2">
                                {selectedItem.name || selectedItem.shopName}
                            </h3>

                            <button
                                type="button"
                                onClick={() => setSelectedItem(null)}
                                className="text-gray-400 hover:text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shrink-0"
                            >
                                ✕
                            </button>
                        </div>

                        <p className="text-xs text-[#587C8D] flex items-center gap-1 mb-2">
                            <MapPin size={11} />
                            {selectedItem.address}
                        </p>

                        <div className="flex items-center gap-2 text-[11px] text-[#587C8D] mb-3">
                            <span>
                                Cách bạn{" "}
                                <b className="text-[#2F416D]">
                                    {Number(selectedItem.distance || 0).toFixed(
                                        2
                                    )}{" "}
                                    km
                                </b>
                            </span>

                            <span>
                                • ⭐{" "}
                                <b className="text-[#2F416D]">
                                    {Number(
                                        selectedItem.rating ?? 0
                                    ).toFixed(1)}
                                </b>
                            </span>

                            <span>
                                •{" "}
                                <b
                                    className={
                                        selectedItem.isOpen
                                            ? "text-green-600"
                                            : "text-gray-500"
                                    }
                                >
                                    {selectedItem.isOpen
                                        ? "Đang mở"
                                        : "Đang đóng"}
                                </b>
                            </span>
                        </div>

                        {selectedItem.services?.length > 0 && (
                            <div className="mb-3 flex flex-wrap gap-1.5">
                                {selectedItem.services.slice(0, 3).map((service) => (
                                    <span
                                        key={`${service.providerId}-${service.serviceId}`}
                                        className="px-2 py-1 rounded-full bg-[#CBD9E6]/50 text-[10px] font-bold text-[#2F416D]"
                                    >
                                        {service.title}
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className="flex items-center justify-between border-t border-gray-100 pt-2.5">
                            <div>
                                <span className="text-[10px] text-gray-400 block">
                                    Giá từ
                                </span>

                                <span className="text-sm font-extrabold text-red-500">
                                    {Number(
                                        selectedItem.priceMin ?? 0
                                    ).toLocaleString("vi-VN")}
                                    đ
                                </span>
                            </div>

                            <button
                                type="button"
                                className="bg-[#2F416D] hover:bg-[#587C8D] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm"
                            >
                                Xem cửa hàng
                            </button>
                        </div>
                    </div>
                )}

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