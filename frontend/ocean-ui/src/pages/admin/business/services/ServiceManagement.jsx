import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    RefreshCcw,
} from "lucide-react";

import {
    useNavigate,
    useNavigationType,
} from "react-router-dom";

import {
    getAdminServiceBusinessCategories,
    getAdminServiceCommunes,
    getAdminServiceProvinces,
    getAdminServices,
} from "../../../../api/admin/AdminServiceApi";

import AdminServiceFilterBar from "../../../../components/admin/business/services/AdminServiceFilterBar";

import AdminServiceGrid from "../../../../components/admin/business/services/AdminServiceGrid";


const PAGE_SIZE = 10;


const EMPTY_FILTERS = {
    parentCategoryId: "",
    minRating: "",
    minPrice: "",
    maxPrice: "",
    provinceCode: "",
    communeCode: "",
};


const EMPTY_APPLIED_QUERY = {
    keyword: "",

    ...EMPTY_FILTERS,

    parentCategoryName: "",
    provinceName: "",
    communeName: "",
};


/*
 * Ghi chú
 * Cache này tồn tại trong lúc ứng dụng vẫn đang chạy.
 * Nó chỉ phục vụ việc quay lại từ trang chi tiết dịch vụ.
 */
let serviceListCache =
    null;


/*
 * Ghi chú
 * Cờ này cho biết người dùng vừa mở trang chi tiết
 * từ trang danh sách dịch vụ.
 */
let shouldRestoreServiceList =
    false;


/*
 * Ghi chú
 * Ghép dữ liệu các trang đã tải
 * và loại bỏ service bị trùng.
 */
const appendUniqueServices =
    (
        current,
        incoming
    ) => {
        const map =
            new Map();


        current.forEach(
            (
                item
            ) => {
                map.set(
                    item.serviceId,
                    item
                );
            }
        );


        incoming.forEach(
            (
                item
            ) => {
                map.set(
                    item.serviceId,
                    item
                );
            }
        );


        return Array.from(
            map.values()
        );
    };


/*
 * Ghi chú
 * Chỉ lấy các giá trị filter cần hiển thị trên form.
 */
const pickFilterValues =
    (
        source
    ) => ({
        parentCategoryId:
            source.parentCategoryId ??
            "",

        minRating:
            source.minRating ??
            "",

        minPrice:
            source.minPrice ??
            "",

        maxPrice:
            source.maxPrice ??
            "",

        provinceCode:
            source.provinceCode ??
            "",

        communeCode:
            source.communeCode ??
            "",
    });


/*
 * Ghi chú
 * Card trắng được dùng khi trang đang lấy
 * một bộ dữ liệu mới từ backend.
 */
const ServiceLoadingCards =
    () => {
        return (
            <div
                className="
                    grid
                    grid-cols-1
                    gap-3
                    sm:grid-cols-2
                    md:grid-cols-3
                    lg:grid-cols-4
                    xl:grid-cols-5
                "
            >
                {Array.from({
                    length:
                        PAGE_SIZE,
                }).map(
                    (
                        value,
                        index
                    ) => (
                        <div
                            key={
                                index
                            }
                            className="
                                min-h-[250px]
                                overflow-hidden
                                rounded-lg
                                border
                                border-[#E2E8F0]
                                bg-white
                                shadow-sm
                            "
                        >
                            <div
                                className="
                                    h-[135px]
                                    w-full
                                    bg-white
                                "
                            />

                            <div
                                className="
                                    min-h-[115px]
                                    bg-white
                                    p-3
                                "
                            />
                        </div>
                    )
                )}
            </div>
        );
    };


const ServiceManagement =
    () => {

        const navigate =
            useNavigate();


        const navigationType =
            useNavigationType();


        /*
         * Ghi chú
         * Chỉ dùng cache khi trình duyệt thực hiện thao tác quay lại
         * và trước đó trang chi tiết được mở từ danh sách này.
         */
        const restoredCache =
            useMemo(
                () => {

                    if (
                        navigationType !==
                        "POP"
                    ) {
                        return null;
                    }


                    if (
                        !shouldRestoreServiceList
                    ) {
                        return null;
                    }


                    if (
                        !serviceListCache
                    ) {
                        return null;
                    }


                    return serviceListCache;
                },
                [
                    navigationType,
                ]
            );


        const isRestored =
            Boolean(
                restoredCache
            );


        const scrollRef =
            useRef(null);


        const loadMoreRef =
            useRef(null);


        const activeQueryRef =
            useRef("");


        const loadMoreLockRef =
            useRef(false);


        /*
         * Ghi chú
         * Khi vừa quay lại trang danh sách
         * không tự tải trang tiếp theo.
         */
        const suppressLoadMoreRef =
            useRef(
                isRestored
            );


        /*
         * Ghi chú
         * Dùng để bỏ lần tải phường xã đầu tiên
         * nếu dữ liệu đã có sẵn trong cache.
         */
        const skipInitialCommuneLoadRef =
            useRef(
                isRestored
            );


        /*
         * Ghi chú
         * Dùng để phân biệt lần mount đầu tiên
         * với các lần query thay đổi sau đó.
         */
        const firstQueryEffectRef =
            useRef(true);


        const scrollTopRef =
            useRef(
                Number(
                    restoredCache
                        ?.scrollTop ??
                    0
                )
            );


        const [
            keywordInput,
            setKeywordInput,
        ] = useState(
            restoredCache
                ?.keywordInput ??
            ""
        );


        const [
            draftFilters,
            setDraftFilters,
        ] = useState(
            restoredCache
                ?.draftFilters ??
            {
                ...EMPTY_FILTERS,
            }
        );


        const [
            appliedQuery,
            setAppliedQuery,
        ] = useState(
            restoredCache
                ?.appliedQuery ??
            {
                ...EMPTY_APPLIED_QUERY,
            }
        );


        const [
            businessCategories,
            setBusinessCategories,
        ] = useState(
            restoredCache
                ?.businessCategories ??
            []
        );


        const [
            provinces,
            setProvinces,
        ] = useState(
            restoredCache
                ?.provinces ??
            []
        );


        const [
            communes,
            setCommunes,
        ] = useState(
            restoredCache
                ?.communes ??
            []
        );


        const [
            loadingProvinces,
            setLoadingProvinces,
        ] = useState(
            !isRestored
        );


        const [
            loadingCommunes,
            setLoadingCommunes,
        ] = useState(false);


        const [
            services,
            setServices,
        ] = useState(
            Array.isArray(
                restoredCache
                    ?.services
            )
                ? restoredCache.services
                : []
        );


        const [
            page,
            setPage,
        ] = useState(
            Number(
                restoredCache
                    ?.page ??
                0
            )
        );


        const [
            total,
            setTotal,
        ] = useState(
            Number(
                restoredCache
                    ?.total ??
                0
            )
        );


        const [
            hasMore,
            setHasMore,
        ] = useState(
            Boolean(
                restoredCache
                    ?.hasMore
            )
        );


        const [
            loadingInitial,
            setLoadingInitial,
        ] = useState(
            !isRestored
        );


        const [
            loadingMore,
            setLoadingMore,
        ] = useState(false);


        const [
            error,
            setError,
        ] = useState(
            restoredCache
                ?.error ??
            ""
        );


        /*
         * Ghi chú
         * Khi quay lại từ detail
         * vị trí scroll được đặt trước khi trình duyệt vẽ trang.
         */
        useLayoutEffect(
            () => {

                if (
                    !isRestored
                ) {
                    return;
                }


                if (
                    scrollRef.current
                ) {
                    scrollRef.current.scrollTop =
                        Number(
                            restoredCache
                                ?.scrollTop ??
                            0
                        );
                }


                scrollTopRef.current =
                    Number(
                        restoredCache
                            ?.scrollTop ??
                        0
                    );


                shouldRestoreServiceList =
                    false;
            },
            [
                isRestored,
                restoredCache,
            ]
        );


        /*
         * Ghi chú
         * Tải danh mục kinh doanh và tỉnh thành.
         * Nếu vừa quay lại và cache đã có dữ liệu
         * thì không gọi API này lần nữa.
         */
        useEffect(
            () => {

                if (
                    isRestored &&
                    businessCategories.length >
                    0 &&
                    provinces.length >
                    0
                ) {
                    setLoadingProvinces(
                        false
                    );

                    return undefined;
                }


                const controller =
                    new AbortController();


                const loadFilterData =
                    async () => {

                        try {
                            setLoadingProvinces(
                                true
                            );


                            const [
                                categories,
                                provinceData,
                            ] =
                                await Promise.all(
                                    [
                                        getAdminServiceBusinessCategories(
                                            {
                                                signal:
                                                    controller.signal,
                                            }
                                        ),

                                        getAdminServiceProvinces(
                                            {
                                                signal:
                                                    controller.signal,
                                            }
                                        ),
                                    ]
                                );


                            setBusinessCategories(
                                categories ??
                                []
                            );


                            setProvinces(
                                provinceData ??
                                []
                            );

                        } catch (
                        loadError
                        ) {

                            if (
                                loadError?.name ===
                                "AbortError" ||
                                loadError?.code ===
                                "ERR_CANCELED"
                            ) {
                                return;
                            }


                            console.error(
                                "LOAD SERVICE FILTER DATA ERROR:",
                                loadError
                            );

                        } finally {

                            if (
                                !controller
                                    .signal
                                    .aborted
                            ) {
                                setLoadingProvinces(
                                    false
                                );
                            }
                        }
                    };


                void loadFilterData();


                return () => {
                    controller.abort();
                };
            },
            [
                isRestored,
            ]
        );


        /*
         * Ghi chú
         * Khi tỉnh thành thay đổi
         * danh sách phường xã được lấy lại.
         */
        useEffect(
            () => {

                if (
                    skipInitialCommuneLoadRef
                        .current
                ) {
                    skipInitialCommuneLoadRef.current =
                        false;

                    return undefined;
                }


                const provinceCode =
                    draftFilters
                        .provinceCode;


                if (
                    !provinceCode
                ) {
                    setCommunes([]);

                    setLoadingCommunes(
                        false
                    );

                    return undefined;
                }


                const controller =
                    new AbortController();


                const loadCommunes =
                    async () => {

                        try {
                            setLoadingCommunes(
                                true
                            );


                            const data =
                                await getAdminServiceCommunes(
                                    provinceCode,
                                    {
                                        signal:
                                            controller.signal,
                                    }
                                );


                            setCommunes(
                                data ??
                                []
                            );

                        } catch (
                        loadError
                        ) {

                            if (
                                loadError?.name ===
                                "AbortError" ||
                                loadError?.code ===
                                "ERR_CANCELED"
                            ) {
                                return;
                            }


                            console.error(
                                "LOAD COMMUNES ERROR:",
                                loadError
                            );


                            setCommunes([]);

                        } finally {

                            if (
                                !controller
                                    .signal
                                    .aborted
                            ) {
                                setLoadingCommunes(
                                    false
                                );
                            }
                        }
                    };


                void loadCommunes();


                return () => {
                    controller.abort();
                };
            },
            [
                draftFilters
                    .provinceCode,
            ]
        );


        const queryKey =
            useMemo(
                () =>
                    JSON.stringify({
                        keyword:
                            appliedQuery
                                .keyword,

                        parentCategoryId:
                            appliedQuery
                                .parentCategoryId,

                        minRating:
                            appliedQuery
                                .minRating,

                        minPrice:
                            appliedQuery
                                .minPrice,

                        maxPrice:
                            appliedQuery
                                .maxPrice,

                        provinceCode:
                            appliedQuery
                                .provinceCode,

                        communeCode:
                            appliedQuery
                                .communeCode,
                    }),
                [
                    appliedQuery,
                ]
            );


        /*
         * Ghi chú
         * Hàm này chỉ tải lại trang đầu tiên
         * khi thật sự cần lấy dữ liệu mới.
         */
        const loadFirstPage =
            useCallback(
                async ({
                    signal,
                } = {}) => {

                    activeQueryRef.current =
                        queryKey;


                    loadMoreLockRef.current =
                        false;


                    suppressLoadMoreRef.current =
                        false;


                    setLoadingInitial(
                        true
                    );


                    setLoadingMore(
                        false
                    );


                    setError("");


                    setServices([]);


                    setPage(0);


                    setHasMore(false);


                    try {
                        const response =
                            await getAdminServices(
                                {
                                    keyword:
                                        appliedQuery
                                            .keyword,

                                    parentCategoryId:
                                        appliedQuery
                                            .parentCategoryId,

                                    minRating:
                                        appliedQuery
                                            .minRating,

                                    minPrice:
                                        appliedQuery
                                            .minPrice,

                                    maxPrice:
                                        appliedQuery
                                            .maxPrice,

                                    provinceCode:
                                        appliedQuery
                                            .provinceCode,

                                    communeCode:
                                        appliedQuery
                                            .communeCode,

                                    page: 0,

                                    size:
                                        PAGE_SIZE,

                                    signal,
                                }
                            );


                        if (
                            activeQueryRef.current !==
                            queryKey
                        ) {
                            return;
                        }


                        const content =
                            response?.content ??
                            [];


                        setServices(
                            content
                        );


                        setPage(
                            response?.number ??
                            0
                        );


                        setTotal(
                            response
                                ?.totalElements ??
                            0
                        );


                        setHasMore(
                            !response?.last
                        );


                        scrollTopRef.current =
                            0;


                        if (
                            scrollRef.current
                        ) {
                            scrollRef.current.scrollTop =
                                0;
                        }

                    } catch (
                    loadError
                    ) {

                        if (
                            loadError?.name ===
                            "AbortError" ||
                            loadError?.code ===
                            "ERR_CANCELED"
                        ) {
                            return;
                        }


                        console.error(
                            "LOAD ADMIN SERVICES ERROR:",
                            loadError
                        );


                        if (
                            activeQueryRef.current ===
                            queryKey
                        ) {
                            setError(
                                loadError
                                    ?.response
                                    ?.data
                                    ?.message ||
                                loadError
                                    ?.message ||
                                "Không thể tải danh sách dịch vụ."
                            );


                            setTotal(
                                0
                            );
                        }

                    } finally {

                        if (
                            activeQueryRef.current ===
                            queryKey &&
                            !signal?.aborted
                        ) {
                            setLoadingInitial(
                                false
                            );
                        }
                    }
                },
                [
                    appliedQuery,
                    queryKey,
                ]
            );


        /*
         * Ghi chú
         * Lần đầu vào trang bình thường sẽ gọi backend.
         * Khi quay lại từ detail sẽ dùng dữ liệu đang có trong cache.
         * Khi query thay đổi thì backend được gọi lại như cũ.
         */
        useEffect(
            () => {

                if (
                    firstQueryEffectRef
                        .current
                ) {
                    firstQueryEffectRef.current =
                        false;


                    activeQueryRef.current =
                        queryKey;


                    if (
                        isRestored
                    ) {
                        setLoadingInitial(
                            false
                        );

                        return undefined;
                    }
                }


                const controller =
                    new AbortController();


                void loadFirstPage({
                    signal:
                        controller.signal,
                });


                return () => {
                    controller.abort();
                };
            },
            [
                queryKey,
                loadFirstPage,
                isRestored,
            ]
        );


        /*
         * Ghi chú
         * Hàm này giữ nguyên logic tải thêm của trang hiện tại.
         */
        const loadNextPage =
            useCallback(
                async () => {

                    if (
                        suppressLoadMoreRef
                            .current ||
                        loadingInitial ||
                        loadingMore ||
                        !hasMore ||
                        loadMoreLockRef
                            .current
                    ) {
                        return;
                    }


                    const requestQueryKey =
                        activeQueryRef
                            .current;


                    const nextPage =
                        page + 1;


                    loadMoreLockRef.current =
                        true;


                    setLoadingMore(
                        true
                    );


                    try {
                        const response =
                            await getAdminServices(
                                {
                                    keyword:
                                        appliedQuery
                                            .keyword,

                                    parentCategoryId:
                                        appliedQuery
                                            .parentCategoryId,

                                    minRating:
                                        appliedQuery
                                            .minRating,

                                    minPrice:
                                        appliedQuery
                                            .minPrice,

                                    maxPrice:
                                        appliedQuery
                                            .maxPrice,

                                    provinceCode:
                                        appliedQuery
                                            .provinceCode,

                                    communeCode:
                                        appliedQuery
                                            .communeCode,

                                    page:
                                        nextPage,

                                    size:
                                        PAGE_SIZE,
                                }
                            );


                        if (
                            activeQueryRef.current !==
                            requestQueryKey
                        ) {
                            return;
                        }


                        setServices(
                            (
                                current
                            ) =>
                                appendUniqueServices(
                                    current,
                                    response?.content ??
                                    []
                                )
                        );


                        setPage(
                            response?.number ??
                            nextPage
                        );


                        setTotal(
                            (
                                current
                            ) =>
                                response
                                    ?.totalElements ??
                                current
                        );


                        setHasMore(
                            !response?.last
                        );

                    } catch (
                    loadError
                    ) {

                        console.error(
                            "LOAD MORE ADMIN SERVICES ERROR:",
                            loadError
                        );

                    } finally {

                        loadMoreLockRef.current =
                            false;


                        if (
                            activeQueryRef.current ===
                            requestQueryKey
                        ) {
                            setLoadingMore(
                                false
                            );
                        }
                    }
                },
                [
                    loadingInitial,
                    loadingMore,
                    hasMore,
                    page,
                    appliedQuery,
                ]
            );


        /*
         * Ghi chú
         * Theo dõi cuối danh sách để tải thêm dữ liệu.
         */
        useEffect(
            () => {

                const sentinel =
                    loadMoreRef.current;


                const root =
                    scrollRef.current;


                if (
                    !sentinel ||
                    !root
                ) {
                    return undefined;
                }


                const observer =
                    new IntersectionObserver(
                        (
                            entries
                        ) => {

                            if (
                                entries[0]
                                    ?.isIntersecting
                            ) {
                                void loadNextPage();
                            }
                        },
                        {
                            root,

                            rootMargin:
                                "120px 0px",

                            threshold:
                                0.01,
                        }
                    );


                observer.observe(
                    sentinel
                );


                return () => {
                    observer.disconnect();
                };
            },
            [
                loadNextPage,
            ]
        );


        /*
         * Ghi chú
         * Chỉ ghi nhớ vị trí hiện tại của vùng danh sách.
         */
        const handleScroll =
            useCallback(
                () => {

                    scrollTopRef.current =
                        scrollRef.current
                            ?.scrollTop ??
                        0;
                },
                []
            );


        /*
         * Ghi chú
         * Sau khi người dùng tự cuộn
         * infinite scroll được phép hoạt động trở lại.
         */
        const handleUserScroll =
            useCallback(
                () => {

                    suppressLoadMoreRef.current =
                        false;
                },
                []
            );


        const updateDraftFilters =
            useCallback(
                (
                    patch
                ) => {

                    setDraftFilters(
                        (
                            current
                        ) => ({
                            ...current,
                            ...patch,
                        })
                    );
                },
                []
            );


        /*
         * Ghi chú
         * Khi đổi tỉnh
         * phường xã đang chọn được xóa.
         */
        const handleProvinceChange =
            useCallback(
                (
                    provinceCode
                ) => {

                    setDraftFilters(
                        (
                            current
                        ) => ({
                            ...current,

                            provinceCode,

                            communeCode:
                                "",
                        })
                    );


                    setCommunes([]);
                },
                []
            );


        /*
         * Ghi chú
         * Tạo query hoàn chỉnh từ dữ liệu filter hiện tại.
         */
        const buildAppliedQuery =
            useCallback(
                () => {

                    const business =
                        businessCategories.find(
                            (
                                item
                            ) =>
                                String(
                                    item.categoryId
                                ) ===
                                String(
                                    draftFilters
                                        .parentCategoryId
                                )
                        );


                    const province =
                        provinces.find(
                            (
                                item
                            ) =>
                                String(
                                    item.code
                                ) ===
                                String(
                                    draftFilters
                                        .provinceCode
                                )
                        );


                    const commune =
                        communes.find(
                            (
                                item
                            ) =>
                                String(
                                    item.code
                                ) ===
                                String(
                                    draftFilters
                                        .communeCode
                                )
                        );


                    return {
                        keyword:
                            keywordInput
                                .trim(),

                        ...draftFilters,

                        parentCategoryName:
                            business?.name ??
                            "",

                        provinceName:
                            province?.name ??
                            "",

                        communeName:
                            commune?.name ??
                            "",
                    };
                },
                [
                    keywordInput,
                    draftFilters,
                    businessCategories,
                    provinces,
                    communes,
                ]
            );


        /*
         * Ghi chú
         * Áp dụng từ khóa tìm kiếm.
         */
        const handleSearch =
            useCallback(
                () => {

                    setAppliedQuery(
                        (
                            current
                        ) => ({
                            ...current,

                            keyword:
                                keywordInput
                                    .trim(),
                        })
                    );
                },
                [
                    keywordInput,
                ]
            );


        /*
         * Ghi chú
         * Áp dụng bộ lọc hiện tại.
         */
        const handleApplyFilters =
            useCallback(
                () => {

                    setAppliedQuery(
                        buildAppliedQuery()
                    );
                },
                [
                    buildAppliedQuery,
                ]
            );


        /*
         * Ghi chú
         * Phục hồi form filter về dữ liệu đang áp dụng.
         */
        const handleCancelFilters =
            useCallback(
                () => {

                    setDraftFilters(
                        pickFilterValues(
                            appliedQuery
                        )
                    );
                },
                [
                    appliedQuery,
                ]
            );


        /*
         * Ghi chú
         * Đặt lại filter.
         */
        const handleReset =
            useCallback(
                (
                    applyImmediately =
                        false
                ) => {

                    setDraftFilters({
                        ...EMPTY_FILTERS,
                    });


                    setCommunes([]);


                    if (
                        applyImmediately
                    ) {
                        setAppliedQuery(
                            (
                                current
                            ) => ({
                                ...EMPTY_APPLIED_QUERY,

                                keyword:
                                    current.keyword,
                            })
                        );
                    }
                },
                []
            );


        /*
         * Ghi chú
         * Xóa một filter đang áp dụng.
         */
        const handleRemoveAppliedFilter =
            useCallback(
                (
                    key
                ) => {

                    setAppliedQuery(
                        (
                            current
                        ) => {

                            const next = {
                                ...current,
                            };


                            if (
                                key ===
                                "business"
                            ) {
                                next.parentCategoryId =
                                    "";

                                next.parentCategoryName =
                                    "";
                            }


                            if (
                                key ===
                                "rating"
                            ) {
                                next.minRating =
                                    "";
                            }


                            if (
                                key ===
                                "price"
                            ) {
                                next.minPrice =
                                    "";

                                next.maxPrice =
                                    "";
                            }


                            if (
                                key ===
                                "location"
                            ) {
                                next.provinceCode =
                                    "";

                                next.communeCode =
                                    "";

                                next.provinceName =
                                    "";

                                next.communeName =
                                    "";
                            }


                            setDraftFilters(
                                pickFilterValues(
                                    next
                                )
                            );


                            if (
                                key ===
                                "location"
                            ) {
                                setCommunes(
                                    []
                                );
                            }


                            return next;
                        }
                    );
                },
                []
            );


        /*
         * Ghi chú
         * Nút làm mới luôn gọi backend lấy dữ liệu mới.
         */
        const handleRefresh =
            useCallback(
                () => {

                    const controller =
                        new AbortController();


                    void loadFirstPage({
                        signal:
                            controller.signal,
                    });
                },
                [
                    loadFirstPage,
                ]
            );


        /*
         * Ghi chú
         * Trước khi mở chi tiết
         * toàn bộ trạng thái danh sách hiện tại được giữ trong bộ nhớ.
         */
        const handleOpenService =
            useCallback(
                (
                    service
                ) => {

                    if (
                        !service
                            ?.serviceId
                    ) {
                        return;
                    }


                    const providerId =
                        service.providerId ??
                        service.provider
                            ?.profileId ??
                        service.providerProfileId ??
                        service.profileId ??
                        null;


                    if (
                        !providerId
                    ) {
                        console.warn(
                            "SERVICE PROVIDER ID NOT FOUND:",
                            service
                        );

                        return;
                    }


                    serviceListCache = {
                        keywordInput,

                        draftFilters,

                        appliedQuery,

                        businessCategories,

                        provinces,

                        communes,

                        services,

                        page,

                        total,

                        hasMore,

                        error,

                        scrollTop:
                            scrollRef.current
                                ?.scrollTop ??
                            scrollTopRef
                                .current ??
                            0,
                    };


                    shouldRestoreServiceList =
                        true;


                    navigate(
                        `/admin/business/providers/${providerId}/services/${service.serviceId}`,
                        {
                            state: {
                                service,
                            },
                        }
                    );
                },
                [
                    navigate,
                    keywordInput,
                    draftFilters,
                    appliedQuery,
                    businessCategories,
                    provinces,
                    communes,
                    services,
                    page,
                    total,
                    hasMore,
                    error,
                ]
            );


        return (
            <div
                className="
                    relative
                    isolate
                    z-0
                    h-[calc(100dvh-var(--admin-topbar-height,64px))]
                    w-full
                    overflow-hidden
                    bg-[#F8FAFC]
                    text-[#172033]
                "
            >
                <div
                    className="
                        flex
                        h-full
                        min-h-0
                        flex-col
                    "
                >
                    <div
                        className="
                            relative
                            z-30
                            shrink-0
                            overflow-visible
                            border-b
                            border-[#D7E0E8]
                            bg-[#F4F7FA]
                            px-4
                            py-2.5
                            xl:px-5
                        "
                    >
                        <div
                            className="
                                mx-auto
                                flex
                                max-w-[1600px]
                                items-start
                                justify-between
                                gap-5
                                px-5
                            "
                        >
                            <div
                                className="
                                    min-w-[240px]
                                    shrink-0
                                "
                            >
                                <div
                                    className="
                                        flex
                                        items-center
                                        gap-2
                                    "
                                >
                                    <h1
                                        className="
                                            text-[18px]
                                            font-semibold
                                            tracking-tight
                                            text-[#2F416D]
                                        "
                                    >
                                        Danh sách dịch vụ
                                    </h1>

                                    <span
                                        className="
                                            rounded-md
                                            border
                                            border-[#CBD9E6]
                                            bg-white/80
                                            px-2
                                            py-1
                                            text-[9px]
                                            font-medium
                                            text-[#587C8D]
                                        "
                                    >
                                        {Number(
                                            total ??
                                            0
                                        ).toLocaleString(
                                            "vi-VN"
                                        )}{" "}
                                        dịch vụ
                                    </span>
                                </div>

                                <p
                                    className="
                                        mt-0.5
                                        text-[11px]
                                        text-[#64748B]
                                    "
                                >
                                    Quản lý dịch vụ từ tất cả nhà cung cấp trong hệ thống.
                                </p>
                            </div>


                            <div
                                className="
                                    flex
                                    min-w-0
                                    flex-1
                                    items-start
                                    justify-end
                                    gap-2
                                "
                            >
                                <AdminServiceFilterBar
                                    keyword={
                                        keywordInput
                                    }
                                    filters={
                                        draftFilters
                                    }
                                    appliedFilters={
                                        appliedQuery
                                    }
                                    businessCategories={
                                        businessCategories
                                    }
                                    provinces={
                                        provinces
                                    }
                                    communes={
                                        communes
                                    }
                                    loadingProvinces={
                                        loadingProvinces
                                    }
                                    loadingCommunes={
                                        loadingCommunes
                                    }
                                    onKeywordChange={
                                        setKeywordInput
                                    }
                                    onFilterChange={
                                        updateDraftFilters
                                    }
                                    onProvinceChange={
                                        handleProvinceChange
                                    }
                                    onSearch={
                                        handleSearch
                                    }
                                    onApplyFilters={
                                        handleApplyFilters
                                    }
                                    onCancelFilters={
                                        handleCancelFilters
                                    }
                                    onReset={
                                        handleReset
                                    }
                                    onRemoveAppliedFilter={
                                        handleRemoveAppliedFilter
                                    }
                                />


                                <button
                                    type="button"
                                    aria-label="Làm mới danh sách"
                                    title="Làm mới"
                                    disabled={
                                        loadingInitial
                                    }
                                    onClick={
                                        handleRefresh
                                    }
                                    className="
                                        flex
                                        h-8
                                        w-8
                                        shrink-0
                                        items-center
                                        justify-center
                                        rounded-lg
                                        border
                                        border-[#CBD9E6]
                                        bg-white/90
                                        text-[#587C8D]
                                        transition
                                        duration-150
                                        hover:bg-white
                                        hover:text-[#2F416D]
                                        disabled:opacity-50
                                    "
                                >
                                    <RefreshCcw
                                        size={13}
                                        className={
                                            loadingInitial
                                                ? "animate-spin"
                                                : ""
                                        }
                                    />
                                </button>
                            </div>
                        </div>
                    </div>


                    <main
                        ref={
                            scrollRef
                        }
                        onScroll={
                            handleScroll
                        }
                        onWheel={
                            handleUserScroll
                        }
                        onTouchMove={
                            handleUserScroll
                        }
                        onPointerDown={
                            handleUserScroll
                        }
                        className="
                            min-h-0
                            flex-1
                            overflow-y-auto
                            overflow-x-hidden
                            overscroll-contain
                            px-3
                            py-3
                            md:px-4
                            xl:px-5
                            [scrollbar-width:thin]
                            [scrollbar-color:#CBD9E6_transparent]
                        "
                    >
                        <div
                            className="
                                mx-auto
                                max-w-[1600px]
                            "
                        >
                            {loadingInitial &&
                                services.length ===
                                0 ? (

                                <ServiceLoadingCards />

                            ) : (

                                <AdminServiceGrid
                                    services={
                                        services
                                    }
                                    loadingInitial={
                                        false
                                    }
                                    loadingMore={
                                        loadingMore
                                    }
                                    error={
                                        error
                                    }
                                    hasMore={
                                        hasMore
                                    }
                                    loadMoreRef={
                                        loadMoreRef
                                    }
                                    onRetry={
                                        handleRefresh
                                    }
                                    onOpenService={
                                        handleOpenService
                                    }
                                />

                            )}
                        </div>
                    </main>
                </div>
            </div>
        );
    };


export default ServiceManagement;
