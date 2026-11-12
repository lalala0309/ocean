
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ChevronRight,
  ChevronDown,
  ShoppingBag,
  Store,
  RefreshCw,
  SlidersHorizontal,
  Search,
  X,
  Check,
} from "lucide-react";

import { getFavoriteServices } from "../../api/favoriteApi";
import { resolveApiUrl } from "../../utils/apiUrl";
import ServiceCard from "../../components/card/ServiceCard";

// ======================================================
// HELPERS
// ======================================================

const idKey = (value) => String(value ?? "unknown");

const toNumber = (value) => {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const formatPrice = (value, packageCount) => {
  const price = toNumber(value);

  if (price === null) {
    return "Liên hệ";
  }

  const formatted = `${price.toLocaleString("vi-VN")}đ`;

  return Number(packageCount ?? 0) > 1
    ? `Từ ${formatted}`
    : formatted;
};

const getRows = (response) => {
  if (Array.isArray(response)) {
    return response;
  }

  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.content)) {
    return response.content;
  }

  if (Array.isArray(response?.data?.content)) {
    return response.data.content;
  }

  return [];
};

// ======================================================
// CÁC LỰA CHỌN SẮP XẾP
// ======================================================

const SORT_OPTIONS = [
  { value: "DEFAULT", label: "Mặc định" },
  { value: "POPULAR", label: "Phổ biến" },
  { value: "RATING", label: "Đánh giá cao" },
  { value: "PRICE_ASC", label: "Giá thấp đến cao" },
  { value: "PRICE_DESC", label: "Giá cao đến thấp" },
];

// ======================================================
// AVATAR NHÀ CUNG CẤP
// ======================================================

function ProviderAvatar({ src, name }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div
      className="
        flex h-10 w-10 shrink-0
        items-center justify-center
        overflow-hidden rounded-xl
        border border-[#DDE5EC]
        bg-[#F5EFEB]
        text-xs font-semibold text-[#587C8D]
      "
    >
      {src && !failed ? (
        <img
          src={src}
          alt={name || "Nhà cung cấp"}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <Store size={18} strokeWidth={1.8} />
      )}
    </div>
  );
}

// ======================================================
// BỘ SẮP XẾP TÙY CHỈNH
// ======================================================

function SortDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const buttonRef = useRef(null);

  const selectedOption =
    SORT_OPTIONS.find((option) => option.value === value) ??
    SORT_OPTIONS[0];

  // Đóng menu khi click ra ngoài hoặc nhấn Escape
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handleClickOutside
    );
    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleClickOutside
      );
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);

  return (
    <div
      ref={dropdownRef}
      className="relative z-20 w-full sm:w-[165px] sm:shrink-0"
    >
      {/* NÚT SẮP XẾP */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((previous) => !previous)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={`Sắp xếp: ${selectedOption.label}`}
        className={`
          flex h-[34px] w-full
          items-center gap-2
          rounded-lg
          border border-[#2F416D]
          bg-[#2F416D]
          px-2.5
          text-left
          text-[11px]
          font-semibold
          text-white
          shadow-[0_2px_5px_rgba(47,65,109,0.10)]
          transition-all duration-200
          hover:bg-[#3B5080]
          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-offset-2
          focus-visible:outline-[#587C8D]
          ${open ? "bg-[#3B5080]" : ""}
        `}
      >
        <SlidersHorizontal
          size={14}
          strokeWidth={1.8}
          className="shrink-0"
        />

        <span className="min-w-0 flex-1 truncate">
          {selectedOption.label}
        </span>

        <ChevronDown
          size={14}
          strokeWidth={2}
          className={`
            shrink-0 transition-transform duration-200
            ${open ? "rotate-180" : ""}
          `}
        />
      </button>

      {/* DANH SÁCH SẮP XẾP */}
        {open && (
        <div
            className="
            absolute left-0 top-full
            z-50 mt-1.5
            w-full
            overflow-hidden
            rounded-lg
            border border-[#DCE5F1]
            bg-white
            p-1
            shadow-[0_8px_22px_rgba(47,65,109,0.12)]
            "
        >
          {SORT_OPTIONS.map((option) => {
            const active = value === option.value;

            return (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  buttonRef.current?.focus();
                }}
                className={`
                flex h-[34px] w-full
                items-center justify-between
                gap-1
                rounded-md
                px-2
                text-left
                text-[11px]
                transition-colors duration-150
                ${
                    active
                    ? "bg-[#EDF3FB] font-semibold text-[#2F416D]"
                    : "font-medium text-[#657895] hover:bg-[#F5F7FA] hover:text-[#2F416D]"
                }
                `}
              >
                <span className="truncate">
                  {option.label}
                </span>

                {active && (
                  <Check
                    size={14}
                    strokeWidth={2.2}
                    className="shrink-0 text-[#2F416D]"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ======================================================
// FAVORITE SERVICES PAGE
// ======================================================

export default function FavoriteServicesPage() {
  const navigate = useNavigate();

  // ====================================================
  // STATE
  // ====================================================

  const [favorites, setFavorites] = useState([]);

  const [selectedProviderId, setSelectedProviderId] =
    useState("all");

  const [sortBy, setSortBy] = useState("DEFAULT");
  const [searchQuery, setSearchQuery] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ====================================================
  // TẢI DANH SÁCH YÊU THÍCH
  // ====================================================

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getFavoriteServices();
      const rows = getRows(response);

      const grouped = new Map();

      rows.forEach((item) => {
        const providerId =
          item.providerId ??
          item.providerProfileId ??
          item.provider?.profileId;

        const providerKey = idKey(providerId);

        // ----------------------------------------------
        // TẠO NHÓM NHÀ CUNG CẤP
        // ----------------------------------------------

        if (!grouped.has(providerKey)) {
          grouped.set(providerKey, {
            providerId: providerKey,

            profileId:
              item.providerProfileId ??
              item.provider?.profileId ??
              providerId,

            providerName:
              item.providerName ??
              item.provider?.shopName ??
              item.provider?.name ??
              "Nhà cung cấp",

            avatar: resolveApiUrl(
              item.providerAvatar ??
              item.providerAvatarUrl ??
              item.provider?.avatar ??
              null
            ),

            services: [],
          });
        }

        const group = grouped.get(providerKey);

        // ----------------------------------------------
        // THÔNG TIN DỊCH VỤ
        // ----------------------------------------------

        const serviceId =
          item.serviceId ??
          item.service?.serviceId ??
          item.id;

        if (serviceId == null) {
          return;
        }

        // ----------------------------------------------
        // CHUYỂN DỮ LIỆU SANG SERVICECARD
        // ----------------------------------------------

        const cardItem = {
          id: serviceId,
          serviceId,

          title:
            item.serviceName ??
            item.service?.serviceName ??
            item.title ??
            "Dịch vụ",

          image: resolveApiUrl(
            item.serviceImageUrl ??
            item.serviceImage ??
            item.imageUrl ??
            item.image ??
            null
          ),

          // PROVIDER
          providerName: group.providerName,
          providerAvatar: group.avatar,
          providerProfileId: group.profileId,

          provider: {
            profileId: group.profileId,
            name: group.providerName,
            shopName: group.providerName,
            avatar: group.avatar,
          },

        // ==========================================
        // THỐNG KÊ DỊCH VỤ
        // ==========================================

        // Điểm trung bình đánh giá dịch vụ
        rating: toNumber(item.ratingAvg),

        // Tổng số lượt đánh giá dịch vụ
        reviewCount: toNumber(item.ratingCount),

        // Tổng lượt đặt hoàn thành của dịch vụ
        bookingCount: toNumber(item.bookingCount),

          // GIÁ
          minPrice: toNumber(item.minPrice),
          packageCount: toNumber(item.packageCount),

          price: formatPrice(
            item.minPrice,
            item.packageCount
          ),

          // TRẠNG THÁI NHÀ CUNG CẤP
          currentOpen:
            item.currentOpen ??
            item.providerCurrentOpen ??
            item.provider?.currentOpen,

          providerAccountStatus:
            item.providerAccountStatus ??
            item.providerStatus,

          // ƯU ĐÃI
          isDiscount: item.isDiscount === true,
          discountType: item.discountType,
          discountPercent: item.discountPercent,
          discountValue: item.discountValue,
          oldPrice: item.oldPrice,
        };

        // ----------------------------------------------
        // TRÁNH TRÙNG DỊCH VỤ
        // ----------------------------------------------

        const existed = group.services.some(
          (service) =>
            idKey(service.serviceId) === idKey(serviceId)
        );

        if (!existed) {
          group.services.push(cardItem);
        }
      });

      setFavorites([...grouped.values()]);
    } catch (err) {
      console.error(
        "Lỗi tải danh sách dịch vụ yêu thích:",
        err
      );

      setError(
        "Không thể tải danh sách yêu thích. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ====================================================
  // LOAD DỮ LIỆU BAN ĐẦU
  // ====================================================

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  // ====================================================
  // ĐỒNG BỘ KHI SERVICECARD THAY ĐỔI YÊU THÍCH
  // ====================================================

  useEffect(() => {
    const handleFavoriteUpdated = (event) => {
      const { serviceId, isFavorite } =
        event.detail || {};

      if (serviceId == null) {
        return;
      }

      // Bỏ yêu thích
      if (isFavorite === false) {
        setFavorites((previous) =>
          previous
            .map((provider) => ({
              ...provider,

              services: provider.services.filter(
                (service) =>
                  idKey(service.serviceId) !==
                  idKey(serviceId)
              ),
            }))
            .filter(
              (provider) => provider.services.length > 0
            )
        );
      }

      // Thêm yêu thích
      if (isFavorite === true) {
        loadFavorites();
      }
    };

    window.addEventListener(
      "ocean-favorite-updated",
      handleFavoriteUpdated
    );

    return () => {
      window.removeEventListener(
        "ocean-favorite-updated",
        handleFavoriteUpdated
      );
    };
  }, [loadFavorites]);

  // ====================================================
  // THỐNG KÊ
  // ====================================================

  const totalServices = useMemo(() => {
    return favorites.reduce(
      (total, provider) =>
        total + provider.services.length,
      0
    );
  }, [favorites]);

  const selectedProvider = useMemo(() => {
    return favorites.find(
      (provider) =>
        provider.providerId === selectedProviderId
    );
  }, [favorites, selectedProviderId]);

  // Nếu provider không còn dịch vụ thì quay về Tất cả
  useEffect(() => {
    if (
      !loading &&
      selectedProviderId !== "all" &&
      !selectedProvider
    ) {
      setSelectedProviderId("all");
    }
  }, [
    loading,
    selectedProviderId,
    selectedProvider,
  ]);

  // ====================================================
  // LỌC PROVIDER + TÌM KIẾM + SẮP XẾP
  // ====================================================

  const displayedServices = useMemo(() => {
    const keyword = searchQuery
      .trim()
      .toLocaleLowerCase("vi-VN");

    // 1. LỌC THEO NHÀ CUNG CẤP
    const services = favorites
      .filter(
        (provider) =>
          selectedProviderId === "all" ||
          provider.providerId === selectedProviderId
      )
      .flatMap((provider) => provider.services)

      // 2. TÌM TÊN DỊCH VỤ HOẶC NHÀ CUNG CẤP
      .filter((service) => {
        if (!keyword) {
          return true;
        }

        return [
          service.title,
          service.providerName,
        ].some((value) =>
          String(value ?? "")
            .toLocaleLowerCase("vi-VN")
            .includes(keyword)
        );
      });

    // 3. SẮP XẾP TRÊN BẢN SAO
    const sorted = [...services];

    const getCount = (value) => toNumber(value) ?? 0;
    const getPrice = (service) =>
      toNumber(service.minPrice);

    switch (sortBy) {
      case "POPULAR":
        sorted.sort(
          (a, b) =>
            getCount(b.bookingCount) -
            getCount(a.bookingCount)
        );
        break;

      case "RATING":
        sorted.sort(
          (a, b) =>
            getCount(b.rating) -
              getCount(a.rating) ||
            getCount(b.reviewCount) -
              getCount(a.reviewCount)
        );
        break;

      case "PRICE_ASC":
        sorted.sort((a, b) => {
          const x = getPrice(a);
          const y = getPrice(b);

          if (x === null && y === null) return 0;
          if (x === null) return 1;
          if (y === null) return -1;

          return x - y;
        });
        break;

      case "PRICE_DESC":
        sorted.sort((a, b) => {
          const x = getPrice(a);
          const y = getPrice(b);

          if (x === null && y === null) return 0;
          if (x === null) return 1;
          if (y === null) return -1;

          return y - x;
        });
        break;

      default:
        // Mặc định giữ nguyên thứ tự API
        break;
    }

    return sorted;
  }, [
    favorites,
    selectedProviderId,
    sortBy,
    searchQuery,
  ]);

  const hasSearch = searchQuery.trim().length > 0;

  // ====================================================
  // GIAO DIỆN
  // ====================================================

  return (
    <div
      className="
        min-h-[calc(100dvh-112px)]
        bg-[#F5EFEB]
        font-sans
        text-[#2F416D]
        antialiased
      "
    >
      {/* ==============================================
          HEADER
      ============================================== */}

      <header
        className="
          border-b border-[#DCE5F1]
          bg-white
          px-3 py-3
          sm:px-4
        "
      >
        <div
          className="
            mx-auto flex w-full max-w-[1300px]
            items-center gap-3
          "
        >
          <button
            type="button"
            onClick={() => navigate(-1)}
            title="Quay lại"
            aria-label="Quay lại trang trước"
            className="
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-xl
              border border-[#E0E8F3]
              bg-[#EDF3FB]
              text-[#2F416D]
              transition-all duration-200
              hover:border-[#C7D5EA]
              hover:bg-[#E3EBF7]
              active:scale-95
            "
          >
            <ArrowLeft size={19} strokeWidth={1.8} />
          </button>

          <h1 className="text-[18px] font-bold tracking-tight">
            Dịch vụ yêu thích
          </h1>
        </div>
      </header>

      {/* ==============================================
          NỘI DUNG CHÍNH
      ============================================== */}

      <div
        className="
          mx-auto w-full max-w-[1300px]
          px-3 py-3 sm:px-4
        "
      >
        <div
          className="
            grid grid-cols-1
            items-start gap-3
            lg:grid-cols-[270px_minmax(0,1fr)]
          "
        >

        <aside
        className="
            overflow-hidden
            rounded-[17px]
            border border-[#DCE5F1]
            bg-white p-3
            shadow-[0_4px_18px_rgba(47,65,109,0.045)]
        "
        >
        {/* ======================================
            TIÊU ĐỀ NHÀ CUNG CẤP
        ====================================== */}
        <div
            className="
            mb-3 flex items-center
            justify-between gap-2
            px-2 pt-1
            "
        >
            <h2 className="text-[14px] font-bold text-[#2F416D]">
            Nhà cung cấp
            </h2>

            <span
            className="
                shrink-0 rounded-full
                bg-[#EDF3FB]
                px-2.5 py-1
                text-[11px] font-medium
                text-[#587C8D]
            "
            >
            {favorites.length} 
            </span>
        </div>

        {/* ======================================
            LỌC TẤT CẢ
        ====================================== */}
        <button
            type="button"
            onClick={() => setSelectedProviderId("all")}
            aria-pressed={selectedProviderId === "all"}
            className={`
            flex w-full items-center gap-3
            rounded-xl border
            px-3 py-3 text-left
            transition-all duration-200
            ${
                selectedProviderId === "all"
                ? "border-[#AFC4E3] bg-[#EDF3FB] shadow-sm"
                : "border-transparent bg-[#FAFBFC] hover:border-[#DCE5F1] hover:bg-[#F4F7FB]"
            }
            `}
        >
            <div
            className={`
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl
                ${
                selectedProviderId === "all"
                    ? "bg-[#D8E6F7] text-[#2F416D]"
                    : "bg-[#EDF2F7] text-[#587C8D]"
                }
            `}
            >
            <Store size={19} strokeWidth={1.8} />
            </div>

            <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-[#2F416D]">
                Tất cả
            </p>

            <p className="mt-1 text-[11px] text-[#718198]">
                {totalServices} dịch vụ yêu thích
            </p>
            </div>

            {selectedProviderId === "all" ? (
            <span
                className="
                flex h-7 w-7 shrink-0
                items-center justify-center
                rounded-full bg-[#2F416D]
                text-white
                "
            >
                <Check size={16} strokeWidth={2.4} />
            </span>
            ) : (
            <ChevronRight
                size={16}
                className="shrink-0 text-[#9AAEB9]"
            />
            )}
        </button>

        {/* ĐƯỜNG PHÂN CÁCH */}
        <div className="mx-1 my-3 border-t border-[#E7EDF2]" />

        {/* ======================================
            DANH SÁCH NHÀ CUNG CẤP
        ====================================== */}
        <div className="max-h-[540px] space-y-1 overflow-y-auto">
            {favorites.map((provider) => {
            const active =
                selectedProviderId === provider.providerId;

            return (
                <button
                key={provider.providerId}
                type="button"
                onClick={() =>
                    setSelectedProviderId(provider.providerId)
                }
                aria-pressed={active}
                className={`
                    flex w-full items-center
                    gap-3 rounded-xl border
                    px-2.5 py-2.5
                    text-left
                    transition-all duration-200
                    ${
                    active
                        ? "border-[#CBD9E6] bg-[#EFF4FA]"
                        : "border-transparent hover:bg-[#F5EFEB]/65"
                    }
                `}
                >
                <ProviderAvatar
                    src={provider.avatar}
                    name={provider.providerName}
                />

                <div className="min-w-0 flex-1">
                    <p
                    className="
                        truncate text-[12px]
                        font-bold text-[#2F416D]
                    "
                    >
                    {provider.providerName}
                    </p>

                    <p className="mt-1 text-[11px] text-[#718198]">
                    {provider.services.length} dịch vụ yêu thích
                    </p>
                </div>

                <span
                    className={`
                    flex h-7 min-w-7
                    shrink-0 items-center
                    justify-center rounded-full
                    px-1.5 text-[11px]
                    font-semibold
                    ${
                        active
                        ? "bg-[#2F416D] text-white"
                        : "bg-[#F5EFEB] text-[#718198]"
                    }
                    `}
                >
                    {provider.services.length}
                </span>

                {active ? (
                    <Check
                    size={16}
                    strokeWidth={2.2}
                    className="shrink-0 text-[#2F416D]"
                    />
                ) : (
                    <ChevronRight
                    size={15}
                    className="shrink-0 text-[#9AAEB9]"
                    />
                )}
                </button>
            );
            })}

            {!loading && favorites.length === 0 && (
            <p
                className="
                px-3 py-5 text-center
                text-[12px] text-[#587C8D]
                "
            >
                Chưa có nhà cung cấp nào.
            </p>
            )}
        </div>
        </aside>


          {/* ==========================================
              DANH SÁCH DỊCH VỤ
          ========================================== */}

          <main
            className="
              min-w-0
              rounded-[17px]
              border border-[#DCE5F1]
              bg-white
              p-3.5
              shadow-[0_4px_18px_rgba(47,65,109,0.045)]
            "
          >
            {/* ======================================
                HEADER DANH SÁCH
            ====================================== */}

            <div className="mb-3 flex flex-col gap-1.5">
              {/* TIÊU ĐỀ */}
              <div
                className="
                  flex flex-wrap
                  items-center justify-between
                  gap-2
                "
              >

                <div className="min-w-0 pl-2">
                    <h2 className="text-[15px] font-bold text-[#2F416D]">
                        {selectedProvider?.providerName ||
                        "Tất cả dịch vụ yêu thích"}

                        <span className="ml-1.5 font-medium text-[#718198]">
                        ({displayedServices.length})
                        </span>
                    </h2>
                </div>
                {selectedProvider && (
                  <button
                    type="button"
                    onClick={() => setSelectedProviderId("all")}
                    className="
                      shrink-0
                      rounded-lg
                      px-3 py-1.5
                      text-[11px]
                      font-semibold
                      text-[#587C8D]
                      hover:bg-[#F5EFEB]
                      hover:text-[#2F416D]
                    "
                  >
                    Xem tất cả
                  </button>
                )}
              </div>

              {/* ======================================
                  TÌM KIẾM + SẮP XẾP CÙNG HÀNG
              ====================================== */}

              <div
                className="
                flex flex-col gap-2
                sm:flex-row
                sm:items-center
                sm:justify-end
                "
              >
                {/* THANH TÌM KIẾM */}
                <div
                    className="
                    relative
                    w-full
                    sm:w-[390px]
                    sm:max-w-[min(100%,390px)]
                    sm:flex-none
                    "
                >
                  <Search
                    size={15}
                    strokeWidth={1.8}
                    className="
                      pointer-events-none
                      absolute left-3 top-1/2
                      -translate-y-1/2
                      text-[#8191A5]
                    "
                  />

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(event) =>
                      setSearchQuery(event.target.value)
                    }
                    placeholder="Tìm dịch vụ, nhà cung cấp..."
                    aria-label="Tìm kiếm dịch vụ yêu thích"
                    className="
                      h-[34px] w-full
                      rounded-lg
                      border border-[#DCE5F1]
                      bg-[#FAFBFC]
                      pl-9 pr-8
                      text-[11px]
                      text-[#2F416D]
                      outline-none
                      transition-colors duration-200
                      placeholder:text-[#9AA8B8]
                      hover:border-[#B7C9D9]
                      focus:border-[#587C8D]
                      focus:bg-white
                    "
                  />

                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Xóa tìm kiếm"
                      className="
                        absolute right-2 top-1/2
                        flex h-5 w-5
                        -translate-y-1/2
                        items-center justify-center
                        rounded-md
                        text-[#91A1B3]
                        hover:bg-[#EDF3FB]
                        hover:text-[#2F416D]
                      "
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* MENU SẮP XẾP */}
                <SortDropdown
                  value={sortBy}
                  onChange={setSortBy}
                />
              </div>
            </div>

            {/* ======================================
                HIỂN THỊ DỮ LIỆU
            ====================================== */}

            {error ? (
              <div className="rounded-xl border border-[#DDE5EC] px-4 py-10 text-center">
                <p className="text-[12px] text-[#587C8D]">
                  {error}
                </p>

                <button
                  type="button"
                  onClick={loadFavorites}
                  className="
                    mx-auto mt-4
                    flex items-center gap-2
                    rounded-lg bg-[#2F416D]
                    px-4 py-2
                    text-[12px] font-semibold
                    text-white
                    hover:bg-[#26375E]
                  "
                >
                  <RefreshCw size={14} />
                  Thử lại
                </button>
              </div>
            ) : loading ? (
              <div className="rounded-xl border border-[#DDE5EC] px-4 py-12 text-center text-[12px] text-[#587C8D]">
                Đang tải dịch vụ yêu thích...
              </div>
            ) : displayedServices.length === 0 ? (
              <div
                className="
                  rounded-xl
                  border border-dashed
                  border-[#CBD9E6]
                  px-4 py-14
                  text-center
                "
              >
                {hasSearch ? (
                  <Search
                    size={28}
                    className="mx-auto text-[#9DB1BC]"
                  />
                ) : (
                  <ShoppingBag
                    size={30}
                    className="mx-auto text-[#9DB1BC]"
                  />
                )}

                <p className="mt-3 text-[13px] font-semibold">
                  {hasSearch
                    ? "Không tìm thấy dịch vụ phù hợp"
                    : "Chưa có dịch vụ yêu thích"}
                </p>

                <p className="mt-1 text-[11px] text-[#587C8D]">
                  {hasSearch
                    ? "Hãy thử tìm bằng tên dịch vụ hoặc nhà cung cấp khác."
                    : "Những dịch vụ bạn lưu sẽ xuất hiện tại đây."}
                </p>

                {hasSearch && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="
                      mt-4 rounded-lg
                      border border-[#DCE5F1]
                      bg-white px-3 py-2
                      text-[11px]
                      font-semibold
                      hover:bg-[#EDF3FB]
                    "
                  >
                    Xóa tìm kiếm
                  </button>
                )}
              </div>
            ) : (
              // ====================================
              // GIỮ NGUYÊN SERVICECARD
              // ====================================
              <div
                className="
                  grid grid-cols-1
                  gap-3
                  sm:grid-cols-2
                  lg:grid-cols-3
                  xl:grid-cols-4
                "
              >
                {displayedServices.map((service) => (
                  <div
                    key={service.serviceId}
                    className="min-w-0"
                  >
                    <ServiceCard item={service} />
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
