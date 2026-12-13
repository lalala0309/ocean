import { parseApiDateTime, DISPLAY_TIME_ZONE } from "../../utils/dateTime";

import {
    AlertCircle,
    ArrowLeft,
    CalendarCheck,
    CalendarDays,
    Camera,
    ChartNoAxesColumn,
    Check,
    ChevronRight,
    ClipboardList,
    Eye,
    EyeOff,
    FileText,
    Headset,
    Heart,
    Info,
    Languages,
    LoaderCircle,
    LockKeyhole,
    LogOut,
    Mail,
    MessageSquareText,
    Pencil,
    Phone,
    RefreshCw,
    Settings,
    ShieldCheck,
    Star,
    SunMoon,
    UserRound,
    UserRoundX,
    Wallet,
    X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
    getCustomerActivityStatistics,
} from "../../api/BookingApi";
import { getFavoriteServices } from "../../api/favoriteApi";
import {
    getMyReviewCount,
} from "../../api/ReviewApi";
import {
    getProfile,
    updateProfile,
    uploadAvatar,
    uploadCover,
} from "../../api/UserApi";
import defaultCover from "../../assets/images/ocean-background-default.png";
import ChangePasswordSection from "../../components/profile/ChangePasswordSection";
import ComplaintSection, {
    prefetchCustomerBookings,
    prefetchCustomerComplaints,
} from "../../components/profile/ComplaintSection";
import DeleteAccountSection from "../../components/profile/DeleteAccountSection";
import RefundSection from "../../components/profile/RefundSection";
import {
    HELP_LINKS,
} from "../../config/helpLinks";
import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";
// =====================================================
// OCEAN COLOR SYSTEM
// =====================================================

const NAVY = "#2F416D";
const TEAL = "#587C8D";
const SKY = "#CBD9E6";
const BEIGE = "#F5EFEB";

const card =
    "rounded-[18px] border border-[#CBD9E6]/60 bg-white " +
    "shadow-[0_6px_24px_rgba(47,65,109,0.055)]";

const inputClass =
    "w-full rounded-lg border border-[#CBD9E6] bg-white " +
    "px-3 py-2 text-[12px] leading-5 text-[#2F416D] outline-none " +
    "transition-colors duration-200 " +
    "focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/15";

const motion =
    "transition-all duration-[380ms] " +
    "ease-[cubic-bezier(0.22,1,0.36,1)] " +
    "motion-reduce:transition-none";

const initialProfile = {
    fullName: "",
    email: "",
    phone: "",
    gender: "",
    dateOfBirth: "",
    createdAt: "",
    avatarUrl: "",
    coverUrl: "",
    reputationScore: null,
    status: null,
};

const initialStats = {
    completedBookings: null,
    totalSpending: null,
    totalReviews: null,
    totalFavorites: null,
};

const getToken = () => localStorage.getItem("token");

// =====================================================
// HELPERS
// =====================================================

function extractList(value) {
    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.content)) return value.content;
    if (Array.isArray(value?.data)) return value.data;
    if (Array.isArray(value?.data?.content)) {
        return value.data.content;
    }
    return null;
}

function normalizeStatNumber(value) {
    if (value == null || value === "") {
        return null;
    }

    if (
        typeof value !== "number" &&
        typeof value !== "string"
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) && number >= 0
        ? number
        : null;
}

function formatDate(value) {
    if (!value) return "Chưa cập nhật";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    return Number.isNaN(date.getTime())
        ? String(value)
        : date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE });
}

function maskEmail(email) {
    if (!email) return "Chưa cập nhật";

    const [name, domain] = String(email).split("@");

    if (!domain) return email;

    return `${name.slice(0, 2)}${"*".repeat(
        Math.max(3, name.length - 2)
    )}@${domain}`;
}

function maskPhone(phone) {
    if (!phone) return "Chưa cập nhật";

    const value = String(phone);

    return value.length <= 6
        ? value
        : `${value.slice(0, 3)}${"*".repeat(
            value.length - 6
        )}${value.slice(-3)}`;
}

function normalizeGender(value) {
    return (
        {
            MALE: "Nam",
            FEMALE: "Nữ",
            OTHER: "Khác",
            Nam: "Nam",
            "Nữ": "Nữ",
            "Khác": "Khác",
        }[value] || ""
    );
}

function normalizeProfile(data) {
    return {
        fullName: data?.fullName ?? "",
        email: data?.email ?? "",
        phone: data?.phone ?? "",
        gender: normalizeGender(data?.gender),
        dateOfBirth: data?.dateOfBirth ?? "",
        createdAt: data?.createdAt ?? "",
        avatarUrl: data?.avatarUrl ?? "",
        coverUrl: data?.coverUrl ?? "",
        reputationScore: data?.reputationScore ?? null,
        status: data?.status ?? null,
    };
}

// =====================================================
// PROFILE INFORMATION ROW
// =====================================================

function ProfileRow({ icon: Icon, label, value, action }) {
    return (
        <div className="flex min-w-0 items-center gap-2.5 py-2">
            <Icon
                size={16}
                strokeWidth={1.9}
                className="shrink-0 text-[#587C8D]"
            />

            <span className="shrink-0 text-[12px] leading-5 text-[#587C8D]">
                {label}
            </span>

            <div className="ml-auto flex min-w-0 items-center gap-1">
                <span
                    className="truncate text-right text-[12px] font-semibold leading-5 text-[#2F416D]"
                    title={value}
                >
                    {value}
                </span>

                {action}
            </div>
        </div>
    );
}

// =====================================================
// ACTIVITY SUMMARY
// =====================================================

function ActivitySummary({
    stats,
    loading,
}) {
    const items = [
        {
            label: "Đơn hoàn thành",
            value: stats.completedBookings,
            icon: CalendarCheck,
            color: TEAL,
            bg: SKY,
        },
        {
            label: "Tổng chi tiêu",
            value:
                stats.totalSpending == null
                    ? null
                    : `${Number(
                        stats.totalSpending
                    ).toLocaleString("vi-VN")} đ`,
            icon: Wallet,
            color: TEAL,
            bg: BEIGE,
        },
        {
            label: "Đánh giá đã viết",
            value: stats.totalReviews,
            icon: Star,
            color: TEAL,
            bg: SKY,
        },
        {
            label: "Dịch vụ yêu thích",
            value: stats.totalFavorites,
            icon: Heart,
            color: TEAL,
            bg: BEIGE,
        },
    ];

    return (
        <section className={`${card} px-4 py-3.5 sm:px-5`}>
            <div className="mb-3.5 flex items-center gap-2">
                <ChartNoAxesColumn size={18} color={NAVY} />

                <h2 className="text-[13px] font-semibold leading-5 text-[#2F416D]">
                    Hoạt động của bạn
                </h2>

                <span
                    title="Chỉ hiển thị số liệu được xác minh từ API."
                    className="text-[#587C8D]"
                >
                    <Info size={14} />
                </span>
            </div>

            <div className="grid grid-cols-2 gap-y-4 sm:grid-cols-4 sm:gap-y-0">
                {items.map((item, index) => {
                    const Icon = item.icon;
                    const Component = item.onClick ? "button" : "div";

                    return (
                        <Component
                            key={item.label}
                            {...(item.onClick
                                ? {
                                    type: "button",
                                    onClick: item.onClick,
                                }
                                : {})}
                            className={[
                                "flex min-w-0 flex-col items-center justify-center",
                                "px-2 text-center",
                                index > 0
                                    ? "sm:border-l sm:border-[#CBD9E6]/60"
                                    : "",
                                item.onClick
                                    ? "group cursor-pointer rounded-lg transition-colors duration-200 hover:bg-[#F5EFEB]"
                                    : "",
                            ].join(" ")}
                        >
                            <div
                                className="mb-2 flex h-9 w-9 items-center justify-center rounded-full"
                                style={{
                                    backgroundColor: item.bg,
                                }}
                            >
                                <Icon
                                    size={18}
                                    strokeWidth={1.9}
                                    color={item.color}
                                />
                            </div>

                            <p className="max-w-full truncate text-[16px] font-bold leading-6 text-[#2F416D]">
                                {loading && item.value == null
                                    ? "…"
                                    : item.value ?? "—"}
                            </p>

                            <p className="mt-0.5 text-[12px] leading-5 text-[#587C8D]">
                                {item.label}
                            </p>
                        </Component>
                    );
                })}
            </div>
        </section>
    );
}

// =====================================================
// MAIN MENU ITEM
// =====================================================

function MenuItem({
    icon: Icon,
    title,
    description,
    onClick,
    last,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={[
                "group flex w-full items-center gap-3 px-1 py-3",
                "text-left transition-colors duration-200",
                "hover:bg-[#F5EFEB]/60",
                !last
                    ? "border-b border-[#CBD9E6]/50"
                    : "",
            ].join(" ")}
        >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50 text-[#587C8D]">
                <Icon size={18} strokeWidth={1.8} />
            </div>

            <div className="min-w-0 flex-1">
                <h3 className="text-[13px] font-semibold leading-5 text-[#2F416D]">
                    {title}
                </h3>

                <p className="mt-0.5 text-[12px] leading-5 text-[#587C8D]">
                    {description}
                </p>
            </div>

            <ChevronRight
                size={17}
                className="shrink-0 text-[#587C8D] transition-transform duration-200 group-hover:translate-x-1"
            />
        </button>
    );
}

// =====================================================
// DETAIL ROW
// =====================================================

function DetailRow({
    icon: Icon,
    title,
    description,
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="
        flex w-full items-center gap-3
        border-b border-[#CBD9E6]/50
        px-1 py-2.5 text-left
        transition-colors duration-200
        hover:bg-[#F5EFEB]/60
        last:border-b-0
      "
        >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50">
                <Icon size={16} color={TEAL} />
            </span>

            <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold leading-5 text-[#2F416D]">
                    {title}
                </span>

                {description && (
                    <span className="mt-0.5 block text-[12px] leading-5 text-[#587C8D]">
                        {description}
                    </span>
                )}
            </span>

            <ChevronRight
                size={16}
                className="shrink-0 text-[#587C8D]"
            />
        </button>
    );
}

// =====================================================
// EMPTY / INFORMATION NOTICE
// =====================================================

function Notice({
    icon: Icon = Info,
    title,
    description,
    action,
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#CBD9E6]/60 bg-[#F5EFEB]/35 px-4 py-7 text-center">
            <span className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-[#CBD9E6]/60">
                <Icon size={19} color={TEAL} />
            </span>

            <p className="text-[13px] font-semibold leading-5 text-[#2F416D]">
                {title}
            </p>

            <p className="mt-1 max-w-[420px] text-[12px] leading-5 text-[#587C8D]">
                {description}
            </p>

            {action}
        </div>
    );
}

// =====================================================
// SUPPORT TOPICS
// Chỉ khai báo danh mục, nội dung chi tiết sẽ làm sau.
// =====================================================

// =====================================================
// SUPPORT TOPICS
// =====================================================

const supportTopics = [
    {
        key: "guide",

        title: "Hướng dẫn sử dụng",

        description:
            "Đặt dịch vụ, thanh toán, theo dõi và đánh giá",

        icon: CalendarDays,

        to: HELP_LINKS.guide,
    },
    {
        key: "huy-hoan-tien",

        title: "Chính sách hủy và hoàn tiền",

        description:
            "Điều kiện hủy và quy trình xử lý hoàn tiền",

        icon: Wallet,

        to: HELP_LINKS.cancellationRefund,
    },
    {
        key: "khieu-nai",

        title: "Giải quyết khiếu nại",

        description:
            "Tìm hiểu quy trình gửi và xử lý khiếu nại",

        icon: ClipboardList,

        to: HELP_LINKS.complaints,
    },
    {
        key: "terms",

        title: "Điều khoản sử dụng",

        description:
            "Quyền lợi, nghĩa vụ và quy định sử dụng Ocean",

        icon: FileText,

        to: HELP_LINKS.terms,
    },
    {
        key: "regulations",

        title: "Quy chế hoạt động",

        description:
            "Nguyên tắc và quy trình hoạt động của Ocean",

        icon: ClipboardList,

        to: HELP_LINKS.regulations,
    },
    {
        key: "privacy",

        title: "Chính sách bảo mật",

        description:
            "Bảo vệ thông tin cá nhân và quyền riêng tư",

        icon: ShieldCheck,

        to: HELP_LINKS.privacy,
    },
    {
        key: "faq",

        title: "Câu hỏi thường gặp",

        description:
            "Giải đáp những thắc mắc phổ biến",

        icon: MessageSquareText,

        to: HELP_LINKS.faq,
    },
];
// =====================================================
// SIDEBAR NAVIGATION
// =====================================================
const sidebarItems = [
    {
        key: "home",
        label: "Tôi",
        icon: UserRound,
    },
    {
        key: "refund",
        label: "Hoàn tiền",
        icon: Wallet,
    },
    {
        key: "complaint",
        label: "Khiếu nại",
        icon: ClipboardList,
    },
    {
        key: "support",
        label: "Trung tâm hỗ trợ",
        icon: Headset,
    },
    {
        key: "settings",
        label: "Cài đặt tài khoản",
        icon: Settings,
    },
];

function SidebarNavigation({
    activeSection,
    onNavigate,
}) {
    return (
        <nav
            aria-label="Điều hướng hồ sơ cá nhân"
            className="mt-2 border-t border-[#CBD9E6]/60 pt-1.5"
        >
            <div className="space-y-1">
                {sidebarItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.key;

                    return (
                        <button
                            key={item.key}
                            type="button"
                            onClick={() => onNavigate(item.key)}
                            aria-current={
                                active ? "page" : undefined
                            }
                            className={[
                                "group flex w-full items-center gap-2.5",
                                "rounded-xl px-3 py-2 text-left",
                                "text-[12px] font-semibold leading-5",
                                "transition-all duration-200",
                                active
                                    ? "bg-[#587C8D] text-white shadow-sm"
                                    : "text-[#2F416D] hover:bg-[#CBD9E6]/45",
                            ].join(" ")}
                        >
                            <Icon
                                size={17}
                                strokeWidth={1.8}
                                className="shrink-0"
                            />

                            <span className="min-w-0 flex-1">
                                {item.label}
                            </span>

                            {active && (
                                <ChevronRight size={14} />
                            )}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
}

// =====================================================
// MAIN USER PROFILE
// =====================================================

export default function UserProfile() {
    const { user } = useAuth();

    return <UserProfileContent key={user?.authId ?? "current"} />;
}

function UserProfileContent() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user: authUser } = useAuth();
    const avatarInputRef = useRef(null);
    const coverInputRef = useRef(null);
    const statsRequestRef = useRef(null);

    const [profile, setProfile] = useState(initialProfile);
    const [form, setForm] = useState(initialProfile);

    const [customerId, setCustomerId] = useState(null);

    const [profileLoading, setProfileLoading] =
        useState(true);

    const [saving, setSaving] = useState(false);

    const [uploadingAvatar, setUploadingAvatar] =
        useState(false);

    const [uploadingCover, setUploadingCover] =
        useState(false);

    const [editing, setEditing] = useState(false);
    const [showPhone, setShowPhone] = useState(false);
    const validSections = [
        "home",
        "refund",
        "complaint",
        "support",
        "settings",
        "reputation",
    ];

    const sectionFromUrl = new URLSearchParams(
        location.search
    ).get("section");

    const activeSection = validSections.includes(sectionFromUrl)
        ? sectionFromUrl
        : "home";

    const [subsection, setSubsection] =
        useState(null);

    // Lưu lựa chọn hiển thị; chưa kích hoạt dark mode toàn website.
    const [displayMode, setDisplayMode] = useState(() => {
        try {
            return localStorage.getItem("ocean-display-mode") === "dark"
                ? "dark"
                : "light";
        } catch {
            return "light";
        }
    });
    const [displayPickerOpen, setDisplayPickerOpen] = useState(false);
    const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
    const selectDisplayMode = (value) => {
        setDisplayMode(value);
        setDisplayPickerOpen(false);
        try {
            localStorage.setItem("ocean-display-mode", value);
        } catch {
            // Tiếp tục dùng state nếu trình duyệt chặn localStorage.
        }
    };

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [stats, setStats] =
        useState(initialStats);

    // Tái sử dụng danh sách booking đã tải cho ComplaintSection.
    // undefined: đang tải; null: lỗi; array: thành công.
    const [complaintBookings, setComplaintBookings] = useState(undefined);

    const [statsLoading, setStatsLoading] =
        useState(false);

    const [statsError, setStatsError] =
        useState("");

    const [coverFailed, setCoverFailed] =
        useState(false);

    const [avatarFailed, setAvatarFailed] =
        useState(false);

    // Khi mở mục chi tiết, thu gọn cột hồ sơ.
    const compact = activeSection !== "home";

    // ===================================================
    // AUTH ERROR
    // ===================================================

    const handleAuthError = useCallback(
        (err) => {
            if (err?.response?.status === 401) {
                navigate("/login");
                return true;
            }

            return false;
        },
        [navigate]
    );

    // ===================================================
    // LOAD ACTIVITY STATISTICS
    // ===================================================

    const loadActivityStats = useCallback(
        async (customerId) => {
            const token = getToken();

            if (!token || customerId == null || customerId === "") {
                setStats(initialStats);
                setStatsError(
                    "Không thể xác định thông tin tài khoản."
                );
                setStatsLoading(false);
                return;
            }

            // Chặn tải thống kê đồng thời trong cùng phiên hồ sơ.
            if (
                statsRequestRef.current?.pending &&
                statsRequestRef.current.token === token &&
                statsRequestRef.current?.customerId === customerId
            ) {
                return;
            }

            const request = { token, customerId, pending: true };
            statsRequestRef.current = request;

            const isCurrent = () =>
                statsRequestRef.current === request && getToken() === token;

            setStatsLoading(true);
            setStatsError("");

            try {
                // ===============================================
                // 2. TẢI BOOKING CHO COMPLAINT SECTION
                // ===============================================
                //
                // Giữ nguyên prefetch và cache hiện tại.
                // Không dùng danh sách này để tính tổng chi tiêu.
                // Không để lỗi khiếu nại ảnh hưởng thống kê.
                // ===============================================

                void prefetchCustomerBookings(token, customerId)
                    .then((items) => {
                        if (isCurrent()) {
                            setComplaintBookings(items);
                        }
                    })
                    .catch((err) => {
                        if (isCurrent()) {
                            console.error("LOAD CUSTOMER BOOKINGS ERROR", err);
                            setComplaintBookings(null);
                        }
                    });

                // ===============================================
                // 3. TẢI THỐNG KÊ SONG SONG
                // ===============================================

                const [
                    favoritesResult,
                    bookingStatsResult,
                    reviewCountResult,
                ] = await Promise.allSettled([
                    getFavoriteServices(),

                    getCustomerActivityStatistics(token),

                    getMyReviewCount(token),
                ]);

                // Không cập nhật dữ liệu nếu đã đổi tài khoản.

                if (!isCurrent()) {
                    return;
                }

                // ===============================================
                // 4. FAVORITES
                // ===============================================

                const favorites =
                    favoritesResult.status === "fulfilled"
                        ? extractList(favoritesResult.value)
                        : null;

                // ===============================================
                // 5. BOOKING STATISTICS
                // ===============================================

                const bookingStats =
                    bookingStatsResult.status === "fulfilled"
                        ? bookingStatsResult.value
                        : null;

                const completedBookings = normalizeStatNumber(
                    bookingStats?.completedBookings
                );

                const totalSpending = normalizeStatNumber(
                    bookingStats?.totalSpending
                );

                // ===============================================
                // 6. REVIEW STATISTICS
                // ===============================================

                const reviewStats =
                    reviewCountResult.status === "fulfilled"
                        ? reviewCountResult.value
                        : null;

                const totalReviews = normalizeStatNumber(
                    reviewStats?.totalReviews
                );

                // ===============================================
                // 7. UPDATE ACTIVITY STATISTICS
                // ===============================================

                setStats({
                    completedBookings,

                    totalSpending,

                    totalReviews,

                    totalFavorites: favorites
                        ? favorites.length
                        : null,
                });

                // ===============================================
                // 8. HANDLE PARTIAL ERROR
                // ===============================================

                const hasError =
                    favorites === null ||
                    completedBookings === null ||
                    totalSpending === null ||
                    totalReviews === null;

                if (hasError) {
                    setStatsError(
                        "Một số thống kê chưa tải được. Vui lòng thử lại."
                    );
                }

                if (favoritesResult.status === "rejected") {
                    console.error(
                        "LOAD FAVORITES ERROR",
                        favoritesResult.reason
                    );
                }

                if (bookingStatsResult.status === "rejected") {
                    console.error(
                        "LOAD BOOKING STATISTICS ERROR",
                        bookingStatsResult.reason
                    );
                }

                if (reviewCountResult.status === "rejected") {
                    console.error(
                        "LOAD REVIEW STATISTICS ERROR",
                        reviewCountResult.reason
                    );
                }
            } catch (err) {
                console.error("LOAD ACTIVITY STATISTICS ERROR", err);

                if (isCurrent()) {
                    setStatsError(
                        "Không thể tải thống kê hoạt động. Vui lòng thử lại."
                    );
                }
            } finally {
                request.pending = false;
                if (isCurrent()) {
                    setStatsLoading(false);
                }
            }
        },
        []
    );

    // ===================================================
    // LOAD PROFILE
    // ===================================================

    useEffect(() => {
        const token = getToken();
        let active = true;

        const isCurrent = () => active && getToken() === token;

        if (!token) {
            navigate("/login");
            return;
        }

        // profileLoading đã được khởi tạo true khi mount.
        const loadProfile = async () => {
            try {
                const data = await getProfile(token);
                if (!isCurrent()) return;

                const normalized = normalizeProfile(data);
                setProfile(normalized);
                setForm(normalized);

                const currentCustomerId =
                    data?.authId ?? data?.userId ?? null;

                setCustomerId(currentCustomerId);
                void loadActivityStats(currentCustomerId);
            } catch (err) {
                if (!isCurrent()) return;

                if (!handleAuthError(err)) {
                    console.error("LOAD PROFILE ERROR", err);
                    setError("Không thể tải thông tin tài khoản.");
                }
            } finally {
                if (isCurrent()) {
                    setProfileLoading(false);
                }
            }
        };

        void loadProfile();

        return () => {
            active = false;
            statsRequestRef.current = null;
        };
    }, [navigate, handleAuthError, loadActivityStats]);

    // Khởi động Booking API ngay khi AuthContext có authId, KHÔNG đợi getProfile.
    // Song song tải khiếu nại; request trùng được gộp trong cache của ComplaintSection.
    // Có cleanup để không cập nhật state sau khi đổi tài khoản / rời Trang Tôi.
    useEffect(() => {
        const authId = authUser?.authId;
        const token = getToken();
        if (authId == null || authId === "" || !token) return undefined;

        let active = true;
        void prefetchCustomerBookings(token, authId)
            .then((items) => {
                if (active && getToken() === token) setComplaintBookings(items);
            })
            .catch(() => {
                if (active && getToken() === token) setComplaintBookings(null);
            });
        void prefetchCustomerComplaints(token, authId).catch(() => {
            // Vẫn render Trang Tôi bình thường nếu khiếu nại lỗi.
        });

        return () => { active = false; };
    }, [authUser?.authId]);

    // Tải trước khiếu nại khi người dùng đang xem Trang Tôi.
    // Ưu tiên render giao diện trước; khi nhấn vào Khiếu nại dùng cache/request đang chạy.
    useEffect(() => {
        if (customerId == null || customerId === "") return undefined;
        const token = getToken();
        if (!token) return undefined;

        const start = () => {
            void prefetchCustomerComplaints(token, customerId).catch(() => {
                // Không ảnh hưởng phần còn lại của Trang Tôi nếu request nền thất bại.
            });
        };

        if (typeof window.requestIdleCallback === "function") {
            const id = window.requestIdleCallback(start, { timeout: 1000 });
            return () => window.cancelIdleCallback?.(id);
        }

        const id = window.setTimeout(start, 150);
        return () => window.clearTimeout(id);
    }, [customerId]);

    // ===================================================
    // UPDATE LOCAL PROFILE CACHE
    // ===================================================

    const updateLocalProfileCache = (data) => {
        if (data.fullName != null) {
            localStorage.setItem(
                "userName",
                data.fullName
            );

            localStorage.setItem(
                "fullName",
                data.fullName
            );
        }

        if (data.email != null) {
            localStorage.setItem(
                "userEmail",
                data.email
            );
        }

        if (data.avatarUrl) {
            localStorage.setItem(
                "userAvatar",
                data.avatarUrl
            );
        } else {
            localStorage.removeItem("userAvatar");
        }

        window.dispatchEvent(
            new CustomEvent("ocean-profile-updated")
        );
    };

    // ===================================================
    // UPLOAD AVATAR / COVER
    // ===================================================

    const handleUpload = async (event, type) => {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError(
                "Vui lòng chọn tệp hình ảnh hợp lệ."
            );

            event.target.value = "";
            return;
        }

        const token = getToken();

        if (!token) {
            navigate("/login");
            return;
        }

        const isAvatar = type === "avatar";

        const setUploading = isAvatar
            ? setUploadingAvatar
            : setUploadingCover;

        try {
            setUploading(true);
            setError("");
            setMessage("");

            const response = isAvatar
                ? await uploadAvatar(token, file)
                : await uploadCover(token, file);

            const returnedUrl = isAvatar
                ? response?.avatarUrl
                : response?.coverUrl;

            let freshData = null;

            try {
                freshData = await getProfile(token);
            } catch (err) {
                console.warn(
                    "Ảnh đã tải lên nhưng chưa làm mới được hồ sơ:",
                    err
                );
            }

            const updated = {
                ...profile,

                ...(freshData
                    ? normalizeProfile(freshData)
                    : {}),

                ...(isAvatar && returnedUrl
                    ? { avatarUrl: returnedUrl }
                    : {}),

                ...(!isAvatar && returnedUrl
                    ? { coverUrl: returnedUrl }
                    : {}),
            };

            setProfile(updated);
            setForm(updated);

            if (isAvatar) {
                setAvatarFailed(false);
            } else {
                setCoverFailed(false);
            }

            updateLocalProfileCache(updated);

            setMessage(
                isAvatar
                    ? "Đã cập nhật ảnh đại diện."
                    : "Đã cập nhật ảnh bìa."
            );
        } catch (err) {
            if (!handleAuthError(err)) {
                console.error("UPLOAD ERROR", err);

                setError(
                    "Không thể cập nhật hình ảnh. Vui lòng thử lại."
                );
            }
        } finally {
            setUploading(false);
            event.target.value = "";
        }
    };

    // ===================================================
    // SAVE PROFILE
    // ===================================================

    const handleSaveProfile = async (event) => {
        event.preventDefault();

        const token = getToken();

        if (!token) {
            navigate("/login");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setMessage("");

            const payload = {};

            if (
                form.fullName.trim() !== profile.fullName
            ) {
                payload.fullName =
                    form.fullName.trim();
            }

            if (
                form.phone.trim() !== profile.phone
            ) {
                payload.phone = form.phone.trim();
            }

            if (form.gender !== profile.gender) {
                payload.gender =
                    {
                        Nam: "MALE",
                        "Nữ": "FEMALE",
                        "Khác": "OTHER",
                    }[form.gender] || form.gender;
            }

            if (
                form.dateOfBirth !== profile.dateOfBirth
            ) {
                payload.dateOfBirth =
                    form.dateOfBirth;
            }

            if (Object.keys(payload).length) {
                await updateProfile(token, payload);
            }

            const normalized = normalizeProfile(
                await getProfile(token)
            );

            setProfile(normalized);
            setForm(normalized);

            updateLocalProfileCache(normalized);

            setEditing(false);

            setMessage(
                "Đã cập nhật hồ sơ thành công."
            );
        } catch (err) {
            if (!handleAuthError(err)) {
                console.error("SAVE PROFILE ERROR", err);

                setError(
                    err?.response?.data?.message ||
                    err?.response?.data?.error ||
                    "Cập nhật hồ sơ thất bại."
                );
            }
        } finally {
            setSaving(false);
        }
    };

    // ===================================================
    // NAVIGATION
    // ===================================================


    const openSection = (section) => {
        const params = new URLSearchParams(location.search);
        // Không giữ chủ đề cũ khi đổi giữa các mục trong trang Tôi.
        params.delete("topic");

        if (section === "home") {
            params.delete("section");
        } else {
            params.set("section", section);
        }

        const search = params.toString();

        navigate({
            pathname: "/user/profile",
            search: search ? `?${search}` : "",
        });

        setSubsection(null);
        setError("");
        setMessage("");
    };


    const avatarSrc =
        profile.avatarUrl && !avatarFailed
            ? resolveApiUrl(profile.avatarUrl)
            : null;

    const coverSrc =
        profile.coverUrl && !coverFailed
            ? resolveApiUrl(profile.coverUrl)
            : defaultCover;

    const sectionTitles = {
        refund: "Hoàn tiền",
        complaint: "Khiếu nại",
        support: "Trung tâm hỗ trợ",
        settings: "Cài đặt tài khoản",
        reputation: "Điểm uy tín",
    };

    // ===================================================
    // RENDER
    // ===================================================

    return (
        <div className="min-h-screen bg-[#F5EFEB] pb-12 text-[#2F416D]">
            <div className="mx-auto w-full max-w-[1300px] px-3 pt-3 sm:px-4">

                {/* COVER */}

                <div className="relative h-[180px] overflow-hidden rounded-[18px] bg-[#CBD9E6] sm:h-[210px]">
                    <img
                        src={coverSrc}
                        onError={() =>
                            setCoverFailed(true)
                        }
                        alt="Ảnh bìa tài khoản"
                        className="h-full w-full object-cover"
                    />

                    <button
                        type="button"
                        onClick={() =>
                            coverInputRef.current?.click()
                        }
                        disabled={uploadingCover}
                        className="
              absolute bottom-4 right-4
              flex items-center gap-2
              rounded-xl bg-white
              px-3.5 py-2
              text-[12px] font-semibold leading-5
              text-[#2F416D]
              shadow-md
              transition-all duration-200
              hover:bg-[#F5EFEB]
              hover:shadow-lg
              disabled:opacity-60
              sm:right-6
            "
                    >
                        {uploadingCover ? (
                            <LoaderCircle
                                size={15}
                                className="animate-spin"
                            />
                        ) : (
                            <Camera size={15} />
                        )}

                        {uploadingCover
                            ? "Đang tải..."
                            : "Đổi ảnh bìa"}
                    </button>

                    <input
                        ref={coverInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(event) =>
                            handleUpload(event, "cover")
                        }
                    />
                </div>

                {/* NOTIFICATIONS */}

                {error && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-[12px] leading-5 text-red-700">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                {message && (
                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-[12px] leading-5 text-emerald-700">
                        <Check size={16} />
                        {message}
                    </div>
                )}

                {/* PROFILE LAYOUT */}

                <div className="mt-1 flex flex-col items-stretch gap-1 lg:flex-row">
                    <aside
                        className={[
                            card,
                            motion,
                            "relative z-10 flex min-w-0 flex-col",
                            "lg:sticky lg:top-[100px]",
                            "overflow-visible",
                            "px-5 pb-4 pt-0 sm:px-6",
                            compact
                                ? "self-start lg:w-[280px] lg:shrink-0"
                                : "self-start lg:self-stretch lg:w-[33.333333%] lg:shrink-0",
                        ].join(" ")}
                    >


                        {/* AVATAR OVERLAPPING COVER */}

                        <div
                            className={[
                                "relative z-20 mx-auto shrink-0",
                                motion,
                                compact
                                    ? "-mt-[40px] h-[80px] w-[80px] sm:-mt-[44px] sm:h-[88px] sm:w-[88px]"
                                    : "-mt-[64px] h-[128px] w-[128px] sm:-mt-[68px] sm:h-[136px] sm:w-[136px]",
                            ].join(" ")}
                        >
                            <div className="h-full w-full overflow-hidden rounded-full border-[5px] border-white bg-[#CBD9E6] shadow-lg">
                                {avatarSrc ? (
                                    <img
                                        src={avatarSrc}
                                        onError={() =>
                                            setAvatarFailed(true)
                                        }
                                        alt="Ảnh đại diện"
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                        <UserRound
                                            size={compact ? 36 : 48}
                                            color={TEAL}
                                        />
                                    </div>
                                )}
                            </div>

                            <button
                                type="button"
                                title="Đổi ảnh đại diện"
                                onClick={() =>
                                    avatarInputRef.current?.click()
                                }
                                disabled={uploadingAvatar}
                                className={[
                                    "absolute bottom-0 right-0 flex items-center",
                                    "justify-center rounded-full border-[3px]",
                                    "border-white bg-white text-[#2F416D]",
                                    "shadow-md transition-all duration-200",
                                    "hover:bg-[#CBD9E6]",
                                    "disabled:opacity-60",
                                    compact
                                        ? "h-8 w-8"
                                        : "h-9 w-9",
                                ].join(" ")}
                            >
                                {uploadingAvatar ? (
                                    <LoaderCircle
                                        size={15}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Camera size={15} />
                                )}
                            </button>

                            <input
                                ref={avatarInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(event) =>
                                    handleUpload(event, "avatar")
                                }
                            />
                        </div>

                        {/* PROFILE LOADING */}

                        {profileLoading ? (
                            <div className="flex justify-center py-12">
                                <LoaderCircle
                                    size={25}
                                    className="animate-spin text-[#587C8D]"
                                />
                            </div>
                        ) : (
                            <>

                                {/* NAME AND MEMBER BADGE */}

                                <div
                                    className={`${compact ? "mt-1" : "mt-2"} text-center ${motion}`}
                                >
                                    <h2
                                        className={[
                                            "break-words font-semibold tracking-tight leading-6 text-[#2F416D]",
                                            motion,
                                            compact
                                                ? "text-[16px]"
                                                : "text-[18px]",
                                        ].join(" ")}
                                    >
                                        {profile.fullName ||
                                            "Người dùng Ocean"}
                                    </h2>

                                    <span
                                        className={`
                        inline-flex items-center gap-1.5 rounded-full
                        bg-[#CBD9E6]/50 px-2.5
                        text-[11px] font-medium text-[#2F416D]
                        ${compact ? "mt-1 py-0.5 leading-4" : "mt-1.5 py-1 leading-5"}
                    `}
                                    >
                                        <ShieldCheck
                                            size={13}
                                            color={TEAL}
                                        />

                                        Thành viên Ocean
                                    </span>
                                </div>

                                {/* EXPANDED PROFILE */}

                                {!compact && (
                                    <div className="animate-[profileEnter_300ms_ease-out]">

                                        {/* REPUTATION */}

                                        <button
                                            type="button"
                                            onClick={() =>
                                                openSection("reputation")
                                            }
                                            className="
                        mt-3 flex w-full items-center gap-2
                        rounded-xl bg-[#F5EFEB]
                        px-3 py-2 text-left
                        transition-colors duration-200
                        hover:bg-[#CBD9E6]/60
                      "
                                        >
                                            <ShieldCheck
                                                size={18}
                                                className="shrink-0 text-[#587C8D]"
                                            />

                                            <span className="flex-1 text-[12px] font-semibold leading-5 text-[#2F416D]">
                                                Điểm uy tín
                                            </span>

                                            <span className="text-[14px] font-bold leading-5 text-[#2F416D]">
                                                {profile.reputationScore ??
                                                    "—"}

                                                <span className="text-[11px] font-normal text-[#587C8D]">
                                                    /100
                                                </span>
                                            </span>

                                            <ChevronRight size={16} />
                                        </button>

                                        {/* PERSONAL INFORMATION */}

                                        <div className="mt-2.5 divide-y divide-[#CBD9E6]/50">
                                            <ProfileRow
                                                icon={Mail}
                                                label="Email"
                                                value={maskEmail(
                                                    profile.email
                                                )}
                                            />

                                            <ProfileRow
                                                icon={Phone}
                                                label="Số điện thoại"
                                                value={
                                                    showPhone
                                                        ? profile.phone ||
                                                        "Chưa cập nhật"
                                                        : maskPhone(
                                                            profile.phone
                                                        )
                                                }
                                                action={
                                                    profile.phone ? (
                                                        <button
                                                            type="button"
                                                            title={
                                                                showPhone
                                                                    ? "Ẩn số điện thoại"
                                                                    : "Hiện số điện thoại"
                                                            }
                                                            onClick={() =>
                                                                setShowPhone(
                                                                    !showPhone
                                                                )
                                                            }
                                                            className="ml-1 text-[#587C8D] transition-colors hover:text-[#2F416D]"
                                                        >
                                                            {showPhone ? (
                                                                <EyeOff size={14} />
                                                            ) : (
                                                                <Eye size={14} />
                                                            )}
                                                        </button>
                                                    ) : null
                                                }
                                            />

                                            <ProfileRow
                                                icon={CalendarDays}
                                                label="Ngày tham gia"
                                                value={formatDate(
                                                    profile.createdAt
                                                )}
                                            />
                                        </div>

                                        {/* EDIT BUTTON */}

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForm(profile);
                                                setEditing(true);
                                            }}
                                            className="
                        mt-3.5 flex w-full items-center
                        justify-center gap-2
                        rounded-xl bg-[#587C8D]
                        px-4 py-2.5
                        text-[12px] font-semibold leading-5
                        text-white
                        shadow-sm
                        transition-all duration-200
                        hover:bg-[#2F416D]
                        hover:shadow-[0_5px_14px_rgba(47,65,109,0.16)]
                        active:scale-[0.99]
                      "
                                        >
                                            <Pencil size={16} />
                                            Chỉnh sửa hồ sơ
                                        </button>
                                    </div>
                                )}

                                {/* COMPACT PROFILE + SIDEBAR */}

                                {compact && (
                                    <div className="animate-[profileEnter_300ms_ease-out]">

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setForm(profile);
                                                setEditing(true);
                                            }}
                                            className="
                            mt-1.5 flex w-full items-center justify-center gap-2
                            rounded-lg bg-transparent px-3 py-1
                            text-[12px] font-medium text-[#587C8D]
                            transition-colors duration-200
                            hover:bg-[#F5EFEB]
                        "
                                        >
                                            <Pencil size={14} strokeWidth={1.8} />
                                            Chỉnh sửa hồ sơ
                                        </button>

                                        {/* SIDEBAR */}

                                        <SidebarNavigation
                                            activeSection={activeSection}
                                            onNavigate={openSection}
                                        />
                                    </div>
                                )}

                            </>
                        )}

                        {/* LOGOUT */}

                        {!profileLoading && (
                            <div
                                className={`border-t border-[#CBD9E6]/60 pt-3 ${compact ? "mt-3" : "mt-auto"
                                    }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => {
                                        // TODO: Kết nối với hàm đăng xuất hiện có của Ocean.
                                    }}
                                    className="
                    flex w-full items-center justify-center gap-2
                    rounded-lg px-3 py-2.5
                    text-[12px] font-medium text-red-600
                    transition-colors duration-200
                    hover:bg-red-50
                "
                                >
                                    <LogOut size={17} strokeWidth={1.8} />
                                    <span>Đăng xuất</span>
                                </button>
                            </div>
                        )}


                    </aside>

                    {/* RIGHT CONTENT */}

                    <main
                        className={[
                            "flex min-w-0 flex-1 flex-col gap-1",
                            motion,
                        ].join(" ")}
                    >
                        {activeSection === "home" ? (
                            <>
                                {/* ACTIVITY SUMMARY */}
                                <ActivitySummary
                                    stats={stats}
                                    loading={statsLoading}
                                />

                                {statsError && (
                                    <div
                                        className="
                      flex items-center justify-between gap-2
                      rounded-lg border border-[#CBD9E6]/60
                      bg-white px-3 py-2
                    "
                                    >
                                        <div className="flex min-w-0 items-center gap-1.5">
                                            <AlertCircle
                                                size={14}
                                                className="shrink-0 text-[#587C8D]"
                                            />

                                            <p className="text-[11px] leading-5 text-[#587C8D]">
                                                {statsError}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={statsLoading}
                                            onClick={() => loadActivityStats(customerId)}
                                            className="
                        flex shrink-0 items-center gap-1
                        rounded-md px-2 py-1
                        text-[11px] font-semibold
                        text-[#587C8D]
                        transition-colors
                        hover:bg-[#F5EFEB]
                        disabled:opacity-50
                      "
                                        >
                                            <RefreshCw
                                                size={12}
                                                className={statsLoading ? "animate-spin" : ""}
                                            />

                                            Thử lại
                                        </button>
                                    </div>
                                )}

                                {/* MAIN MENU */}

                                <section className={`${card} flex flex-1 flex-col justify-center px-4 py-1.5 sm:px-5`}>
                                    <MenuItem
                                        icon={Wallet}
                                        title="Hoàn tiền"
                                        description="Theo dõi yêu cầu, trạng thái và lịch sử hoàn tiền"
                                        onClick={() => openSection("refund")}
                                    />

                                    <MenuItem
                                        icon={ClipboardList}
                                        title="Khiếu nại"
                                        description="Theo dõi và xem chi tiết các khiếu nại đã gửi"
                                        onClick={() => openSection("complaint")}
                                    />

                                    <MenuItem
                                        icon={Headset}
                                        title="Trung tâm hỗ trợ"
                                        description="Câu hỏi thường gặp, hướng dẫn đặt dịch vụ và hỗ trợ khi có vấn đề"
                                        onClick={() => openSection("support")}
                                    />

                                    <MenuItem
                                        icon={Settings}
                                        title="Cài đặt tài khoản"
                                        description="Bảo mật, giao diện, ngôn ngữ và quyền riêng tư"
                                        onClick={() => openSection("settings")}
                                        last
                                    />
                                </section>

                            </>
                        ) : (

                            /* DETAIL CONTENT */

                            <section
                                className={`
                      ${card}
                      ${activeSection === "settings" && !subsection
                                        ? ""
                                        : "min-h-[400px]"
                                    }
                      p-3.5 sm:p-4
                  `}
                            >

                                {/* DETAIL HEADER */}

                                <div className="mb-2 flex items-center gap-2 border-b border-[#CBD9E6]/60 pb-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            subsection
                                                ? setSubsection(null)
                                                : openSection("home")
                                        }
                                        aria-label="Quay lại"
                                        className="
                      mt-0.5 flex h-8 w-8
                      shrink-0 items-center justify-center
                      rounded-lg text-[#587C8D]
                      transition-colors duration-200
                      hover:bg-[#CBD9E6]/50
                    "
                                    >
                                        <ArrowLeft size={18} />
                                    </button>

                                    <div className="min-w-0 flex-1">
                                        <h2 className="text-[16px] font-bold tracking-tight leading-6 text-[#2F416D]">
                                            {subsection?.title ||
                                                sectionTitles[
                                                activeSection
                                                ]}
                                        </h2>
                                    </div>
                                </div>

                                {/* REPUTATION */}

                                {activeSection === "reputation" && (
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between rounded-xl bg-[#F5EFEB] p-3.5">
                                            <div>
                                                <p className="text-[12px] leading-5 text-[#587C8D]">
                                                    Điểm uy tín hiện tại
                                                </p>

                                                <p className="mt-0.5 text-[22px] font-bold leading-7 text-[#2F416D]">
                                                    {profile.reputationScore ??
                                                        "—"}

                                                    <span className="text-[12px] font-normal text-[#587C8D]">
                                                        {" "}
                                                        /100
                                                    </span>
                                                </p>
                                            </div>

                                            <ShieldCheck
                                                size={24}
                                                className="text-[#587C8D]"
                                            />
                                        </div>

                                        <Notice
                                            icon={ClipboardList}
                                            title="Lịch sử điểm uy tín"
                                            description="Điểm hiện tại được lấy từ hồ sơ. Hệ thống chưa cung cấp API lịch sử thay đổi điểm cho trang này."
                                        />
                                    </div>
                                )}


                                {/* REFUND */}

                                {activeSection === "refund" && (
                                    <RefundSection customerId={customerId} />
                                )}

                                {/* COMPLAINT */}

                                {activeSection === "complaint" && (
                                    <ComplaintSection customerId={customerId} bookings={complaintBookings} />
                                )}

                                {/* SUPPORT CENTER - DANH MỤC TRONG TRANG TÔI */}

                                {activeSection === "support" && (
                                    subsection ? (
                                        // Nội dung của từng chủ đề sẽ được xây dựng ở bước sau.
                                        // Hiện tại dùng Notice giống các mục chưa triển khai
                                        // trong phần Cài đặt tài khoản.
                                        <Notice
                                            icon={subsection.icon}
                                            title={subsection.title}
                                            description="Nội dung chi tiết của mục này đang được xây dựng. Bạn có thể quay lại để chọn chủ đề hỗ trợ khác."
                                        />
                                    ) : (
                                        <div>
                                            {supportTopics.map((topic) => (
                                                <DetailRow
                                                    key={topic.key}
                                                    icon={topic.icon}
                                                    title={topic.title}
                                                    description={topic.description}
                                                    onClick={() => {
                                                        setSubsection({
                                                            key: topic.key,
                                                            title: topic.title,
                                                            icon: topic.icon,
                                                        });
                                                    }}
                                                />
                                            ))}
                                        </div>
                                    )
                                )}

                                {/* SETTINGS */}

                                {activeSection === "settings" &&
                                    (subsection ? (
                                        subsection.key === "password" ? (
                                            <ChangePasswordSection />
                                        ) : (
                                            <Notice
                                                icon={subsection.icon}
                                                title={subsection.title}
                                                description={subsection.description}
                                            />
                                        )
                                    ) : (

                                        <div>
                                            <DetailRow
                                                icon={LockKeyhole}
                                                title="Đổi mật khẩu"
                                                description="Thay đổi mật khẩu đăng nhập"
                                                onClick={() => {
                                                    setSubsection({
                                                        key: "password",
                                                        icon: LockKeyhole,
                                                        title: "Đổi mật khẩu",
                                                    });
                                                }}
                                            />

                                            {/* GIAO DIỆN - HÀNG CÀI ĐẶT + BẢNG CHỌN NHỎ */}
                                            <div className="border-b border-[#CBD9E6]/50">
                                                <button
                                                    type="button"
                                                    onClick={() => setDisplayPickerOpen((open) => !open)}
                                                    aria-expanded={displayPickerOpen}
                                                    aria-controls="profile-display-options"
                                                    className="group flex w-full items-center gap-3 px-1 py-2.5 text-left transition-colors duration-200 hover:bg-[#F5EFEB]/60"
                                                >
                                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50">
                                                        <SunMoon size={16} color={TEAL} />
                                                    </span>

                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-[13px] font-semibold leading-5 text-[#2F416D]">
                                                            Giao diện
                                                        </span>
                                                        <span className="mt-0.5 block text-[12px] leading-5 text-[#587C8D]">
                                                            {displayMode === "dark" ? "Tối" : "Sáng"}
                                                        </span>
                                                    </span>

                                                    <ChevronRight
                                                        size={16}
                                                        className={`shrink-0 text-[#587C8D] transition-transform duration-200 ${displayPickerOpen ? "rotate-90" : ""
                                                            }`}
                                                    />
                                                </button>

                                                {displayPickerOpen && (
                                                    <div id="profile-display-options" className="mb-3 ml-12 mr-1">
                                                        <div
                                                            role="group"
                                                            aria-label="Chọn chế độ hiển thị"
                                                            className="grid w-full max-w-[480px] grid-cols-2 gap-2 rounded-xl border border-[#CBD9E6]/60 bg-[#F5EFEB]/70 p-1.5"
                                                        >
                                                            {[
                                                                { value: "light", label: "Sáng" },
                                                                { value: "dark", label: "Tối" },
                                                            ].map((option) => (
                                                                <button
                                                                    key={option.value}
                                                                    type="button"
                                                                    onClick={() => selectDisplayMode(option.value)}
                                                                    aria-pressed={displayMode === option.value}
                                                                    className={[
                                                                        "flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-4 py-2",
                                                                        "text-[12px] font-semibold transition-colors duration-200",
                                                                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#587C8D]/40",
                                                                        displayMode === option.value
                                                                            ? "bg-white text-[#2F416D] shadow-sm"
                                                                            : "text-[#587C8D] hover:bg-white/60",
                                                                    ].join(" ")}
                                                                >
                                                                    {displayMode === option.value && <Check size={13} />}
                                                                    {option.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>

                                            <DetailRow
                                                icon={Languages}
                                                title="Ngôn ngữ"
                                                description="Tiếng Việt / English"
                                                onClick={() =>
                                                    setSubsection({
                                                        icon: Languages,
                                                        title: "Ngôn ngữ",
                                                        description:
                                                            "Cần tích hợp hệ thống đa ngôn ngữ dùng chung toàn website.",
                                                    })
                                                }
                                            />
                                            {/* YÊU CẦU XÓA TÀI KHOẢN - XỔ XUỐNG */}

                                            <div className="border-b border-[#CBD9E6]/50 last:border-b-0">
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteAccountOpen((prev) => !prev)}
                                                    aria-expanded={deleteAccountOpen}
                                                    aria-controls="delete-account-dropdown"
                                                    className="
                                group flex w-full items-center gap-3
                                px-1 py-2.5 text-left
                                transition-colors duration-200
                                hover:bg-[#F5EFEB]/60
                            "
                                                >
                                                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#CBD9E6]/50">
                                                        <UserRoundX size={16} color={TEAL} />
                                                    </span>

                                                    <span className="min-w-0 flex-1">
                                                        <span className="block text-[13px] font-semibold leading-5 text-[#2F416D]">
                                                            Yêu cầu xóa tài khoản
                                                        </span>

                                                        <span className="mt-0.5 block text-[12px] leading-5 text-[#587C8D]">
                                                            Kiểm tra điều kiện và xác nhận xóa tài khoản
                                                        </span>
                                                    </span>

                                                    <ChevronRight
                                                        size={16}
                                                        className={`shrink-0 text-[#587C8D] transition-transform duration-200 ${deleteAccountOpen ? "rotate-90" : ""
                                                            }`}
                                                    />
                                                </button>

                                                {deleteAccountOpen && (
                                                    <div
                                                        id="delete-account-dropdown"
                                                        className="
                                    mb-3 rounded-xl
                                    border border-[#CBD9E6]/60
                                    bg-[#F5EFEB]/30 p-3
                                    animate-[profileEnter_250ms_ease-out]
                                    sm:ml-12 sm:mr-1
                                "
                                                    >
                                                        <DeleteAccountSection
                                                            onDeleted={() => {
                                                                localStorage.removeItem("token");
                                                                localStorage.removeItem("userName");
                                                                localStorage.removeItem("fullName");
                                                                localStorage.removeItem("userEmail");
                                                                localStorage.removeItem("userAvatar");

                                                                window.location.replace("/login");
                                                            }}
                                                        />
                                                    </div>
                                                )}
                                            </div>


                                        </div>
                                    ))}
                            </section>
                        )}
                    </main>
                </div>
            </div>

            {/* EDIT PROFILE MODAL */}

            {editing && (
                <div
                    className="
            fixed inset-0 z-[100]
            flex items-center justify-center
            bg-[#2F416D]/55 p-3
            backdrop-blur-[2px]
          "
                    onMouseDown={(event) => {
                        if (
                            event.target ===
                            event.currentTarget &&
                            !saving
                        ) {
                            setEditing(false);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-profile-title"
                        className="
              max-h-[92vh] w-full max-w-[460px]
              overflow-y-auto
              rounded-[16px]
              border border-[#CBD9E6]/60
              bg-white
              p-4 shadow-2xl sm:p-5
            "
                    >
                        {/* MODAL HEADER */}

                        <div className="mb-3.5 flex items-center justify-between border-b border-[#CBD9E6]/60 pb-3">
                            <h2
                                id="edit-profile-title"
                                className="text-[15px] font-semibold tracking-tight leading-6 text-[#2F416D]"
                            >
                                Chỉnh sửa hồ sơ
                            </h2>

                            <button
                                type="button"
                                onClick={() =>
                                    setEditing(false)
                                }
                                disabled={saving}
                                className="
                  rounded-lg p-1.5
                  text-[#587C8D]
                  transition-colors duration-200
                  hover:bg-[#CBD9E6]/50
                "
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* MODAL FORM */}

                        <form
                            onSubmit={handleSaveProfile}
                            className="space-y-3"
                        >
                            {/* FULL NAME */}

                            <div>
                                <label className="mb-1 block text-[12px] font-medium leading-5 text-[#2F416D]">
                                    Họ và tên
                                </label>

                                <input
                                    className={inputClass}
                                    value={form.fullName}
                                    onChange={(event) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            fullName:
                                                event.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            {/* EMAIL */}

                            <div>
                                <label className="mb-1 block text-[12px] font-medium leading-5 text-[#2F416D]">
                                    Email
                                </label>

                                <input
                                    type="email"
                                    className={`${inputClass} cursor-not-allowed opacity-70`}
                                    value={form.email}
                                    disabled
                                />

                                <p className="mt-1 text-[11px] leading-5 text-[#587C8D]">
                                    Thay đổi email đăng nhập cần
                                    quy trình xác minh riêng.
                                </p>
                            </div>

                            {/* PHONE */}

                            <div>
                                <label className="mb-1 block text-[12px] font-medium leading-5 text-[#2F416D]">
                                    Số điện thoại
                                </label>

                                <input
                                    type="tel"
                                    className={inputClass}
                                    value={form.phone}
                                    onChange={(event) =>
                                        setForm((prev) => ({
                                            ...prev,
                                            phone:
                                                event.target.value,
                                        }))
                                    }
                                />
                            </div>

                            {/* GENDER + DATE OF BIRTH */}

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-[12px] font-medium leading-5 text-[#2F416D]">
                                        Giới tính
                                    </label>

                                    <select
                                        className={inputClass}
                                        value={form.gender}
                                        onChange={(event) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                gender:
                                                    event.target.value,
                                            }))
                                        }
                                    >
                                        <option value="">
                                            Chưa cập nhật
                                        </option>

                                        <option value="Nam">
                                            Nam
                                        </option>

                                        <option value="Nữ">
                                            Nữ
                                        </option>

                                        <option value="Khác">
                                            Khác
                                        </option>
                                    </select>
                                </div>

                                <div>
                                    <label className="mb-1 block text-[12px] font-medium leading-5 text-[#2F416D]">
                                        Ngày sinh
                                    </label>

                                    <input
                                        type="date"
                                        className={inputClass}
                                        value={
                                            form.dateOfBirth || ""
                                        }
                                        onChange={(event) =>
                                            setForm((prev) => ({
                                                ...prev,
                                                dateOfBirth:
                                                    event.target.value,
                                            }))
                                        }
                                    />
                                </div>
                            </div>

                            {/* FORM ACTIONS */}

                            <div className="flex justify-end gap-2 border-t border-[#CBD9E6]/60 pt-3.5">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setEditing(false)
                                    }
                                    disabled={saving}
                                    className="
                    rounded-lg
                    border border-[#CBD9E6]
                    bg-white
                    px-4 py-2
                    text-[12px] font-semibold leading-5
                    text-[#587C8D]
                    transition-colors duration-200
                    hover:bg-[#F5EFEB]
                  "
                                >
                                    Hủy
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="
                    flex items-center gap-2
                    rounded-lg bg-[#587C8D]
                    px-4 py-2
                    text-[12px] font-semibold leading-5
                    text-white
                    transition-all duration-200
                    hover:bg-[#2F416D]
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                                >
                                    {saving ? (
                                        <LoaderCircle
                                            size={15}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <Check size={15} />
                                    )}

                                    {saving
                                        ? "Đang lưu..."
                                        : "Lưu thay đổi"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ANIMATIONS */}

            <style>{`
        @keyframes profileEnter {
          from {
            opacity: 0;
            transform: translateY(7px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            animation-duration: 0.01ms !important;
          }
        }
      `}</style>
        </div>
    );
}
