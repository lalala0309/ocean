import {
    ChevronRight,
    Heart,
    ShoppingBag,
    Store,
    Tag,
    Trash2,
    X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from "react-router-dom";

import {
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/favoriteApi";
import { resolveApiUrl } from "../../utils/apiUrl";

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
                        avatar: resolveApiUrl(
                            item.providerAvatar
                        ),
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
                    image: resolveApiUrl(
                        item.serviceImageUrl
                    ),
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

    const selectedProvider =
        selectedProviderId === 'all'
            ? null
            : favorites.find(
                (provider) =>
                    provider.providerId === selectedProviderId
            );

    const displayedTitle =
        selectedProvider?.providerName ||
        "Tất cả dịch vụ yêu thích";

    return (
        <div className="min-h-[600px] bg-[#F6F2EE] text-[#2F416D] antialiased font-sans">
            {/* Toast */}
            {toastMessage && (
                <div
                    className="
                        fixed
                        top-4
                        right-4
                        z-50
                        flex
                        items-center
                        gap-2.5
                        max-w-sm
                        rounded-xl
                        border
                        border-[#CBD9E6]/40
                        bg-white
                        px-4
                        py-3
                        text-xs
                        font-medium
                        text-[#2F416D]
                        shadow-[0_10px_35px_rgba(47,65,109,0.15)]
                    "
                >
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />

                    <span className="leading-relaxed">
                        {toastMessage}
                    </span>

                    <button
                        type="button"
                        onClick={() => setToastMessage(null)}
                        className="
                            ml-2
                            rounded-md
                            p-1
                            text-[#587C8D]/70
                            hover:bg-[#F5EFEB]
                            hover:text-[#2F416D]
                            transition-colors
                        "
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">

                {/* Nội dung */}
                <div
                    className="
                        grid
                        grid-cols-1
                        lg:grid-cols-[270px_minmax(0,1fr)]
                        gap-4
                        items-start
                    "
                >
                    {/* Bộ lọc nhà cung cấp */}
                    <aside
                        className="
                            rounded-2xl
                            border
                            border-[#CBD9E6]/45
                            bg-white
                            p-2
                            shadow-[0_3px_16px_rgba(47,65,109,0.05)]
                        "
                    >
                        <button
                            type="button"
                            onClick={() => setSelectedProviderId('all')}
                            className={`
                                w-full
                                flex
                                items-center
                                gap-2.5
                                rounded-xl
                                border
                                px-2.5
                                py-2.5
                                text-left
                                transition-all
                                duration-200
                                ${selectedProviderId === 'all'
                                    ? 'bg-[#2F416D] border-[#2F416D] text-white'
                                    : 'bg-[#F5EFEB]/45 border-transparent text-[#2F416D] hover:bg-[#F5EFEB]/80'
                                }
                            `}
                        >
                            <div
                                className={`
                                    w-9
                                    h-9
                                    rounded-lg
                                    flex
                                    items-center
                                    justify-center
                                    flex-shrink-0
                                    ${selectedProviderId === 'all'
                                        ? 'bg-white/10'
                                        : 'bg-white border border-[#CBD9E6]/40 text-[#587C8D]'
                                    }
                                `}
                            >
                                <Store className="w-4 h-4" />
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[11px] font-medium truncate">
                                        Tất cả nhà cung cấp
                                    </span>

                                    <span
                                        className={`
                                            min-w-[18px]
                                            h-[18px]
                                            rounded-full
                                            px-1.5
                                            flex
                                            items-center
                                            justify-center
                                            text-[8px]
                                            font-medium
                                            ${selectedProviderId === 'all'
                                                ? 'bg-white/15 text-white'
                                                : 'bg-[#2F416D] text-white'
                                            }
                                        `}
                                    >
                                        {favorites.length}
                                    </span>
                                </div>

                                <p
                                    className={`
                                        mt-0.5
                                        text-[9px]
                                        ${selectedProviderId === 'all'
                                            ? 'text-white/60'
                                            : 'text-[#587C8D]/70'
                                        }
                                    `}
                                >
                                    {totalAllServicesCount} dịch vụ yêu thích
                                </p>
                            </div>

                            <ChevronRight
                                className={`
                                    w-3.5
                                    h-3.5
                                    flex-shrink-0
                                    ${selectedProviderId === 'all'
                                        ? 'text-white/70'
                                        : 'text-[#CBD9E6]'
                                    }
                                `}
                            />
                        </button>

                        <div className="my-2 h-px bg-[#CBD9E6]/25" />

                        <div className="space-y-1 max-h-[455px] overflow-y-auto pr-0.5 scrollbar-thin">
                            {favorites.map((provider) => {
                                const isSelected =
                                    selectedProviderId === provider.providerId;

                                return (
                                    <button
                                        key={provider.providerId}
                                        type="button"
                                        onClick={() =>
                                            setSelectedProviderId(
                                                provider.providerId
                                            )
                                        }
                                        className={`
                                            group
                                            relative
                                            w-full
                                            flex
                                            items-center
                                            gap-2.5
                                            rounded-xl
                                            border
                                            px-2.5
                                            py-2
                                            text-left
                                            transition-all
                                            duration-200
                                            ${isSelected
                                                ? 'bg-[#F5EFEB]/80 border-[#CBD9E6]/70'
                                                : 'bg-transparent border-transparent hover:bg-[#F5EFEB]/45'
                                            }
                                        `}
                                    >
                                        {isSelected && (
                                            <span
                                                className="
                                                    absolute
                                                    left-0
                                                    top-2.5
                                                    bottom-2.5
                                                    w-[3px]
                                                    rounded-r-full
                                                    bg-[#2F416D]
                                                "
                                            />
                                        )}

                                        <div
                                            className="
                                                w-9
                                                h-9
                                                rounded-lg
                                                overflow-hidden
                                                bg-[#F5EFEB]
                                                border
                                                border-[#CBD9E6]/45
                                                flex
                                                items-center
                                                justify-center
                                                flex-shrink-0
                                            "
                                        >
                                            {provider.avatar ? (
                                                <img
                                                    src={provider.avatar}
                                                    alt={provider.providerName}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <span className="text-[10px] font-medium text-[#587C8D]">
                                                    {getInitials(
                                                        provider.providerName
                                                    )}
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <p
                                                className="
                                                    text-[11px]
                                                    font-medium
                                                    text-[#2F416D]
                                                    truncate
                                                    leading-tight
                                                "
                                                title={provider.providerName}
                                            >
                                                {provider.providerName}
                                            </p>

                                            <p
                                                className="
                                                    mt-1
                                                    text-[9px]
                                                    text-[#587C8D]/70
                                                    truncate
                                                "
                                                title={provider.role}
                                            >
                                                {provider.role}
                                            </p>
                                        </div>

                                        <span
                                            className={`
                                                min-w-[21px]
                                                h-[21px]
                                                rounded-lg
                                                px-1.5
                                                flex
                                                items-center
                                                justify-center
                                                text-[9px]
                                                font-medium
                                                flex-shrink-0
                                                ${isSelected
                                                    ? 'bg-[#2F416D] text-white'
                                                    : 'bg-[#F5EFEB] text-[#587C8D]'
                                                }
                                            `}
                                        >
                                            {provider.services.length}
                                        </span>

                                        <ChevronRight
                                            className={`
                                                w-3
                                                h-3
                                                flex-shrink-0
                                                transition-colors
                                                ${isSelected
                                                    ? 'text-[#2F416D]'
                                                    : 'text-[#CBD9E6] group-hover:text-[#587C8D]'
                                                }
                                            `}
                                        />
                                    </button>
                                );
                            })}
                        </div>
                    </aside>

                    {/* Danh sách dịch vụ */}
                    <section
                        className="
                            rounded-2xl
                            border
                            border-[#CBD9E6]/45
                            bg-white
                            p-3
                            sm:p-4
                            shadow-[0_3px_16px_rgba(47,65,109,0.05)]
                            min-w-0
                        "
                    >
                        <div
                            className="
                                flex
                                flex-col
                                sm:flex-row
                                sm:items-center
                                sm:justify-between
                                gap-2
                                mb-3
                                px-1
                            "
                        >
                            <div className="min-w-0">
                                <h2 className="text-[13px] font-medium text-[#2F416D] truncate">
                                    {displayedTitle}
                                </h2>

                                <p className="mt-1 text-[10px] text-[#587C8D]/70">
                                    {displayedServices.length} dịch vụ đang hiển thị
                                </p>
                            </div>

                            {selectedProvider && (
                                <button
                                    type="button"
                                    onClick={() => setSelectedProviderId('all')}
                                    className="
                                        self-start
                                        sm:self-auto
                                        rounded-lg
                                        px-2.5
                                        py-1.5
                                        text-[9px]
                                        font-medium
                                        text-[#587C8D]
                                        hover:bg-[#F5EFEB]
                                        transition-colors
                                    "
                                >
                                    Xem tất cả
                                </button>
                            )}
                        </div>

                        <div className="max-h-[495px] overflow-y-auto pr-1 scrollbar-thin">
                            {displayedServices.length > 0 ? (
                                <div className="space-y-3">
                                    {displayedServices.map((service) => (
                                        <article
                                            key={service.id}
                                            onClick={() =>
                                                handleGoToServiceDetail(service)
                                            }
                                            className="
                                                group
                                                rounded-xl
                                                border
                                                border-[#CBD9E6]/50
                                                bg-white
                                                p-3
                                                transition-all
                                                duration-300
                                                cursor-pointer
                                                hover:border-[#587C8D]/35
                                                hover:shadow-[0_8px_24px_rgba(47,65,109,0.08)]
                                            "
                                        >
                                            <div className="flex gap-3 sm:gap-4 min-w-0">
                                                {/* Ảnh */}
                                                <div
                                                    className="
                                                        w-20
                                                        h-20
                                                        sm:w-24
                                                        sm:h-24
                                                        rounded-xl
                                                        overflow-hidden
                                                        bg-[#F5EFEB]
                                                        border
                                                        border-[#CBD9E6]/40
                                                        flex-shrink-0
                                                    "
                                                >
                                                    {service.image ? (
                                                        <img
                                                            src={service.image}
                                                            alt={service.title}
                                                            className="
                                                                w-full
                                                                h-full
                                                                object-cover
                                                                transition-transform
                                                                duration-300
                                                                group-hover:scale-105
                                                            "
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-[#587C8D]/35">
                                                            <Tag className="w-5 h-5" />
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Nội dung */}
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div className="min-w-0">
                                                            {selectedProviderId === 'all' && (
                                                                <p
                                                                    className="
                                                                        mb-1
                                                                        text-[10px]
                                                                        font-medium
                                                                        text-[#587C8D]/80
                                                                        truncate
                                                                    "
                                                                >
                                                                    {service.providerName}
                                                                </p>
                                                            )}

                                                            <h3
                                                                className="
                                                                    text-[13px]
                                                                    sm:text-sm
                                                                    font-medium
                                                                    text-[#2F416D]
                                                                    leading-snug
                                                                    truncate
                                                                "
                                                            >
                                                                {service.title}
                                                            </h3>
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={(event) => {
                                                                event.stopPropagation();
                                                                handleRemoveService(
                                                                    service.providerId,
                                                                    service.id
                                                                );
                                                            }}
                                                            className="
                                                                p-1.5
                                                                rounded-lg
                                                                text-[#587C8D]/55
                                                                hover:text-rose-500
                                                                hover:bg-rose-50
                                                                transition-all
                                                                flex-shrink-0
                                                            "
                                                            title="Xóa khỏi danh sách yêu thích"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>

                                                    <p
                                                        className="
                                                            mt-1.5
                                                            text-[11px]
                                                            sm:text-xs
                                                            leading-relaxed
                                                            text-[#587C8D]
                                                            line-clamp-1
                                                        "
                                                    >
                                                        {service.desc}
                                                    </p>

                                                    <div
                                                        className="
                                                            mt-3
                                                            flex
                                                            flex-wrap
                                                            items-center
                                                            justify-between
                                                            gap-2
                                                        "
                                                    >
                                                        <span className="text-[10px] text-[#587C8D]/80">
                                                            {service.packageCount || 0} gói dịch vụ
                                                        </span>

                                                        <div className="flex items-center gap-3">
                                                            {service.minPrice && (
                                                                <span
                                                                    className="
                                                                        text-[12px]
                                                                        sm:text-[13px]
                                                                        font-medium
                                                                        text-rose-500
                                                                    "
                                                                >
                                                                    Từ{" "}
                                                                    {Number(
                                                                        service.minPrice
                                                                    ).toLocaleString("vi-VN")}
                                                                    đ
                                                                </span>
                                                            )}

                                                            <button
                                                                type="button"
                                                                onClick={(event) => {
                                                                    event.stopPropagation();
                                                                    handleGoToServiceDetail(
                                                                        service
                                                                    );
                                                                }}
                                                                className="
                                                                    hidden
                                                                    sm:inline-flex
                                                                    items-center
                                                                    gap-1
                                                                    rounded-lg
                                                                    bg-[#2F416D]
                                                                    px-3
                                                                    py-1.5
                                                                    text-[10px]
                                                                    font-medium
                                                                    text-white
                                                                    hover:bg-[#26385F]
                                                                    active:scale-95
                                                                    transition-all
                                                                "
                                                            >
                                                                Xem chi tiết
                                                                <ChevronRight className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </article>
                                    ))}
                                </div>
                            ) : (
                                <div
                                    className="
                                        rounded-2xl
                                        border
                                        border-dashed
                                        border-[#CBD9E6]/70
                                        bg-[#F5EFEB]/25
                                        px-4
                                        py-16
                                        text-center
                                    "
                                >
                                    <div
                                        className="
                                            w-12
                                            h-12
                                            mx-auto
                                            rounded-xl
                                            bg-white
                                            border
                                            border-[#CBD9E6]/40
                                            flex
                                            items-center
                                            justify-center
                                            text-[#587C8D]/45
                                        "
                                    >
                                        <ShoppingBag className="w-5 h-5" />
                                    </div>

                                    <h3 className="mt-3 text-sm font-medium text-[#2F416D]">
                                        Chưa có dịch vụ yêu thích
                                    </h3>

                                    <p className="mt-1 text-[11px] text-[#587C8D]/75">
                                        Những dịch vụ bạn lưu sẽ xuất hiện tại đây.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
