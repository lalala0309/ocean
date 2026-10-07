import {
    BarChart3,
    CalendarDays,
    ChevronDown,
    ChevronUp,
    ClipboardCheck,
    Loader2,
    PackageCheck,
    Star,
    Wallet,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    getProviderProfile,
} from "../../api/ProviderApi";

import {
    getProviderBookings,
} from "../../api/BookingApi";


export default function RevenueStatistics() {

    const providerUserId =
        Number(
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
        bookings,
        setBookings,
    ] = useState([]);

    const [
        showRecentCompleted,
        setShowRecentCompleted,
    ] = useState(false);

    const [
        loading,
        setLoading,
    ] = useState(true);


    // =====================================================
    // LOAD DATA
    // =====================================================

    useEffect(() => {

        if (!providerUserId) {
            setLoading(false);
            return;
        }

        const loadData = async () => {

            try {

                setLoading(true);

                const profile =
                    await getProviderProfile(
                        providerUserId
                    );

                setProviderProfile(
                    profile
                );


                if (!profile?.profileId) {
                    setBookings([]);
                    return;
                }


                const bookingResponse =
                    await getProviderBookings(
                        profile.profileId
                    );


                const bookingList =
                    Array.isArray(
                        bookingResponse
                    )
                        ? bookingResponse
                        : bookingResponse?.content ??
                          bookingResponse?.data ??
                          [];


                setBookings(
                    bookingList
                );

            } catch (error) {

                console.error(
                    "LOAD REVENUE STATISTICS ERROR:",
                    error
                );

                setBookings([]);

            } finally {

                setLoading(false);

            }

        };


        loadData();

    }, [providerUserId]);


    // =====================================================
    // COMPLETED BOOKINGS
    // =====================================================

    const completedBookings =
        useMemo(
            () =>
                bookings.filter(
                    (booking) =>
                        booking.status ===
                        "COMPLETED"
                ),
            [bookings]
        );


    // =====================================================
    // SUMMARY
    // =====================================================

    const completedCount =
        completedBookings.length;


    const averageRating =
        Number(
            providerProfile?.ratingAvg ??
            0
        );


    const ratingCount =
        Number(
            providerProfile?.ratingCount ??
            0
        );


    // =====================================================
    // LAST 7 DAYS
    // =====================================================

    const lastSevenDays =
        useMemo(() => {

            const result = [];

            for (
                let index = 6;
                index >= 0;
                index -= 1
            ) {

                const date =
                    new Date();

                date.setHours(
                    0,
                    0,
                    0,
                    0
                );

                date.setDate(
                    date.getDate() -
                    index
                );


                const count =
                    completedBookings.filter(
                        (booking) => {

                            if (
                                !booking.scheduledTime
                            ) {
                                return false;
                            }

                            const bookingDate =
                                new Date(
                                    booking.scheduledTime
                                );

                            return (
                                bookingDate.getFullYear() ===
                                    date.getFullYear() &&
                                bookingDate.getMonth() ===
                                    date.getMonth() &&
                                bookingDate.getDate() ===
                                    date.getDate()
                            );

                        }
                    ).length;


                result.push({
                    label:
                        `${String(
                            date.getDate()
                        ).padStart(
                            2,
                            "0"
                        )}/${String(
                            date.getMonth() + 1
                        ).padStart(
                            2,
                            "0"
                        )}`,
                    count,
                });

            }

            return result;

        }, [completedBookings]);


    const maxDailyCount =
        Math.max(
            ...lastSevenDays.map(
                (item) =>
                    item.count
            ),
            1
        );


    // =====================================================
    // TOP SERVICES
    // =====================================================

    const topServices =
        useMemo(() => {

            const serviceMap =
                new Map();


            completedBookings.forEach(
                (booking) => {

                    const name =
                        booking.serviceName ||
                        booking.packageName ||
                        "Dịch vụ chưa xác định";


                    if (
                        !serviceMap.has(
                            name
                        )
                    ) {

                        serviceMap.set(
                            name,
                            {
                                name,
                                count: 0,
                            }
                        );

                    }


                    serviceMap.get(
                        name
                    ).count += 1;

                }
            );


            return Array.from(
                serviceMap.values()
            )
                .sort(
                    (a, b) =>
                        b.count -
                        a.count
                )
                .slice(
                    0,
                    5
                );

        }, [completedBookings]);


    // =====================================================
    // RECENT COMPLETED BOOKINGS
    // =====================================================

    const recentCompletedBookings =
        useMemo(() => {

            return [
                ...completedBookings,
            ]
                .sort(
                    (a, b) =>
                        new Date(
                            b.scheduledTime ??
                            0
                        ) -
                        new Date(
                            a.scheduledTime ??
                            0
                        )
                )
                .slice(
                    0,
                    5
                );

        }, [completedBookings]);


    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {

        return (

            <div
                className="
                    flex
                    min-h-[420px]
                    items-center
                    justify-center
                "
            >

                <div
                    className="
                        flex
                        items-center
                        gap-2
                        text-[11px]
                        text-[#587C8D]
                    "
                >

                    <Loader2
                        size={15}
                        className="animate-spin"
                    />

                    Đang tải dữ liệu thống kê...

                </div>

            </div>

        );

    }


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
                    HEADER
                ===================================================== */}

                <div
                    className="
                        flex
                        flex-col
                        gap-2

                        sm:flex-row
                        sm:items-end
                        sm:justify-between
                    "
                >

                    <div>

                        <h1
                            className="
                                text-[18px]
                                font-bold
                                text-[#2F416D]
                            "
                        >
                            Thống kê doanh thu
                        </h1>


                        <p
                            className="
                                mt-0.5
                                text-[10px]
                                text-[#6A8492]
                            "
                        >
                            Theo dõi kết quả hoạt động và hiệu quả dịch vụ của nhà cung cấp.
                        </p>

                    </div>


                    <div
                        className="
                            inline-flex
                            w-fit
                            items-center
                            gap-1.5
                            rounded-lg
                            border
                            border-[#D9E6F2]
                            bg-white
                            px-2.5
                            py-1.5
                            text-[9.5px]
                            font-medium
                            text-[#587C8D]
                        "
                    >

                        <CalendarDays
                            size={12}
                        />

                        Dữ liệu cập nhật hiện tại

                    </div>

                </div>


                {/* =====================================================
                    SUMMARY
                ===================================================== */}

                <section
                    className="
                        grid
                        grid-cols-1
                        gap-3

                        sm:grid-cols-2

                        xl:grid-cols-4
                    "
                >

                    <SummaryCard
                        icon={Wallet}
                        label="Tổng doanh thu"
                        value="—"
                        description="Chưa kết nối dữ liệu thanh toán"
                        tone="blue"
                    />


                    <SummaryCard
                        icon={ClipboardCheck}
                        label="Đơn hoàn thành"
                        value={`${completedCount}`}
                        description="Tổng số đơn đã hoàn tất"
                        tone="teal"
                    />


                    <SummaryCard
                        icon={BarChart3}
                        label="Trung bình / đơn"
                        value="—"
                        description="Chưa kết nối dữ liệu thanh toán"
                        tone="amber"
                    />


                    <SummaryCard
                        icon={Star}
                        label="Đánh giá trung bình"
                        value={
                            averageRating > 0
                                ? `${averageRating.toFixed(
                                    1
                                )} / 5`
                                : "0.0 / 5"
                        }
                        description={
                            ratingCount > 0
                                ? `${ratingCount} lượt đánh giá`
                                : "Chưa có đánh giá"
                        }
                        tone="yellow"
                    />

                </section>


                {/* =====================================================
                    CHART + TOP SERVICE
                ===================================================== */}

                <section
                    className="
                        grid
                        grid-cols-1
                        gap-3.5

                        xl:grid-cols-12
                    "
                >

                    {/* =============================================
                        7 DAY CHART
                    ============================================= */}

                    <div
                        className="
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
                                justify-between
                                gap-3
                                border-b
                                border-[#E7EEF3]
                                bg-[#FAFCFD]
                                px-4
                                py-3
                            "
                        >

                            <div>

                                <h2
                                    className="
                                        text-[13px]
                                        font-bold
                                        text-[#2F416D]
                                    "
                                >
                                    Đơn hoàn thành 7 ngày gần đây
                                </h2>

                                <p
                                    className="
                                        mt-0.5
                                        text-[9.5px]
                                        text-[#6A8492]
                                    "
                                >
                                    Thống kê từ các đơn có trạng thái hoàn thành.
                                </p>

                            </div>


                            <span
                                className="
                                    rounded-md
                                    bg-blue-50
                                    px-2
                                    py-1
                                    text-[9px]
                                    font-medium
                                    text-blue-600
                                "
                            >
                                7 ngày
                            </span>

                        </div>


                        <div
                            className="
                                px-4
                                pb-4
                                pt-5
                            "
                        >

                            <div
                                className="
                                    flex
                                    h-[220px]
                                    items-end
                                    gap-3
                                "
                            >

                                {lastSevenDays.map(
                                    (item) => {

                                        const height =
                                            item.count > 0
                                                ? Math.max(
                                                    (
                                                        item.count /
                                                        maxDailyCount
                                                    ) *
                                                        100,
                                                    12
                                                )
                                                : 4;


                                        return (

                                            <div
                                                key={
                                                    item.label
                                                }
                                                className="
                                                    flex
                                                    h-full
                                                    flex-1
                                                    flex-col
                                                    items-center
                                                    justify-end
                                                    gap-2
                                                "
                                            >

                                                <span
                                                    className="
                                                        text-[9px]
                                                        font-semibold
                                                        text-[#587C8D]
                                                    "
                                                >
                                                    {item.count}
                                                </span>


                                                <div
                                                    className="
                                                        flex
                                                        h-[165px]
                                                        w-full
                                                        items-end
                                                        justify-center
                                                        rounded-[8px]
                                                        bg-[#F2F6F8]
                                                        px-2
                                                    "
                                                >

                                                    <div
                                                        style={{
                                                            height:
                                                                `${height}%`,
                                                        }}
                                                        className="
                                                            w-full
                                                            max-w-[34px]
                                                            rounded-t-[7px]
                                                            bg-[#5F84A2]
                                                            transition-all
                                                        "
                                                    />

                                                </div>


                                                <span
                                                    className="
                                                        text-[9px]
                                                        text-[#7A919C]
                                                    "
                                                >
                                                    {item.label}
                                                </span>

                                            </div>

                                        );

                                    }
                                )}

                            </div>

                        </div>

                    </div>


                    {/* =============================================
                        TOP SERVICES
                    ============================================= */}

                    <div
                        className="
                            rounded-[14px]
                            border
                            border-[#D9E6F2]
                            bg-white
                            p-4
                            shadow-[0_1px_3px_rgba(47,65,109,0.04)]

                            xl:col-span-4
                        "
                    >

                        <div
                            className="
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
                                    items-center
                                    justify-center
                                    rounded-lg
                                    bg-violet-50
                                    text-violet-600
                                "
                            >

                                <PackageCheck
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
                                    Dịch vụ nổi bật
                                </h2>

                                <p
                                    className="
                                        mt-0.5
                                        text-[9.5px]
                                        text-[#6A8492]
                                    "
                                >
                                    Dựa trên số đơn đã hoàn thành.
                                </p>

                            </div>

                        </div>


                        <div
                            className="
                                mt-3
                                overflow-hidden
                                rounded-xl
                                border
                                border-[#E5EDF2]
                            "
                        >

                            {topServices.length === 0 ? (

                                <div
                                    className="
                                        px-4
                                        py-8
                                        text-center
                                        text-[10px]
                                        text-[#8196A0]
                                    "
                                >
                                    Chưa có đơn hoàn thành.
                                </div>

                            ) : (

                                topServices.map(
                                    (
                                        service,
                                        index
                                    ) => (

                                        <div
                                            key={
                                                service.name
                                            }
                                            className={`
                                                flex
                                                items-center
                                                gap-2.5
                                                px-3
                                                py-2.5

                                                ${
                                                    index !==
                                                    topServices.length -
                                                        1
                                                        ? "border-b border-[#EDF2F5]"
                                                        : ""
                                                }
                                            `}
                                        >

                                            <div
                                                className="
                                                    flex
                                                    h-7
                                                    w-7
                                                    shrink-0
                                                    items-center
                                                    justify-center
                                                    rounded-lg
                                                    bg-[#F1F5F7]
                                                    text-[10px]
                                                    font-bold
                                                    text-[#2F416D]
                                                "
                                            >
                                                {index + 1}
                                            </div>


                                            <div
                                                className="
                                                    min-w-0
                                                    flex-1
                                                "
                                            >

                                                <p
                                                    className="
                                                        truncate
                                                        text-[10.5px]
                                                        font-semibold
                                                        text-[#2F416D]
                                                    "
                                                >
                                                    {service.name}
                                                </p>

                                                <p
                                                    className="
                                                        mt-0.5
                                                        text-[9px]
                                                        text-[#7A919C]
                                                    "
                                                >
                                                    {
                                                        service.count
                                                    }{" "}
                                                    đơn hoàn thành
                                                </p>

                                            </div>

                                        </div>

                                    )
                                )

                            )}

                        </div>

                    </div>

                </section>


                {/* =====================================================
                    RECENT COMPLETED BOOKINGS
                ===================================================== */}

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
                    <button
                        type="button"
                        onClick={() =>
                            setShowRecentCompleted(
                                (prev) => !prev
                            )
                        }
                        className="
                            flex
                            w-full
                            items-center
                            justify-between
                            gap-3
                            bg-[#FAFCFD]
                            px-4
                            py-3
                            text-left
                            transition

                            hover:bg-[#F7FAFC]
                        "
                    >
                        <div className="min-w-0">
                            <h2
                                className="
                                    text-[13px]
                                    font-bold
                                    text-[#2F416D]
                                "
                            >
                                Đơn hoàn thành gần đây
                            </h2>

                            <p
                                className="
                                    mt-0.5
                                    text-[9.5px]
                                    text-[#6A8492]
                                "
                            >
                                Các đơn dịch vụ hoàn thành mới nhất.
                            </p>

                        </div>

                        <div
                            className="
                                flex
                                shrink-0
                                items-center
                                gap-2
                            "
                        >
                            <span
                                className="
                                    rounded-md
                                    bg-emerald-50
                                    px-2
                                    py-1
                                    text-[9px]
                                    font-medium
                                    text-emerald-600
                                "
                            >
                                {completedCount} đơn
                            </span>

                            <div
                                className="
                                    flex
                                    h-7
                                    w-7
                                    items-center
                                    justify-center
                                    rounded-lg
                                    border
                                    border-[#DCE6EC]
                                    bg-white
                                    text-[#587C8D]
                                "
                            >
                                {showRecentCompleted ? (
                                    <ChevronUp
                                        size={13}
                                    />
                                ) : (
                                    <ChevronDown
                                        size={13}
                                    />
                                )}
                            </div>
                        </div>
                    </button>

                    {showRecentCompleted && (
                        <div
                            className="
                                border-t
                                border-[#E7EEF3]
                            "
                        >
                            {recentCompletedBookings.length === 0 ? (

                                <div
                                    className="
                                        px-4
                                        py-8
                                        text-center
                                        text-[10px]
                                        text-[#8196A0]
                                    "
                                >
                                    Chưa có đơn hoàn thành.
                                </div>
                            ) : (
                                <div
                                    className="
                                        divide-y
                                        divide-[#EDF2F5]
                                    "
                                >
                                    {recentCompletedBookings.map(
                                        (
                                            booking,
                                            index
                                        ) => (

                                            <div
                                                key={
                                                    booking.bookingId ??
                                                    `${booking.serviceName}-${index}`
                                                }
                                                className="
                                                    flex
                                                    items-center
                                                    justify-between
                                                    gap-4
                                                    px-4
                                                    py-3
                                                "
                                            >
                                                <div
                                                    className="
                                                        flex
                                                        min-w-0
                                                        items-center
                                                        gap-3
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
                                                            bg-teal-50
                                                            text-teal-600
                                                        "
                                                    >
                                                        <ClipboardCheck
                                                            size={14}
                                                        />
                                                    </div>

                                                    <div className="min-w-0">
                                                        <p
                                                            className="
                                                                truncate
                                                                text-[10.5px]
                                                                font-semibold
                                                                text-[#2F416D]
                                                            "
                                                        >
                                                            {
                                                                booking.serviceName ||
                                                                booking.packageName ||
                                                                "Dịch vụ"
                                                            }
                                                        </p>

                                                        {booking.packageName && (
                                                            <p
                                                                className="
                                                                    mt-0.5
                                                                    truncate
                                                                    text-[9px]
                                                                    text-[#7A919C]
                                                                "
                                                            >
                                                                {
                                                                    booking.packageName
                                                                }
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>

                                                <div
                                                    className="
                                                        shrink-0
                                                        text-right
                                                    "
                                                >
                                                    <span
                                                        className="
                                                            inline-flex
                                                            rounded-md
                                                            bg-emerald-50
                                                            px-2
                                                            py-1
                                                            text-[8.5px]
                                                            font-semibold
                                                            text-emerald-600
                                                        "
                                                    >
                                                        Hoàn thành
                                                    </span>

                                                    <p
                                                        className="
                                                            mt-1
                                                            text-[8.5px]
                                                            text-[#8196A0]
                                                        "
                                                    >
                                                        {
                                                            formatDateTime(
                                                                booking.scheduledTime
                                                            )
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({
    icon: Icon,
    label,
    value,
    description,
    tone = "blue",
}) {

    const toneStyles = {

        blue:
            "bg-blue-50 text-blue-600",

        teal:
            "bg-teal-50 text-teal-600",

        amber:
            "bg-amber-50 text-amber-600",

        yellow:
            "bg-yellow-50 text-yellow-600",

    };


    return (

        <div
            className="
                rounded-[14px]
                border
                border-[#D9E6F2]
                bg-white
                p-3.5
                shadow-[0_1px_3px_rgba(47,65,109,0.04)]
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
                    className={`
                        flex
                        h-9
                        w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-[10px]

                        ${
                            toneStyles[tone] ??
                            toneStyles.blue
                        }
                    `}
                >

                    <Icon
                        size={15}
                        strokeWidth={1.8}
                    />

                </div>


                <div className="min-w-0">

                    <p
                        className="
                            text-[9.5px]
                            font-semibold
                            text-[#6A8492]
                        "
                    >
                        {label}
                    </p>


                    <p
                        className="
                            mt-0.5
                            text-[18px]
                            font-bold
                            leading-tight
                            text-[#2F416D]
                        "
                    >
                        {value}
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

        </div>

    );

}


// =====================================================
// FORMAT DATE TIME
// =====================================================

function formatDateTime(value) {

    if (!value) {
        return "—";
    }

    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "—";
    }


    return date.toLocaleString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        }
    );

}