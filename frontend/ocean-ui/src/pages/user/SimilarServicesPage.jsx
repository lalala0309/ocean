
import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    Link,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Loader2,
    RefreshCw,
    SearchX,
    LayoutGrid,
    House,
} from "lucide-react";

import {
    getSimilarServices,
} from "../../api/RecommendationApi";

import {
    getServiceById,
} from "../../api/ServiceApi";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import ServiceCard
    from "../../components/card/ServiceCard";

import {
    mapServicesToCardItems,
} from "../../components/service/SimilarServices";


// =====================================================
// CONFIGURATION
// =====================================================

const PAGE_SIZE = 20;

// Backend giới hạn tối đa 200 ứng viên AI.
const MAX_CANDIDATES = 200;

const MAX_PAGES = Math.ceil(
    MAX_CANDIDATES / PAGE_SIZE
);


// =====================================================
// REMOVE DUPLICATE SERVICES
// =====================================================

const uniqueServices = (items) => {

    const serviceMap = new Map();

    items.forEach((item) => {

        const key = String(item.serviceId);

        if (!serviceMap.has(key)) {

            serviceMap.set(key, item);
        }
    });

    return [...serviceMap.values()];
};


// =====================================================
// SIMILAR SERVICES PAGE
// =====================================================

export default function SimilarServicesPage() {

    const { id } = useParams();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] =
        useSearchParams();

    const serviceId = Number(id);


    // =================================================
    // PAGE PARAMETER
    // =================================================

    const rawPage = Number(
        searchParams.get("page") || 1
    );

    const page =

        Number.isSafeInteger(rawPage) &&
        rawPage > 0

            ? Math.min(
                rawPage - 1,
                MAX_PAGES - 1
            )

            : 0;


    // =================================================
    // SERVICE STATES
    // =================================================

    const [sourceService, setSourceService] =
        useState(null);

    const [services, setServices] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [hasMore, setHasMore] =
        useState(false);

    const [error, setError] =
        useState("");

    const [retryCount, setRetryCount] =
        useState(0);


    // =================================================
    // LOCATION STATES
    // =================================================

    const [provinceMap, setProvinceMap] =
        useState({});

    const [communeMap, setCommuneMap] =
        useState({});


    // =================================================
    // LOAD ORIGINAL SERVICE
    // =================================================

    useEffect(() => {

        if (
            !Number.isSafeInteger(serviceId) ||
            serviceId <= 0
        ) {

            setSourceService(null);

            return;
        }

        let active = true;

        setSourceService(null);

        getServiceById(serviceId)

            .then((data) => {

                if (!active) {
                    return;
                }

                setSourceService(data);
            })

            .catch((error) => {

                if (active) {

                    console.error(
                        "Load original service failed:",
                        error
                    );
                }
            });

        return () => {

            active = false;
        };

    }, [serviceId]);


    // =================================================
    // LOAD SIMILAR SERVICES
    // =================================================

    useEffect(() => {

        let active = true;

        const loadServices = async () => {

            setLoading(true);

            setError("");

            setServices([]);

            setHasMore(false);

            try {

                if (
                    !Number.isSafeInteger(serviceId) ||
                    serviceId <= 0
                ) {

                    throw new Error(
                        "Dịch vụ không hợp lệ."
                    );
                }

                const data =
                    await getSimilarServices(

                        serviceId,

                        page,

                        PAGE_SIZE
                    );

                if (!active) {
                    return;
                }

                const cardItems =
                    mapServicesToCardItems(data);

                const uniqueItems =
                    uniqueServices(cardItems);

                setServices(uniqueItems);

                setHasMore(

                    cardItems.length === PAGE_SIZE &&

                    page + 1 < MAX_PAGES
                );

                console.log(

                    "[SimilarServicesPage]",

                    {
                        serviceId,

                        page: page + 1,

                        count: uniqueItems.length,
                    }
                );

            } catch (error) {

                if (!active) {
                    return;
                }

                console.error(
                    "Load similar services failed:",
                    error
                );

                setServices([]);

                setHasMore(false);

                setError(

                    error?.response?.data?.message ||

                    error?.message ||

                    "Không thể tải danh sách dịch vụ tương tự."
                );

            } finally {

                if (active) {

                    setLoading(false);
                }
            }
        };

        void loadServices();

        return () => {

            active = false;
        };

    }, [
        serviceId,
        page,
        retryCount,
    ]);


    // =================================================
    // LOAD PROVINCES
    // =================================================

    useEffect(() => {

        let active = true;

        getAllProvinces()

            .then((data) => {

                if (!active) {
                    return;
                }

                const map = {};

                data.forEach((province) => {

                    map[province.code] =
                        province.name;
                });

                setProvinceMap(map);
            })

            .catch((error) => {

                if (active) {

                    console.error(
                        "Load provinces failed:",
                        error
                    );
                }
            });

        return () => {

            active = false;
        };

    }, []);


    // =================================================
    // COLLECT PROVINCE CODES
    // =================================================

    const provinceCodesKey = useMemo(() => {

        const provinceCodes = [

            ...new Set(

                services

                    .map(
                        (item) => item.provinceCode
                    )

                    .filter(Boolean)
            ),
        ];

        return JSON.stringify(

            provinceCodes.sort()
        );

    }, [services]);


    // =================================================
    // LOAD COMMUNES
    // =================================================

    useEffect(() => {

        let active = true;

        const provinceCodes =
            JSON.parse(provinceCodesKey);

        if (provinceCodes.length === 0) {
            return;
        }

        Promise.allSettled(

            provinceCodes.map(

                (code) =>
                    getCommunesByProvince(code)
            )

        )
            .then((results) => {

                if (!active) {
                    return;
                }

                const map = {};

                results

                    .filter(
                        (result) =>
                            result.status === "fulfilled"
                    )

                    .flatMap(
                        (result) => result.value
                    )

                    .forEach((commune) => {

                        map[commune.code] =
                            commune.name;
                    });

                setCommuneMap((previous) => ({

                    ...previous,

                    ...map,
                }));
            });

        return () => {

            active = false;
        };

    }, [provinceCodesKey]);


    // =================================================
    // BUILD DISPLAY SERVICES
    // =================================================

    const displayServices = useMemo(() => {

        return services.map((service) => ({

            ...service,

            location: [

                communeMap[
                    service.communeCode
                ],

                provinceMap[
                    service.provinceCode
                ],

            ]
                .filter(Boolean)
                .join(", ") ||

                service.addressText ||

                "Đang cập nhật vị trí",
        }));

    }, [
        services,
        provinceMap,
        communeMap,
    ]);


    // =================================================
    // SOURCE SERVICE NAME
    // =================================================

    const sourceServiceName =

        sourceService?.serviceName ||

        sourceService?.name ||

        null;


    // =================================================
    // CHANGE PAGE
    // =================================================

    const handleChangePage = (targetPage) => {

        if (
            targetPage < 0 ||
            targetPage >= MAX_PAGES ||
            loading ||
            targetPage === page
        ) {
            return;
        }

        if (
            targetPage > page &&
            !hasMore
        ) {
            return;
        }
        setSearchParams(
            {
                page: String(targetPage + 1),
            },
            {
                replace: true,
            }
        );

        window.scrollTo({

            top: 0,

            behavior: "smooth",
        });
    };


    // =================================================
    // RETRY REQUEST
    // =================================================

    const handleRetry = () => {

        setRetryCount(
            (previous) => previous + 1
        );
    };


    // =================================================
    // SHARED BUTTON STYLE
    // =================================================

    const paginationButtonClassName = `
        inline-flex
        items-center justify-center
        gap-2
        h-10 px-3 sm:px-4
        rounded-lg
        border border-[#CBD9E6]
        bg-white
        text-sm font-medium
        text-[#2F416D]
        transition-all duration-200
        hover:bg-[#EAF1F5]
        hover:border-[#587C8D]
        disabled:opacity-40
        disabled:cursor-not-allowed
        disabled:hover:bg-white
        disabled:hover:border-[#CBD9E6]
    `;


    // =================================================
    // RENDER
    // =================================================
    return (
        <main className="
            min-h-screen
            bg-[#F5F6F7]
            text-[#2F416D]
            pb-10
        ">

            <div className="
                mx-auto
                w-full max-w-[1500px]
                px-4 sm:px-6 xl:px-16
                py-5 sm:py-6
            ">


                {/* ========================================= */}
                {/* BREADCRUMB                                */}
                {/* ========================================= */}

                <nav
                    aria-label="Đường dẫn điều hướng"
                    className="
                        mb-4 flex flex-wrap
                        items-center gap-2
                        text-xs sm:text-sm
                        text-[#587C8D]
                    "
                >

                    <Link
                        to="/user"
                        className="
                            inline-flex items-center gap-1.5
                            hover:text-[#2F416D]
                            transition-colors
                        "
                    >
                        <House size={15} />

                        Trang chủ
                    </Link>

                    <ChevronRight
                        size={13}
                        className="text-[#A7B8C5]"
                    />

                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="
                            hover:text-[#2F416D]
                            transition-colors
                        "
                    >
                        Chi tiết dịch vụ
                    </button>

                    <ChevronRight
                        size={13}
                        className="text-[#A7B8C5]"
                    />

                    <span className="font-semibold text-[#2F416D]">
                        Dịch vụ tương tự
                    </span>

                </nav>


                {/* ========================================= */}
                {/* NÚT QUAY LẠI                              */}
                {/* ========================================= */}

                <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="
                        group mb-4
                        inline-flex items-center gap-2
                        rounded-lg
                        px-1 py-1.5
                        text-sm font-semibold
                        text-[#587C8D]
                        hover:text-[#2F416D]
                        transition-colors
                    "
                >
                    <ArrowLeft
                        size={18}
                        className="
                            transition-transform
                            group-hover:-translate-x-0.5
                        "
                    />

                    Quay lại chi tiết dịch vụ
                </button>


                {/* ========================================= */}
                {/* TIÊU ĐỀ TRANG                             */}
                {/* ========================================= */}

                <section className="
                    relative overflow-hidden
                    rounded-xl
                    border border-[#CBD9E6]
                    bg-gradient-to-r
                    from-[#DCE8F0]
                    via-[#E8F0F5]
                    to-[#F2F6F9]
                    px-5 py-6
                    sm:px-7 sm:py-7
                    mb-5
                ">

                    {/* HỌA TIẾT NỀN */}

                    <div
                        aria-hidden="true"
                        className="
                            pointer-events-none
                            absolute -right-12 -top-24
                            h-64 w-64
                            rounded-full
                            border-[30px]
                            border-white/40
                        "
                    />

                    <div
                        aria-hidden="true"
                        className="
                            pointer-events-none
                            absolute right-24 -bottom-24
                            h-48 w-48
                            rounded-full
                            border-[22px]
                            border-white/30
                        "
                    />


                    <div className="
                        relative z-10
                        flex items-center gap-4
                    ">

                        <div className="
                            flex h-12 w-12
                            sm:h-14 sm:w-14
                            shrink-0
                            items-center justify-center
                            rounded-xl
                            border border-white/70
                            bg-white/85
                            text-[#2F416D]
                            shadow-sm
                        ">

                            <LayoutGrid
                                size={26}
                                strokeWidth={1.8}
                            />

                        </div>

                        <div className="min-w-0">

                            <h1 className="
                                text-[22px]
                                sm:text-[27px]
                                font-bold
                                tracking-tight
                                leading-tight
                                text-[#2F416D]
                            ">
                                Dịch vụ tương tự
                            </h1>

                            <p className="
                                mt-1.5
                                text-xs sm:text-sm
                                leading-relaxed
                                text-[#587C8D]
                            ">

                                {sourceServiceName ? (

                                    <>
                                        Khám phá các dịch vụ tương tự với{" "}

                                        <span className="
                                            font-semibold
                                            text-[#2F416D]
                                        ">
                                            {sourceServiceName}
                                        </span>
                                    </>

                                ) : (

                                    "Khám phá thêm những dịch vụ phù hợp với nhu cầu của bạn."

                                )}

                            </p>

                        </div>

                    </div>

                </section>


                {/* ========================================= */}
                {/* KHUNG DANH SÁCH DỊCH VỤ                   */}
                {/* ========================================= */}

                <section
                    aria-busy={loading}
                    className="
                        min-w-0
                        rounded-xl
                        border border-[#DDE5EC]
                        bg-white
                        p-3 sm:p-5 lg:p-6
                    "
                >


                    {/* ===================================== */}
                    {/* THANH THÔNG TIN                       */}
                    {/* ===================================== */}

                    <div className="
                        mb-5 flex flex-wrap
                        items-center justify-between
                        gap-3
                        border-b border-[#E5EBF0]
                        pb-4
                    ">

                        <div className="
                            flex items-center gap-2.5
                        ">

                            <span className="
                                h-5 w-[4px]
                                rounded-full
                                bg-[#587C8D]
                            " />

                            <div>

                                <h2 className="
                                    text-sm sm:text-base
                                    font-bold
                                    text-[#2F416D]
                                ">
                                    Danh sách dịch vụ
                                </h2>

                                <p className="
                                    mt-1
                                    text-xs text-[#587C8D]
                                ">
                                    {loading

                                        ? "Đang tải kết quả..."

                                        : error

                                            ? "Không thể tải kết quả"

                                            : `Hiển thị ${displayServices.length} dịch vụ`

                                    }
                                </p>

                            </div>

                        </div>

                        <span className="
                            inline-flex items-center
                            rounded-md
                            border border-[#DDE5EC]
                            bg-[#F7F9FB]
                            px-3 py-1.5
                            text-xs font-medium
                            text-[#587C8D]
                        ">
                            Trang {page + 1}
                        </span>

                    </div>


                    {/* ===================================== */}
                    {/* SKELETON LOADING                      */}
                    {/* ===================================== */}

                    {loading && (

                        <>

                            <div className="
                                grid grid-cols-2
                                sm:grid-cols-3
                                lg:grid-cols-4
                                xl:grid-cols-5
                                gap-3
                            ">

                                {Array.from({
                                    length: 10,
                                }).map((_, index) => (

                                    <div
                                        key={index}
                                        className="
                                            overflow-hidden
                                            rounded-lg
                                            border border-[#DDE5EC]
                                            bg-white
                                            animate-pulse
                                        "
                                    >

                                        <div className="
                                            aspect-[4/3]
                                            bg-[#E7EDF2]
                                        " />

                                        <div className="space-y-3 p-3">

                                            <div className="
                                                h-4 w-4/5
                                                rounded
                                                bg-[#E7EDF2]
                                            " />

                                            <div className="
                                                h-3 w-3/5
                                                rounded
                                                bg-[#E7EDF2]
                                            " />

                                            <div className="
                                                h-3 w-2/5
                                                rounded
                                                bg-[#E7EDF2]
                                            " />

                                            <div className="
                                                flex items-center
                                                justify-between
                                                gap-2 pt-4
                                            ">

                                                <div className="
                                                    h-4 w-2/5
                                                    rounded
                                                    bg-[#E7EDF2]
                                                " />

                                                <div className="
                                                    h-9 w-2/5
                                                    rounded-md
                                                    bg-[#E7EDF2]
                                                " />

                                            </div>

                                        </div>

                                    </div>

                                ))}

                            </div>

                            <div
                                role="status"
                                className="
                                    flex items-center
                                    justify-center
                                    gap-2
                                    pt-6 pb-2
                                    text-xs sm:text-sm
                                    text-[#587C8D]
                                "
                            >

                                <Loader2
                                    size={17}
                                    className="animate-spin"
                                />

                                Đang tìm dịch vụ phù hợp...

                            </div>

                        </>

                    )}


                    {/* ===================================== */}
                    {/* ERROR STATE                           */}
                    {/* ===================================== */}

                    {!loading && error && (

                        <div className="
                            flex flex-col
                            items-center justify-center
                            rounded-lg
                            bg-[#F7F9FB]
                            border border-dashed border-[#CBD9E6]
                            px-5 py-14
                            text-center
                        ">

                            <div className="
                                mb-4
                                flex h-14 w-14
                                items-center justify-center
                                rounded-full
                                bg-white
                                border border-[#DDE5EC]
                                text-[#587C8D]
                            ">

                                <RefreshCw
                                    size={24}
                                    strokeWidth={1.8}
                                />

                            </div>

                            <h3 className="
                                text-base font-bold
                                text-[#2F416D]
                            ">
                                Không thể tải dịch vụ tương tự
                            </h3>

                            <p className="
                                mt-2 max-w-md
                                text-sm text-[#587C8D]
                            ">
                                Vui lòng thử lại để tiếp tục
                                khám phá dịch vụ.
                            </p>

                            <button
                                type="button"
                                onClick={handleRetry}
                                className="
                                    mt-5 inline-flex
                                    items-center gap-2
                                    rounded-lg
                                    bg-[#2F416D]
                                    px-5 py-2.5
                                    text-sm font-semibold
                                    text-white
                                    hover:bg-[#253654]
                                    transition-colors
                                "
                            >

                                <RefreshCw size={15} />

                                Thử lại

                            </button>

                        </div>

                    )}


                    {/* ===================================== */}
                    {/* EMPTY STATE                           */}
                    {/* ===================================== */}

                    {!loading &&
                        !error &&
                        displayServices.length === 0 && (

                            <div className="
                                flex flex-col
                                items-center justify-center
                                rounded-lg
                                bg-[#F7F9FB]
                                border border-dashed border-[#CBD9E6]
                                px-5 py-14
                                text-center
                            ">

                                <div className="
                                    flex h-16 w-16
                                    items-center justify-center
                                    rounded-full
                                    bg-[#E7EFF5]
                                    text-[#587C8D]
                                    mb-4
                                ">

                                    <SearchX
                                        size={29}
                                        strokeWidth={1.7}
                                    />

                                </div>

                                <h3 className="
                                    text-base
                                    font-bold
                                    text-[#2F416D]
                                ">
                                    {page === 0
                                        ? "Chưa có dịch vụ tương tự"
                                        : "Không còn dịch vụ ở trang này"}
                                </h3>

                                <p className="
                                    mt-2
                                    text-sm text-[#587C8D]
                                ">
                                    {page === 0
                                        ? "Bạn có thể khám phá thêm những dịch vụ khác trên Ocean."
                                        : "Hãy quay lại trang trước để tiếp tục xem."}
                                </p>

                                {page === 0 ? (

                                    <Link
                                        to="/user"
                                        className="
                                            mt-5
                                            inline-flex
                                            items-center gap-2
                                            rounded-lg
                                            bg-[#2F416D]
                                            px-5 py-2.5
                                            text-sm font-semibold
                                            text-white
                                            hover:bg-[#253654]
                                            transition-colors
                                        "
                                    >
                                        <House size={16} />

                                        Khám phá dịch vụ
                                    </Link>

                                ) : (

                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleChangePage(page - 1)
                                        }
                                        className="
                                            mt-5
                                            rounded-lg
                                            border border-[#CBD9E6]
                                            bg-white
                                            px-5 py-2.5
                                            text-sm font-semibold
                                            text-[#2F416D]
                                            hover:bg-[#EAF1F5]
                                            transition-colors
                                        "
                                    >
                                        Về trang trước
                                    </button>

                                )}

                            </div>

                        )}


                    {/* ===================================== */}
                    {/* DANH SÁCH SERVICE CARD                */}
                    {/* ===================================== */}

                    {!loading &&
                        !error &&
                        displayServices.length > 0 && (

                            <div className="
                                grid grid-cols-2
                                sm:grid-cols-3
                                lg:grid-cols-4
                                xl:grid-cols-5
                                gap-3
                                items-stretch
                            ">

                                {displayServices.map((item) => (

                                    <div
                                        key={item.serviceId}
                                        className="
                                            flex min-w-0
                                            [&>*]:w-full
                                        "
                                    >
                                        <ServiceCard item={item} />
                                    </div>

                                ))}

                            </div>

                        )}


                    {/* ===================================== */}
                    {/* PHÂN TRANG                            */}
                    {/* ===================================== */}

                    {!loading &&
                        !error &&
                        (page > 0 || hasMore) && (

                            <div className="
                                mt-6
                                flex flex-col
                                items-center
                                border-t border-[#E5EBF0]
                                pt-5
                                gap-3
                            ">

                                <div className="
                                    flex items-center
                                    justify-center
                                    gap-2 sm:gap-3
                                ">

                                    <button
                                        type="button"
                                        disabled={page === 0}
                                        onClick={() =>
                                            handleChangePage(page - 1)
                                        }
                                        className={
                                            paginationButtonClassName
                                        }
                                    >

                                        <ChevronLeft size={17} />

                                        <span>Trang trước</span>

                                    </button>


                                    <div
                                        aria-current="page"
                                        className="
                                            flex h-10 min-w-10
                                            items-center justify-center
                                            rounded-lg
                                            bg-[#2F416D]
                                            px-3
                                            text-sm font-bold
                                            text-white
                                        "
                                    >
                                        {page + 1}
                                    </div>


                                    <button
                                        type="button"
                                        disabled={!hasMore}
                                        onClick={() =>
                                            handleChangePage(page + 1)
                                        }
                                        className={
                                            paginationButtonClassName
                                        }
                                    >

                                        <span>Trang sau</span>

                                        <ChevronRight size={17} />

                                    </button>

                                </div>

                                <p className="
                                    text-xs text-[#587C8D]
                                ">
                                    Tối đa {PAGE_SIZE} dịch vụ mỗi trang
                                </p>

                            </div>

                        )}

                </section>

            </div>

        </main>
    );

}
