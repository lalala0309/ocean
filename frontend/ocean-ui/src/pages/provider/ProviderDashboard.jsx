import {
    CalendarCheck,
    CalendarClock,
    ChevronRight,
    Clock3,
    Layers3,
    Loader2,
    MapPinned,
    Package,
    Power,
    Star,
    Store,
    ShieldAlert,
    UserRound,
    UsersRound,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import {
    Link,
} from "react-router-dom";

import ProviderLocationCard from "../../components/provider/ProviderLocationCard";

import {
    getProviderProfile,
    updateProviderAvailability,
} from "../../api/ProviderApi";

import {
    getProviderBookings,
} from "../../api/BookingApi";

import {
    getCategoriesByProvider,
    getPackagesByService,
    getServicesByCategoryIds,
} from "../../api/ServiceApi";

import {
    getProviderPenaltyCount,
} from "../../api/ComplaintApi";

export default function ProviderDashboard() {

    const providerUserId = Number(
        localStorage.getItem("authId")
    );


    // =====================================================
    // STATE
    // =====================================================

    const [
        providerProfile,
        setProviderProfile,
    ] = useState(null);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        availabilityUpdating,
        setAvailabilityUpdating,
    ] = useState(false);

    const [
        summaryLoading,
        setSummaryLoading,
    ] = useState(true);

    const [
        dashboardSummary,
        setDashboardSummary,
    ] = useState({
        pendingOrders: 0,
        todayOrders: 0,
        averageRating: 0,
        ratingCount: 0,
        serviceCount: 0,
        packageCount: 0,
    });

    const [
        penaltyCount,
        setPenaltyCount,
    ] = useState(null);

    useEffect(() => {

        const loadPenaltyCount = async () => {

            try {

                const token =
                    localStorage.getItem("token");

                const response =
                    await getProviderPenaltyCount(token);

                setPenaltyCount(
                    Number(
                        response?.data?.penaltyCount ?? 0
                    )
                );

            } catch (error) {

                console.error(
                    "LOAD PENALTY COUNT ERROR:",
                    error
                );

            }

        };

        loadPenaltyCount();

    }, []);

    // =====================================================
    // LOAD PROVIDER PROFILE
    // =====================================================

    useEffect(() => {

        if (!providerUserId) {
            setLoading(false);
            return;
        }

        const loadProviderProfile = async () => {

            try {

                setLoading(true);

                const data =
                    await getProviderProfile(
                        providerUserId
                    );

                setProviderProfile(data);

            } catch (error) {

                console.error(
                    "LOAD PROVIDER PROFILE ERROR:",
                    error
                );

            } finally {

                setLoading(false);

            }

        };

        loadProviderProfile();

    }, [providerUserId]);


    // =====================================================
    // LOAD DASHBOARD SUMMARY
    // =====================================================

    useEffect(() => {

        if (!providerProfile?.profileId) {
            return;
        }

        const loadDashboardSummary = async () => {

            try {

                setSummaryLoading(true);

                const providerId =
                    providerProfile.profileId;


                // =================================================
                // BOOKINGS
                // =================================================

                const bookingsResponse =
                    await getProviderBookings(
                        providerId
                    );

                const bookings =
                    Array.isArray(
                        bookingsResponse
                    )
                        ? bookingsResponse
                        : bookingsResponse?.content ??
                          bookingsResponse?.data ??
                          [];


                const pendingOrders =
                    bookings.filter(
                        (booking) =>
                            booking.status ===
                            "PENDING"
                    ).length;


                const now =
                    new Date();


                const todayOrders =
                    bookings.filter(
                        (booking) => {

                            if (
                                !booking.scheduledTime
                            ) {
                                return false;
                            }

                            const scheduledDate =
                                new Date(
                                    booking.scheduledTime
                                );

                            if (
                                Number.isNaN(
                                    scheduledDate.getTime()
                                )
                            ) {
                                return false;
                            }

                            return (
                                scheduledDate.getFullYear() ===
                                    now.getFullYear() &&
                                scheduledDate.getMonth() ===
                                    now.getMonth() &&
                                scheduledDate.getDate() ===
                                    now.getDate()
                            );

                        }
                    ).length;


                // =================================================
                // PROVIDER CATEGORIES
                // =================================================

                const categoriesResponse =
                    await getCategoriesByProvider(
                        providerId
                    );

                const categories =
                    Array.isArray(
                        categoriesResponse
                    )
                        ? categoriesResponse
                        : categoriesResponse?.content ??
                          categoriesResponse?.data ??
                          [];


                const categoryIds =
                    categories
                        .map(
                            (category) =>
                                category.id ??
                                category.categoryId ??
                                category.serviceCategoryId
                        )
                        .filter(
                            (id) =>
                                id !== undefined &&
                                id !== null
                        );


                // =================================================
                // SERVICES
                // =================================================

                const servicesResponse =
                    categoryIds.length > 0
                        ? await getServicesByCategoryIds(
                            categoryIds
                        )
                        : [];


                const services =
                    Array.isArray(
                        servicesResponse
                    )
                        ? servicesResponse
                        : servicesResponse?.content ??
                          servicesResponse?.data ??
                          [];


                const serviceCount =
                    services.length;


                // =================================================
                // SERVICE PACKAGES
                // =================================================

                const packageResults =
                    await Promise.allSettled(
                        services.map(
                            (service) => {

                                const serviceId =
                                    service.id ??
                                    service.serviceId;

                                if (!serviceId) {
                                    return Promise.resolve(
                                        []
                                    );
                                }

                                return getPackagesByService(
                                    serviceId
                                );

                            }
                        )
                    );


                const packageCount =
                    packageResults.reduce(
                        (
                            total,
                            result
                        ) => {

                            if (
                                result.status !==
                                "fulfilled"
                            ) {
                                return total;
                            }

                            const value =
                                result.value;

                            const packages =
                                Array.isArray(
                                    value
                                )
                                    ? value
                                    : value?.content ??
                                      value?.data ??
                                      [];

                            return (
                                total +
                                packages.length
                            );

                        },
                        0
                    );


                // =================================================
                // RATING
                // =================================================

                const averageRating =
                    Number(
                        providerProfile.ratingAvg ??
                        0
                    );

                const ratingCount =
                    Number(
                        providerProfile.ratingCount ??
                        0
                    );


                setDashboardSummary({
                    pendingOrders,
                    todayOrders,
                    averageRating,
                    ratingCount,
                    serviceCount,
                    packageCount,
                });

            } catch (error) {

                console.error(
                    "LOAD DASHBOARD SUMMARY ERROR:",
                    error
                );

            } finally {

                setSummaryLoading(false);

            }

        };


        loadDashboardSummary();

    }, [providerProfile]);


    // =====================================================
    // UPDATE PROVIDER AVAILABILITY
    // =====================================================

    const handleToggleAvailability = async () => {

        if (
            !providerProfile ||
            availabilityUpdating
        ) {
            return;
        }

        const nextValue =
            !Boolean(
                providerProfile.isOpen
            );

        try {

            setAvailabilityUpdating(true);

            const updatedProfile =
                await updateProviderAvailability(
                    providerUserId,
                    nextValue
                );

            setProviderProfile(
                updatedProfile
            );

        } catch (error) {

            console.error(
                "UPDATE PROVIDER AVAILABILITY ERROR:",
                error
            );

            alert(
                error?.response?.data?.message ||
                error?.response?.data ||
                "Không thể cập nhật trạng thái hoạt động."
            );

        } finally {

            setAvailabilityUpdating(false);

        }

    };


    const isIndividual =
        providerProfile?.providerType ===
        "INDIVIDUAL";

    const isOrganization =
        providerProfile?.providerType ===
        "ORGANIZATION";


    return (

        <div
            className="
                mx-auto
                w-full
                max-w-[1440px]
                px-4
                pb-5
                pt-3
                xl:px-5
            "
        >

            <div className="space-y-3.5">

                {/* =====================================================
                    OVERVIEW
                ===================================================== */}

                <ProviderOverviewCard
                    profile={
                        providerProfile
                    }
                    loading={
                        loading
                    }
                    summaryLoading={
                        summaryLoading
                    }
                    summary={
                        dashboardSummary
                    }
                    penaltyCount={
                        penaltyCount
                    }
                    isIndividual={
                        isIndividual
                    }
                    isOrganization={
                        isOrganization
                    }
                />


                {/* =====================================================
                    MAIN CONTENT
                ===================================================== */}

                <div
                    className="
                        grid
                        grid-cols-1
                        gap-3.5
                        xl:grid-cols-12
                    "
                >

                    {/* =================================================
                        LOCATION
                    ================================================= */}

                    <section
                        className="
                            min-w-0
                            overflow-hidden
                            rounded-[14px]
                            border
                            border-[#D9E6F2]
                            bg-white
                            shadow-[0_1px_3px_rgba(47,65,109,0.04)]

                            xl:col-span-8
                        "
                    >

                        <div
                            className="
                                flex
                                items-center
                                gap-2.5
                                border-b
                                border-[#E5EDF3]
                                bg-[#FAFCFD]
                                px-4
                                py-3
                            "
                        >

                            <div
                                className="
                                    flex
                                    h-8
                                    w-8
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-lg
                                    bg-blue-50
                                    text-blue-600
                                "
                            >

                                <MapPinned
                                    size={15}
                                />

                            </div>


                            <div className="min-w-0">

                                <h2
                                    className="
                                        text-[13px]
                                        font-bold
                                        text-[#2F416D]
                                    "
                                >
                                    Vị trí nhà cung cấp
                                </h2>

                                <p
                                    className="
                                        mt-0.5
                                        truncate
                                        text-[10px]
                                        text-[#6A8492]
                                    "
                                >
                                    Vị trí được sử dụng để hỗ trợ khách hàng tìm kiếm dịch vụ gần nhất.
                                </p>

                            </div>

                        </div>


                        <div
                            className="
                                bg-[#F7F9FA]
                                p-2.5
                            "
                        >

                            <ProviderLocationCard
                                userId={
                                    providerUserId
                                }
                            />

                        </div>

                    </section>


                    {/* =================================================
                        RIGHT COLUMN
                    ================================================= */}

                    <aside
                        className="
                            space-y-3.5
                            xl:col-span-4
                        "
                    >

                        {/* =============================================
                            QUICK ACCESS
                        ============================================= */}

                        <section
                            className="
                                rounded-[14px]
                                border
                                border-[#D9E6F2]
                                bg-white
                                p-4
                                shadow-[0_1px_3px_rgba(47,65,109,0.04)]
                            "
                        >

                            <div
                                className="
                                    mb-3
                                    flex
                                    items-center
                                    gap-2.5
                                "
                            >

                                <div
                                    className="
                                        flex
                                        h-8
                                        w-8
                                        shrink-0
                                        items-center
                                        justify-center
                                        rounded-lg
                                        bg-[#EEF2F8]
                                        text-[#2F416D]
                                    "
                                >

                                    <Power
                                        size={14}
                                    />

                                </div>


                                <div>

                                    <h2
                                        className="
                                            text-[13px]
                                            font-bold
                                            text-[#2F416D]
                                        "
                                    >
                                        Truy cập nhanh
                                    </h2>

                                    <p
                                        className="
                                            mt-0.5
                                            text-[10px]
                                            text-[#6A8492]
                                        "
                                    >
                                        Đi nhanh đến các chức năng thường sử dụng.
                                    </p>

                                </div>

                            </div>


                            <div
                                className="
                                    overflow-hidden
                                    rounded-xl
                                    border
                                    border-[#E3EBF1]
                                "
                            >

                                <QuickAction
                                    icon={Package}
                                    title="Quản lý dịch vụ"
                                    description="Quản lý dịch vụ và các gói dịch vụ."
                                    to="/provider/service-packages"
                                    tone="blue"
                                />


                                <QuickAction
                                    icon={CalendarClock}
                                    title="Quản lý đơn hàng"
                                    description="Theo dõi và xử lý các đơn dịch vụ."
                                    to={
                                        isOrganization
                                            ? "/provider/order-organization"
                                            : "/provider/order-individual"
                                    }
                                    tone="amber"
                                />


                                {isOrganization && (

                                    <QuickAction
                                        icon={UsersRound}
                                        title="Danh sách nhân viên"
                                        description="Xem và quản lý đội ngũ nhân viên."
                                        to="/provider/staffs"
                                        tone="teal"
                                    />

                                )}


                                {isOrganization && (

                                    <QuickAction
                                        icon={Clock3}
                                        title="Yêu cầu nghỉ"
                                        description="Xem và xử lý đơn nghỉ của nhân viên."
                                        to="/provider/leave-requests"
                                        tone="violet"
                                        last
                                    />

                                )}


                                {isIndividual && (

                                    <QuickAction
                                        icon={UserRound}
                                        title="Hồ sơ nhà cung cấp"
                                        description="Xem thông tin hồ sơ nhà cung cấp."
                                        to="/provider/profile"
                                        tone="violet"
                                        last
                                    />

                                )}

                            </div>

                        </section>


                        {/* =============================================
                            STORE STATUS
                        ============================================= */}

                        <ProviderStatusCard
                            profile={
                                providerProfile
                            }
                            loading={
                                loading
                            }
                            updating={
                                availabilityUpdating
                            }
                            onToggle={
                                handleToggleAvailability
                            }
                        />

                    </aside>

                </div>

            </div>

        </div>

    );

}


// =====================================================
// PROVIDER OVERVIEW CARD
// =====================================================

function ProviderOverviewCard({
    profile,
    loading,
    summaryLoading,
    summary,
    penaltyCount,
    isIndividual,
    isOrganization,
}) {

    if (loading) {

        return (

            <section
                className="
                    flex
                    min-h-[150px]
                    items-center
                    justify-center
                    rounded-[14px]
                    border
                    border-[#D9E6F2]
                    bg-white
                    text-[11px]
                    text-[#587C8D]
                "
            >

                <div
                    className="
                        flex
                        items-center
                        gap-2
                    "
                >

                    <Loader2
                        size={14}
                        className="animate-spin"
                    />

                    Đang tải tổng quan hoạt động...

                </div>

            </section>

        );

    }


    if (!profile) {

        return (

            <section
                className="
                    flex
                    min-h-[140px]
                    items-center
                    justify-center
                    rounded-[14px]
                    border
                    border-[#D9E6F2]
                    bg-white
                    text-[11px]
                    text-slate-500
                "
            >
                Không thể tải thông tin nhà cung cấp.
            </section>

        );

    }


    const providerName =
        profile.shopName ||
        "Nhà cung cấp";


    const statistics = [
        {
            label: "Đơn chờ xử lý",
            value:
                summary.pendingOrders,
            description:
                "Cần xác nhận",
            icon:
                Clock3,
            tone:
                "amber",
        },
        {
            label: "Đơn hôm nay",
            value:
                summary.todayOrders,
            description:
                "Theo lịch hôm nay",
            icon:
                CalendarCheck,
            tone:
                "blue",
        },
        {
            label: "Đánh giá",
            value:
                Number(
                    summary.averageRating
                ) > 0
                    ? Number(
                        summary.averageRating
                    ).toFixed(1)
                    : "0.0",
            description:
                summary.ratingCount > 0
                    ? `${summary.ratingCount} lượt đánh giá`
                    : "Chưa có đánh giá",
            icon:
                Star,
            tone:
                "yellow",
        },
        {
            label: "Dịch vụ",
            value:
                summary.serviceCount,
            description:
                "Đang cung cấp",
            icon:
                Layers3,
            tone:
                "teal",
        },
        {
            label: "Gói dịch vụ",
            value:
                summary.packageCount,
            description:
                "Tổng số gói",
            icon:
                Package,
            tone:
                "violet",
        },
        {
            label: "Bị ghi nhận",
            value:
                penaltyCount ?? "–",
            description:
                "Do khiếu nại được duyệt",
            icon:
                ShieldAlert,
            tone:
                "rose",
        },
    ];

    return (
        <section
            className="
                overflow-hidden
                rounded-[14px]
                border
                border-[#D9E6F2]
                bg-white
                shadow-[0_1px_3px_rgba(47,65,109,0.04)]
            "
        >

            {/* =================================================
                HEADER
            ================================================= */}

            <div
                className="
                    flex
                    items-center
                    justify-between
                    gap-4
                    px-5
                    pb-3
                    pt-4
                "
            >

                <div className="min-w-0">

                    <div
                        className="
                            flex
                            flex-wrap
                            items-center
                            gap-2
                        "
                    >

                        <h1
                            className="
                                truncate
                                text-[18px]
                                font-bold
                                leading-tight
                                text-[#2F416D]
                            "
                        >
                            {providerName}
                        </h1>


                        <span
                            className="
                                inline-flex
                                shrink-0
                                rounded-md
                                border
                                border-[#DFE8EE]
                                bg-[#F4F7F9]
                                px-2
                                py-1
                                text-[9px]
                                font-medium
                                text-[#587C8D]
                            "
                        >
                            {isOrganization
                                ? "Nhà cung cấp tập thể"
                                : isIndividual
                                    ? "Nhà cung cấp cá nhân"
                                    : "Nhà cung cấp"}
                        </span>

                    </div>


                    <p
                        className="
                            mt-1
                            text-[10px]
                            text-[#708995]
                        "
                    >
                        Tổng quan hoạt động của nhà cung cấp
                    </p>

                </div>


                <div
                    className="
                        hidden
                        items-center
                        gap-1.5
                        rounded-lg
                        border
                        border-[#E4EBEF]
                        bg-[#F7F9FA]
                        px-2.5
                        py-1.5
                        text-[9.5px]
                        text-[#6A8492]

                        sm:flex
                    "
                >

                    <span
                        className={`
                            h-1.5
                            w-1.5
                            rounded-full

                            ${
                                profile.status ===
                                "ACTIVE"
                                    ? "bg-emerald-500"
                                    : "bg-slate-400"
                            }
                        `}
                    />


                    {profile.status ===
                    "ACTIVE"
                        ? "Hồ sơ đang hoạt động"
                        : "Hồ sơ chưa hoạt động"}

                </div>

            </div>


            {/* =================================================
                STATISTICS
            ================================================= */}

            <div
                className="
                    border-t
                    border-[#E7EEF3]
                    bg-[#F7FAFC]
                    px-3
                    py-2.5

                    sm:px-4
                "
            >

                <div
                    className="
                        grid
                        grid-cols-2

                        sm:grid-cols-3

                        lg:grid-cols-6
                    "
                >

                    {statistics.map(
                        (
                            item,
                            index
                        ) => (

                            <DashboardStat
                                key={
                                    item.label
                                }
                                {...item}
                                loading={
                                    summaryLoading
                                }
                                divider={
                                    index !==
                                    statistics.length -
                                        1
                                }
                            />

                        )
                    )}

                </div>

            </div>

        </section>

    );

}


// =====================================================
// DASHBOARD STAT
// =====================================================

function DashboardStat({
    icon: Icon,
    label,
    value,
    description,
    loading,
    divider,
    tone = "blue",
}) {

    const toneStyles = {

        amber: {
            icon:
                "bg-amber-50 text-amber-600",
            value:
                "text-amber-700",
        },

        blue: {
            icon:
                "bg-blue-50 text-blue-600",
            value:
                "text-[#2F416D]",
        },

        yellow: {
            icon:
                "bg-yellow-50 text-yellow-600",
            value:
                "text-[#2F416D]",
        },

        teal: {
            icon:
                "bg-teal-50 text-teal-600",
            value:
                "text-[#2F416D]",
        },

        violet: {
            icon:
                "bg-violet-50 text-violet-600",
            value:
                "text-[#2F416D]",
        },

        rose: {
            icon:
                "bg-rose-50 text-rose-600",
            value:
                "text-rose-700",
        },

    };


    const currentTone =
        toneStyles[tone] ||
        toneStyles.blue;


    return (

        <div
            className={`
                relative
                flex
                min-w-0
                items-center
                gap-2.5
                px-3
                py-2.5

                lg:px-4

                ${
                    divider
                        ? "lg:border-r lg:border-[#E1E9EE]"
                        : ""
                }
            `}
        >

            <div
                className={`
                    flex
                    h-9
                    w-9
                    shrink-0
                    items-center
                    justify-center
                    rounded-[10px]

                    ${currentTone.icon}
                `}
            >

                <Icon
                    size={15}
                    strokeWidth={1.8}
                />

            </div>


            <div className="min-w-0">

                {loading ? (

                    <div
                        className="
                            flex
                            h-[22px]
                            items-center
                        "
                    >

                        <Loader2
                            size={13}
                            className="
                                animate-spin
                                text-[#587C8D]
                            "
                        />

                    </div>

                ) : (

                    <p
                        className={`
                            text-[19px]
                            font-bold
                            leading-none

                            ${currentTone.value}
                        `}
                    >
                        {value}
                    </p>

                )}


                <p
                    className="
                        mt-1
                        truncate
                        text-[9.5px]
                        font-semibold
                        text-[#526F7F]
                    "
                >
                    {label}
                </p>


                <p
                    className="
                        mt-0.5
                        truncate
                        text-[8.5px]
                        text-[#8A9DA7]
                    "
                >
                    {description}
                </p>

            </div>

        </div>

    );

}


// =====================================================
// PROVIDER STATUS CARD
// =====================================================

function ProviderStatusCard({
    profile,
    loading,
    updating,
    onToggle,
}) {

    if (loading) {

        return (

            <section
                className="
                    rounded-[14px]
                    border
                    border-[#D9E6F2]
                    bg-white
                    p-4
                "
            >

                <div
                    className="
                        flex
                        items-center
                        gap-2
                        py-3
                        text-[10.5px]
                        text-[#587C8D]
                    "
                >

                    <Loader2
                        size={13}
                        className="animate-spin"
                    />

                    Đang tải trạng thái...

                </div>

            </section>

        );

    }


    if (!profile) {
        return null;
    }


    const isIndividual =
        profile.providerType ===
        "INDIVIDUAL";

    const isOpen =
        Boolean(
            profile.isOpen
        );

    const canChange =
        profile.status ===
        "ACTIVE";


    const title =
        isIndividual
            ? "Trạng thái nhận khách"
            : "Trạng thái cửa hàng";


    const statusLabel =
        isIndividual
            ? (
                isOpen
                    ? "Đang nhận khách"
                    : "Chưa nhận khách"
            )
            : (
                isOpen
                    ? "Đang mở cửa"
                    : "Tạm đóng cửa"
            );


    const description =
        isIndividual
            ? (
                isOpen
                    ? "Bạn đang tiếp nhận yêu cầu dịch vụ mới."
                    : "Bạn hiện chưa tiếp nhận yêu cầu dịch vụ."
            )
            : (
                isOpen
                    ? "Cửa hàng đang tiếp nhận đơn dịch vụ mới."
                    : "Cửa hàng hiện không tiếp nhận đơn dịch vụ."
            );


    const buttonLabel =
        isIndividual
            ? (
                isOpen
                    ? "Ngừng nhận"
                    : "Bắt đầu nhận"
            )
            : (
                isOpen
                    ? "Tạm đóng cửa"
                    : "Mở cửa trở lại"
            );


    return (

        <section
            className="
                rounded-[14px]
                border
                border-[#D9E6F2]
                bg-white
                p-4
                shadow-[0_1px_3px_rgba(47,65,109,0.04)]
            "
        >

            <div
                className="
                    mb-3
                    flex
                    items-center
                    gap-2.5
                "
            >

                <div
                    className="
                        flex
                        h-8
                        w-8
                        shrink-0
                        items-center
                        justify-center
                        rounded-lg
                        bg-emerald-50
                        text-emerald-600
                    "
                >

                    <Store
                        size={14}
                    />

                </div>


                <h2
                    className="
                        text-[12.5px]
                        font-bold
                        text-[#2F416D]
                    "
                >
                    {title}
                </h2>

            </div>


            <div
                className={`
                    rounded-xl
                    border
                    px-3.5
                    py-3

                    ${
                        isOpen
                            ? "border-emerald-100 bg-emerald-50/60"
                            : "border-slate-200 bg-slate-50"
                    }
                `}
            >

                <div
                    className="
                        flex
                        items-center
                        justify-between
                        gap-3
                    "
                >

                    <div className="min-w-0">

                        <div
                            className="
                                flex
                                items-center
                                gap-2
                            "
                        >

                            <span
                                className={`
                                    h-2
                                    w-2
                                    shrink-0
                                    rounded-full

                                    ${
                                        isOpen
                                            ? "bg-emerald-500"
                                            : "bg-slate-400"
                                    }
                                `}
                            />


                            <p
                                className={`
                                    text-[14px]
                                    font-bold

                                    ${
                                        isOpen
                                            ? "text-emerald-600"
                                            : "text-slate-600"
                                    }
                                `}
                            >
                                {statusLabel}
                            </p>

                        </div>


                        <p
                            className="
                                mt-1
                                max-w-[220px]
                                text-[9.5px]
                                leading-4
                                text-[#6A8492]
                            "
                        >
                            {description}
                        </p>

                    </div>


                    <button
                        type="button"
                        onClick={
                            onToggle
                        }
                        disabled={
                            updating ||
                            !canChange
                        }
                        className="
                            inline-flex
                            h-8
                            shrink-0
                            items-center
                            justify-center
                            gap-1.5
                            rounded-lg
                            border
                            border-[#CDDCE6]
                            bg-white
                            px-3
                            text-[10px]
                            font-semibold
                            text-[#2F416D]
                            shadow-sm
                            transition

                            hover:bg-[#F8FAFB]

                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >

                        {updating ? (

                            <>
                                <Loader2
                                    size={11}
                                    className="animate-spin"
                                />

                                Đang cập nhật
                            </>

                        ) : (

                            <>
                                <Power
                                    size={11}
                                />

                                {buttonLabel}
                            </>

                        )}

                    </button>

                </div>

            </div>

        </section>

    );

}


// =====================================================
// QUICK ACTION
// =====================================================

function QuickAction({
    icon: Icon,
    title,
    description,
    to,
    last = false,
    tone = "blue",
}) {

    const tones = {

        blue:
            "bg-blue-50 text-blue-600 group-hover:bg-blue-100",

        amber:
            "bg-amber-50 text-amber-600 group-hover:bg-amber-100",

        teal:
            "bg-teal-50 text-teal-600 group-hover:bg-teal-100",

        violet:
            "bg-violet-50 text-violet-600 group-hover:bg-violet-100",

    };


    const currentTone =
        tones[tone] ||
        tones.blue;


    return (

        <Link
            to={to}
            className={`
                group
                flex
                items-center
                gap-3
                bg-white
                px-3
                py-2.5
                transition

                hover:bg-[#F8FAFB]

                ${
                    !last
                        ? "border-b border-[#E8EEF2]"
                        : ""
                }
            `}
        >

            <div
                className={`
                    flex
                    h-8
                    w-8
                    shrink-0
                    items-center
                    justify-center
                    rounded-lg
                    transition

                    ${currentTone}
                `}
            >

                <Icon
                    size={14}
                />

            </div>


            <div
                className="
                    min-w-0
                    flex-1
                "
            >

                <p
                    className="
                        text-[11px]
                        font-semibold
                        text-[#2F416D]
                    "
                >
                    {title}
                </p>


                <p
                    className="
                        mt-0.5
                        truncate
                        text-[9.5px]
                        text-[#6A8492]
                    "
                >
                    {description}
                </p>

            </div>


            <ChevronRight
                size={14}
                className="
                    shrink-0
                    text-[#A8BAC5]
                    transition

                    group-hover:translate-x-0.5
                    group-hover:text-[#2F416D]
                "
            />

        </Link>

    );

}