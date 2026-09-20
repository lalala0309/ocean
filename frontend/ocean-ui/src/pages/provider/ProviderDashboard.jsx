import {
    Plus,
    Package,
    ClipboardCheck,
    Star,
    Layers,
    Clock,
    MapPin,
    ChevronRight,
    Home,
    Wrench,
    Lightbulb,
    Power,
    Store,
    Loader2,
    CircleCheck,
    CircleX,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import ProviderLocationCard from "../../components/provider/ProviderLocationCard";

import {
    getProviderProfile,
    updateProviderAvailability,
} from "../../api/ProviderApi";

const providerServices = [
    {
        serviceName: "Chăm sóc nhà cửa",
        description: "Dọn dẹp, vệ sinh và chăm sóc không gian sống.",
        icon: Home,
        packages: [
            {
                name: "Vệ sinh căn hộ cơ bản",
                price: "350.000đ",
                rating: "4.9",
                orders: "248",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image: "/service/dondep.jpg",
            },
            {
                name: "Tổng vệ sinh sau xây dựng",
                price: "850.000đ",
                rating: "4.8",
                orders: "96",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image: "/avata-provider/dondep.png",
            },
            {
                name: "Vệ sinh máy lạnh",
                price: "180.000đ",
                rating: "4.7",
                orders: "120",
                status: "Tạm dừng",
                location: "Cần Thơ",
                image: "/avata-provider/maylanh.jpg",
            },
        ],
    },
    {
        serviceName: "Sửa chữa gia đình",
        description: "Sửa điện nước và hỗ trợ kỹ thuật tại nhà.",
        icon: Wrench,
        packages: [
            {
                name: "Sửa điện nước tại nhà",
                price: "250.000đ",
                rating: "4.7",
                orders: "183",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image:
                    "https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=800&q=80",
            },
            {
                name: "Lắp đặt thiết bị gia đình",
                price: "300.000đ",
                rating: "4.8",
                orders: "75",
                status: "Đang hoạt động",
                location: "Cần Thơ",
                image:
                    "https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=800&q=80",
            },
        ],
    },
];

const pendingOrders = [
    {
        customer: "Nguyễn Văn A",
        service: "Vệ sinh căn hộ",
        time: "14:00 hôm nay",
    },
    {
        customer: "Trần Minh Khang",
        service: "Sửa điện nước",
        time: "16:30 hôm nay",
    },
];

const summary = [
    {
        label: "Gói dịch vụ",
        value: "05",
        icon: Package,
    },
    {
        label: "Loại dịch vụ",
        value: "02",
        icon: Layers,
    },
    {
        label: "Đơn chờ",
        value: "02",
        icon: ClipboardCheck,
    },
    {
        label: "Đánh giá",
        value: "4.9",
        icon: Star,
    },
];

export default function ProviderDashboard() {

    const providerUserId = Number(
        localStorage.getItem("authId")
    );

    // =====================================================
    // PROVIDER AVAILABILITY
    // =====================================================

    const [
        providerProfile,
        setProviderProfile,
    ] = useState(null);

    const [
        availabilityLoading,
        setAvailabilityLoading,
    ] = useState(true);

    const [
        availabilityUpdating,
        setAvailabilityUpdating,
    ] = useState(false);

    // =====================================================
    // LOAD PROVIDER PROFILE
    // =====================================================

    useEffect(() => {

        if (!providerUserId) {
            setAvailabilityLoading(false);
            return;
        }

        const loadProviderProfile = async () => {

            try {

                setAvailabilityLoading(true);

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

                setAvailabilityLoading(false);
            }
        };

        loadProviderProfile();

    }, [providerUserId]);

    // =====================================================
    // CHANGE AVAILABILITY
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

    return (
        <div className="space-y-5">

            {/* =====================================================
                HEADER
            ===================================================== */}

            <div className="flex items-center justify-between">

                <div>
                    <h1 className="text-[26px] font-bold text-navy">
                        Trang tổng quan
                    </h1>

                    <p className="text-sm text-teal mt-1">
                        Theo dõi nhanh dịch vụ, gói dịch vụ và đơn đặt mới.
                    </p>
                </div>

                <button
                    className="
                        flex
                        items-center
                        gap-2
                        px-5
                        py-3
                        rounded-xl
                        bg-navy
                        text-white
                        text-sm
                        font-bold
                        hover:bg-teal
                        transition
                        shadow-sm
                    "
                >
                    <Plus size={16} />

                    Thêm gói dịch vụ
                </button>
            </div>

            {/* =====================================================
                SUMMARY
            ===================================================== */}

            <section
                className="
                    grid
                    grid-cols-1
                    gap-4
                    sm:grid-cols-2
                    xl:grid-cols-4
                "
            >
                {summary.map((item) => {

                    const Icon =
                        item.icon;

                    return (
                        <div
                            key={item.label}
                            className="
                                bg-white
                                border
                                border-[#C8D9E6]/70
                                rounded-2xl
                                px-4
                                py-3
                                shadow-sm
                                flex
                                items-center
                                gap-3
                            "
                        >
                            <div
                                className="
                                    w-10
                                    h-10
                                    rounded-xl
                                    bg-[#C8D9E6]/35
                                    flex
                                    items-center
                                    justify-center
                                    shrink-0
                                "
                            >
                                <Icon
                                    size={18}
                                    className="text-navy"
                                />
                            </div>

                            <div>
                                <h3
                                    className="
                                        text-[20px]
                                        font-bold
                                        text-navy
                                        leading-none
                                    "
                                >
                                    {item.value}
                                </h3>

                                <p
                                    className="
                                        text-xs
                                        text-teal
                                        mt-1
                                    "
                                >
                                    {item.label}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </section>

            {/* =====================================================
                MAIN
            ===================================================== */}

            <div
                className="
                    grid
                    grid-cols-1
                    gap-5
                    xl:grid-cols-12
                "
            >

                {/* =================================================
                    SERVICE LIST
                ================================================= */}

                <main
                    className="
                        space-y-4
                        xl:col-span-8
                    "
                >

                    {providerServices.map(
                        (service) => {

                            const ServiceIcon =
                                service.icon;

                            return (
                                <section
                                    key={
                                        service.serviceName
                                    }
                                    className="
                                        bg-white
                                        border
                                        border-[#C8D9E6]/70
                                        rounded-2xl
                                        p-5
                                        shadow-sm
                                    "
                                >

                                    <div
                                        className="
                                            flex
                                            items-center
                                            justify-between
                                            mb-4
                                        "
                                    >

                                        <div
                                            className="
                                                flex
                                                items-center
                                                gap-3
                                            "
                                        >

                                            <div
                                                className="
                                                    w-10
                                                    h-10
                                                    rounded-xl
                                                    bg-[#C8D9E6]/35
                                                    flex
                                                    items-center
                                                    justify-center
                                                "
                                            >
                                                <ServiceIcon
                                                    size={19}
                                                    className="text-navy"
                                                />
                                            </div>

                                            <div>

                                                <h2
                                                    className="
                                                        text-[18px]
                                                        font-bold
                                                        text-navy
                                                    "
                                                >
                                                    {
                                                        service.serviceName
                                                    }
                                                </h2>

                                                <p
                                                    className="
                                                        text-sm
                                                        text-teal
                                                        mt-0.5
                                                    "
                                                >
                                                    {
                                                        service.description
                                                    }
                                                </p>

                                            </div>
                                        </div>

                                        <div
                                            className="
                                                flex
                                                items-center
                                                gap-4
                                            "
                                        >

                                            <span
                                                className="
                                                    text-xs
                                                    font-bold
                                                    text-navy
                                                    bg-white
                                                    border
                                                    border-[#C8D9E6]/80
                                                    rounded-full
                                                    px-3
                                                    py-1
                                                "
                                            >
                                                {
                                                    service
                                                        .packages
                                                        .length
                                                }{" "}
                                                gói
                                            </span>

                                            <button
                                                className="
                                                    flex
                                                    items-center
                                                    gap-1
                                                    text-sm
                                                    font-bold
                                                    text-teal
                                                    hover:text-navy
                                                "
                                            >
                                                Quản lý

                                                <ChevronRight
                                                    size={15}
                                                />
                                            </button>

                                        </div>
                                    </div>

                                    <div
                                        className={`grid gap-3 ${
                                            service
                                                .packages
                                                .length >=
                                            3
                                                ? "grid-cols-3"
                                                : "grid-cols-2"
                                        }`}
                                    >

                                        {service.packages.map(
                                            (pkg) => (
                                                <PackageCard
                                                    key={
                                                        pkg.name
                                                    }
                                                    pkg={
                                                        pkg
                                                    }
                                                />
                                            )
                                        )}

                                    </div>

                                </section>
                            );
                        }
                    )}

                </main>

                {/* =================================================
                    RIGHT SIDE
                ================================================= */}

                <aside
                    className="
                        space-y-4
                        xl:col-span-4
                    "
                >

                    {/* =============================================
                        PROVIDER AVAILABILITY CARD
                    ============================================= */}

                    <ProviderAvailabilityCard
                        profile={
                            providerProfile
                        }
                        loading={
                            availabilityLoading
                        }
                        updating={
                            availabilityUpdating
                        }
                        onToggle={
                            handleToggleAvailability
                        }
                    />

                    {/* =============================================
                        PROVIDER LOCATION
                    ============================================= */}

                    <ProviderLocationCard
                        userId={
                            providerUserId
                        }
                    />

                    {/* =============================================
                        PENDING ORDERS
                    ============================================= */}

                    <section
                        className="
                            bg-white
                            border
                            border-[#C8D9E6]/70
                            rounded-2xl
                            p-5
                            shadow-sm
                        "
                    >

                        <div
                            className="
                                flex
                                items-center
                                justify-between
                                mb-4
                            "
                        >

                            <div>

                                <h2
                                    className="
                                        text-[18px]
                                        font-bold
                                        text-navy
                                    "
                                >
                                    Đơn cần xử lý
                                </h2>

                                <p
                                    className="
                                        text-sm
                                        text-teal
                                    "
                                >
                                    Đơn mới gần nhất.
                                </p>

                            </div>

                            <button
                                className="
                                    text-sm
                                    font-bold
                                    text-teal
                                    hover:text-navy
                                "
                            >
                                Xem tất cả
                            </button>

                        </div>

                        <div className="space-y-3">

                            {pendingOrders.map(
                                (order) => (
                                    <div
                                        key={
                                            order.customer
                                        }
                                        className="
                                            rounded-xl
                                            border
                                            border-[#C8D9E6]/70
                                            bg-slate-50/50
                                            p-4
                                        "
                                    >

                                        <div
                                            className="
                                                flex
                                                items-center
                                                gap-1.5
                                                text-xs
                                                text-teal
                                            "
                                        >
                                            <Clock
                                                size={13}
                                            />

                                            {
                                                order.time
                                            }
                                        </div>

                                        <h3
                                            className="
                                                font-bold
                                                text-navy
                                                text-sm
                                                mt-2
                                            "
                                        >
                                            {
                                                order.service
                                            }
                                        </h3>

                                        <p
                                            className="
                                                text-xs
                                                text-teal
                                                mt-0.5
                                            "
                                        >
                                            {
                                                order.customer
                                            }
                                        </p>

                                        <button
                                            className="
                                                w-full
                                                mt-3
                                                py-2
                                                rounded-lg
                                                bg-navy
                                                text-white
                                                text-xs
                                                font-bold
                                                hover:bg-teal
                                                transition
                                            "
                                        >
                                            Xem đơn
                                        </button>

                                    </div>
                                )
                            )}

                        </div>

                    </section>

                    {/* =============================================
                        TIP
                    ============================================= */}

                    <section
                        className="
                            bg-white
                            border
                            border-[#C8D9E6]/70
                            rounded-2xl
                            p-5
                            shadow-sm
                            flex
                            items-start
                            gap-4
                        "
                    >

                        <div
                            className="
                                w-11
                                h-11
                                rounded-xl
                                bg-yellow-50
                                flex
                                items-center
                                justify-center
                                shrink-0
                            "
                        >

                            <Lightbulb
                                size={20}
                                className="text-yellow-500"
                            />

                        </div>

                        <div>

                            <h2
                                className="
                                    text-[17px]
                                    font-bold
                                    text-navy
                                "
                            >
                                Gợi ý hôm nay
                            </h2>

                            <p
                                className="
                                    text-sm
                                    text-teal
                                    mt-2
                                    leading-relaxed
                                "
                            >
                                Bạn có 2 đơn mới cần xác nhận.
                                Nên xử lý sớm để tăng độ uy tín
                                của nhà cung cấp.
                            </p>

                        </div>

                    </section>

                </aside>

            </div>
        </div>
    );
}

// =====================================================
// PROVIDER AVAILABILITY CARD
// =====================================================

function ProviderAvailabilityCard({
    profile,
    loading,
    updating,
    onToggle,
}) {

    if (loading) {
        return (
            <section
                className="
                    bg-white
                    border
                    border-[#C8D9E6]/70
                    rounded-2xl
                    p-5
                    shadow-sm
                "
            >
                <div
                    className="
                        flex
                        items-center
                        gap-2
                        text-sm
                        text-teal
                    "
                >
                    <Loader2
                        size={17}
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

    const isOrganization =
        profile.providerType ===
        "ORGANIZATION";

    const isOpen =
        Boolean(
            profile.isOpen
        );

    const canChange =
        profile.status ===
        "ACTIVE";

    // =================================================
    // LABEL
    // =================================================

    let title = "";
    let statusLabel = "";
    let description = "";
    let buttonLabel = "";

    if (isIndividual) {

        title =
            "Trạng thái nhận khách";

        if (isOpen) {

            statusLabel =
                "Đang nhận khách";

            description =
                "Bạn đang sẵn sàng tiếp nhận yêu cầu dịch vụ từ khách hàng.";

            buttonLabel =
                "Ngừng nhận khách";

        } else {

            statusLabel =
                "Chưa nhận khách";

            description =
                "Bật nhận khách khi bạn sẵn sàng cung cấp dịch vụ.";

            buttonLabel =
                "Bắt đầu nhận khách";
        }

    } else if (isOrganization) {

        title =
            "Trạng thái cửa hàng";

        if (isOpen) {

            statusLabel =
                "Đang mở cửa";

            description =
                "Cửa hàng đang hoạt động và có thể tiếp nhận booking mới.";

            buttonLabel =
                "Tạm đóng cửa";

        } else {

            statusLabel =
                "Tạm đóng cửa";

            description =
                "Cửa hàng hiện đang tạm ngừng tiếp nhận booking mới.";

            buttonLabel =
                "Mở cửa trở lại";
        }

    } else {

        title =
            "Trạng thái hoạt động";

        statusLabel =
            isOpen
                ? "Đang hoạt động"
                : "Tạm ngừng";

        buttonLabel =
            isOpen
                ? "Tạm ngừng"
                : "Hoạt động trở lại";

        description =
            "Trạng thái hoạt động của nhà cung cấp.";
    }

    return (
        <section
            className="
                bg-white
                border
                border-[#C8D9E6]/70
                rounded-2xl
                p-5
                shadow-sm
            "
        >

            {/* HEADER */}

            <div
                className="
                    flex
                    items-start
                    gap-3
                "
            >

                <div
                    className={`
                        w-11
                        h-11
                        rounded-xl
                        flex
                        items-center
                        justify-center
                        shrink-0

                        ${
                            isOpen
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-slate-100 text-slate-500"
                        }
                    `}
                >

                    {isIndividual ? (
                        <Power size={20} />
                    ) : (
                        <Store size={20} />
                    )}

                </div>

                <div>

                    <h2
                        className="
                            text-[17px]
                            font-bold
                            text-navy
                        "
                    >
                        {title}
                    </h2>

                    <div
                        className="
                            flex
                            items-center
                            gap-1.5
                            mt-1.5
                        "
                    >

                        {isOpen ? (
                            <CircleCheck
                                size={15}
                                className="text-emerald-600"
                            />
                        ) : (
                            <CircleX
                                size={15}
                                className="text-slate-500"
                            />
                        )}

                        <span
                            className={`
                                text-sm
                                font-bold

                                ${
                                    isOpen
                                        ? "text-emerald-600"
                                        : "text-slate-500"
                                }
                            `}
                        >
                            {statusLabel}
                        </span>

                    </div>

                </div>

            </div>

            {/* DESCRIPTION */}

            <p
                className="
                    text-sm
                    text-teal
                    leading-6
                    mt-3
                "
            >
                {description}
            </p>

            {/* ACCOUNT NOT ACTIVE */}

            {!canChange && (
                <div
                    className="
                        mt-3
                        px-3
                        py-2.5
                        rounded-xl
                        bg-orange-50
                        border
                        border-orange-100
                        text-xs
                        text-orange-600
                    "
                >
                    Hồ sơ nhà cung cấp hiện không hoạt động.
                    Bạn không thể thay đổi trạng thái.
                </div>
            )}

            {/* BUTTON */}

            <button
                type="button"
                onClick={onToggle}
                disabled={
                    updating ||
                    !canChange
                }
                className={`
                    w-full
                    mt-4
                    py-2.5
                    px-4
                    rounded-xl
                    text-sm
                    font-bold
                    flex
                    items-center
                    justify-center
                    gap-2
                    transition
                    disabled:opacity-50
                    disabled:cursor-not-allowed

                    ${
                        isOpen
                            ? `
                                bg-white
                                border
                                border-[#C8D9E6]
                                text-navy
                                hover:bg-slate-50
                              `
                            : `
                                bg-navy
                                text-white
                                hover:bg-teal
                              `
                    }
                `}
            >

                {updating ? (
                    <>
                        <Loader2
                            size={16}
                            className="animate-spin"
                        />

                        Đang cập nhật...
                    </>
                ) : (
                    <>
                        <Power size={16} />

                        {buttonLabel}
                    </>
                )}

            </button>

        </section>
    );
}

// =====================================================
// PACKAGE CARD
// =====================================================

function PackageCard({
    pkg,
}) {

    return (
        <div
            className="
                bg-white
                border
                border-[#C8D9E6]/70
                rounded-xl
                overflow-hidden
                hover:shadow-md
                transition
            "
        >

            <div
                className="
                    h-[105px]
                    bg-slate-100
                    overflow-hidden
                "
            >

                <img
                    src={pkg.image}
                    alt={pkg.name}
                    className="
                        w-full
                        h-full
                        object-cover
                    "
                />

            </div>

            <div className="p-3">

                <div
                    className="
                        flex
                        items-start
                        justify-between
                        gap-2
                    "
                >

                    <h4
                        className="
                            font-bold
                            text-navy
                            text-sm
                            leading-snug
                            line-clamp-2
                        "
                    >
                        {pkg.name}
                    </h4>

                    <span
                        className={`
                            text-[10px]
                            font-bold
                            px-2
                            py-1
                            rounded-full
                            whitespace-nowrap

                            ${
                                pkg.status ===
                                "Đang hoạt động"
                                    ? "bg-emerald-50 text-emerald-600"
                                    : "bg-orange-50 text-orange-500"
                            }
                        `}
                    >
                        {pkg.status}
                    </span>

                </div>

                <div
                    className="
                        flex
                        items-center
                        gap-1
                        text-xs
                        text-teal
                        mt-2
                    "
                >
                    <MapPin size={12} />

                    {pkg.location}
                </div>

                <div
                    className="
                        flex
                        items-end
                        justify-between
                        mt-4
                    "
                >

                    <div>

                        <p
                            className="
                                text-[11px]
                                text-teal
                            "
                        >
                            Giá từ
                        </p>

                        <p
                            className="
                                text-[15px]
                                font-bold
                                text-navy
                            "
                        >
                            {pkg.price}
                        </p>

                    </div>

                    <div
                        className="
                            text-right
                            text-xs
                            text-teal
                        "
                    >

                        <p
                            className="
                                font-bold
                                text-navy
                            "
                        >
                            ★ {pkg.rating}
                        </p>

                        <p>
                            {pkg.orders} lượt đặt
                        </p>

                    </div>

                </div>

            </div>

        </div>
    );
}