import {
    CheckCircle2,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    createServiceCategory,
    deleteServiceCategory,
    getServiceCategories,
    updateServiceCategory,
} from "../../../../api/ServiceApi";

import {
    getProvidersByServiceCategoryPage,
} from "../../../../api/ProviderApi";

import CategoryProviderPanel
    from "../../../../components/admin/business/service-categories/CategoryProviderPanel";

import ServiceCategoryDetailPanel
    from "../../../../components/admin/business/service-categories/ServiceCategoryDetailPanel";

import ServiceCategoryEditorPanel
    from "../../../../components/admin/business/service-categories/ServiceCategoryEditorPanel";

import ServiceCategoryListPanel
    from "../../../../components/admin/business/service-categories/ServiceCategoryListPanel";

const MODE = {
    EMPTY: "EMPTY",
    VIEW: "VIEW",
    CREATE: "CREATE",
    EDIT: "EDIT",
};

const EMPTY_FORM = {
    name: "",
    description: "",
};

const PaneEnter = ({
    children,
}) => {
    const [
        visible,
        setVisible,
    ] = useState(false);

    useEffect(() => {
        const frame =
            requestAnimationFrame(
                () => {
                    setVisible(true);
                }
            );

        return () =>
            cancelAnimationFrame(
                frame
            );
    }, []);

    return (
        <div
            className={`
                h-full
                min-w-0

                transition-[opacity,transform]
                duration-180
                ease-out

                ${
                    visible
                        ? "translate-x-0 opacity-100"
                        : "translate-x-[2px] opacity-0"
                }
            `}
        >
            {children}
        </div>
    );
};

const PROVIDER_PAGE_SIZE = 10;

const ServiceCategoryManagement =
    () => {
        const navigate =
            useNavigate();

        const providerRequestRef =
            useRef(0);

        const [
            categories,
            setCategories,
        ] = useState([]);

        const [
            selectedCategory,
            setSelectedCategory,
        ] = useState(null);

        const [
            providers,
            setProviders,
        ] = useState([]);

        const [
            mode,
            setMode,
        ] = useState(
            MODE.EMPTY
        );

        const [
            editingCategory,
            setEditingCategory,
        ] = useState(null);

        const [
            formData,
            setFormData,
        ] = useState({
            ...EMPTY_FORM,
        });

        const [
            categoryKeyword,
            setCategoryKeyword,
        ] = useState("");

        const [
            providerKeyword,
            setProviderKeyword,
        ] = useState("");

        const [
            providerType,
            setProviderType,
        ] = useState("ALL");

        const [
            loadingCategories,
            setLoadingCategories,
        ] = useState(true);

        const [
            categoryError,
            setCategoryError,
        ] = useState(false);

        const [
            loadingProviders,
            setLoadingProviders,
        ] = useState(false);

        const [
            providerError,
            setProviderError,
        ] = useState(false);

        const [
            submitting,
            setSubmitting,
        ] = useState(false);

        const [
            submitError,
            setSubmitError,
        ] = useState("");

        const [
            deleting,
            setDeleting,
        ] = useState(false);

        const [
            deleteError,
            setDeleteError,
        ] = useState("");

        const [
            notice,
            setNotice,
        ] = useState("");

        useEffect(() => {
            if (!notice) {
                return undefined;
            }

            const timeout =
                setTimeout(() => {
                    setNotice("");
                }, 2400);

            return () =>
                clearTimeout(
                    timeout
                );
        }, [notice]);

        const fetchCategories =
            useCallback(
                async () => {
                    try {
                        setLoadingCategories(
                            true
                        );

                        setCategoryError(
                            false
                        );

                        const data =
                            await getServiceCategories();

                        const normalized =
                            Array.isArray(
                                data
                            )
                                ? data.filter(
                                      (
                                          category
                                      ) =>
                                          category.parentId ===
                                          null
                                  )
                                : [];

                        setCategories(
                            normalized
                        );

                        return normalized;
                    } catch (
                        error
                    ) {
                        console.error(
                            "LOAD SERVICE CATEGORIES ERROR:",
                            error
                        );

                        setCategories(
                            []
                        );

                        setCategoryError(
                            true
                        );

                        return [];
                    } finally {
                        setLoadingCategories(
                            false
                        );
                    }
                },
                []
            );

        useEffect(() => {
            void fetchCategories();
        }, [fetchCategories]);

        // Nhà cung cấp theo loại hình: phân trang và lọc ở server
        const [providerPage, setProviderPage] = useState(0);
        const [providerTotals, setProviderTotals] = useState({
            total: 0,
            all: 0,
        });
        const [providerReload, setProviderReload] = useState(0);

        const fetchProviders = useCallback(async () => {
            setProviderPage(0);
            setProviderReload((value) => value + 1);
        }, []);

        const selectedCategoryId = selectedCategory?.categoryId;

        useEffect(() => {
            const requestId = ++providerRequestRef.current;

            if (!selectedCategoryId) {
                setLoadingProviders(false);
                return undefined;
            }

            setLoadingProviders(true);
            setProviderError(false);

            // Chờ 300ms để không gọi API theo từng phím gõ
            const timer = setTimeout(async () => {
                try {
                    const data = await getProvidersByServiceCategoryPage(
                        selectedCategoryId,
                        {
                            type: providerType,
                            keyword: providerKeyword.trim(),
                            page: providerPage,
                            size: PROVIDER_PAGE_SIZE,
                        }
                    );

                    if (requestId !== providerRequestRef.current) {
                        return;
                    }

                    setProviders(data?.content ?? []);
                    setProviderTotals({
                        total: data?.totalElements ?? 0,
                        all: data?.totalAll ?? 0,
                    });
                    setLoadingProviders(false);
                } catch (error) {
                    if (requestId !== providerRequestRef.current) {
                        return;
                    }

                    console.error("LOAD CATEGORY PROVIDERS ERROR:", error);
                    setProviders([]);
                    setProviderTotals({ total: 0, all: 0 });
                    setProviderError(true);
                    setLoadingProviders(false);
                }
            }, 300);

            return () => clearTimeout(timer);
        }, [
            selectedCategoryId,
            providerKeyword,
            providerType,
            providerPage,
            providerReload,
        ]);

        const filteredCategories =
            useMemo(() => {
                const search =
                    categoryKeyword
                        .trim()
                        .toLowerCase();

                if (!search) {
                    return categories;
                }

                return categories.filter(
                    (
                        category
                    ) => {
                        const code =
                            `DV${String(
                                category.categoryId
                            ).padStart(
                                2,
                                "0"
                            )}`.toLowerCase();

                        const name =
                            category.name
                                ?.toLowerCase() ??
                            "";

                        return (
                            code.includes(
                                search
                            ) ||
                            name.includes(
                                search
                            )
                        );
                    }
                );
            }, [
                categories,
                categoryKeyword,
            ]);

        const handleSelectCategory =
            async (
                category
            ) => {
                setSelectedCategory(
                    category
                );

                setEditingCategory(
                    null
                );

                setMode(
                    MODE.VIEW
                );

                setSubmitError("");
                setDeleteError("");

                setProviderKeyword(
                    ""
                );

                setProviderType(
                    "ALL"
                );

                setProviders([]);
                setProviderError(false);

                await fetchProviders(
                    category.categoryId
                );
            };

        const handleCreate =
            () => {
                ++providerRequestRef.current;

                setEditingCategory(
                    null
                );

                setFormData({
                    ...EMPTY_FORM,
                });

                setSubmitError("");
                setDeleteError("");

                setMode(
                    MODE.CREATE
                );
            };

        const handleEdit = (
            category
        ) => {
            setEditingCategory(
                category
            );

            setFormData({
                name:
                    category.name ??
                    "",
                description:
                    category.description ??
                    "",
            });

            setSubmitError("");
            setDeleteError("");

            setMode(
                MODE.EDIT
            );
        };

        const handleCancelEditor =
            () => {
                setEditingCategory(
                    null
                );

                setFormData({
                    ...EMPTY_FORM,
                });

                setSubmitError("");

                setMode(
                    selectedCategory
                        ? MODE.VIEW
                        : MODE.EMPTY
                );
            };

        const handleSubmit =
            async (event) => {
                event.preventDefault();

                setSubmitError("");

                const name =
                    formData.name.trim();

                if (!name) {
                    setSubmitError(
                        "Vui lòng nhập tên loại hình kinh doanh."
                    );

                    return;
                }

                const payload = {
                    name,
                    description:
                        formData.description.trim(),
                    parentId: null,
                };

                try {
                    setSubmitting(
                        true
                    );

                    if (
                        mode ===
                            MODE.EDIT &&
                        editingCategory
                    ) {
                        await updateServiceCategory(
                            editingCategory.categoryId,
                            payload
                        );

                        const refreshed =
                            await fetchCategories();

                        const updated =
                            refreshed.find(
                                (
                                    category
                                ) =>
                                    category.categoryId ===
                                    editingCategory.categoryId
                            );

                        setSelectedCategory(
                            updated ?? {
                                ...editingCategory,
                                ...payload,
                            }
                        );

                        setEditingCategory(
                            null
                        );

                        setMode(
                            MODE.VIEW
                        );

                        setNotice(
                            "Đã cập nhật loại hình kinh doanh."
                        );

                        return;
                    }

                    const created =
                        await createServiceCategory(
                            payload
                        );

                    const refreshed =
                        await fetchCategories();

                    const createdId =
                        created
                            ?.categoryId ??
                        created?.id;

                    const createdCategory =
                        refreshed.find(
                            (
                                category
                            ) =>
                                category.categoryId ===
                                createdId
                        );

                    setEditingCategory(
                        null
                    );

                    setFormData({
                        ...EMPTY_FORM,
                    });

                    if (
                        createdCategory
                    ) {
                        setSelectedCategory(
                            createdCategory
                        );

                        setMode(
                            MODE.VIEW
                        );

                        setProviderKeyword(
                            ""
                        );

                        setProviderType(
                            "ALL"
                        );

                        setProviders([]);

                        await fetchProviders(
                            createdCategory.categoryId
                        );
                    } else {
                        setMode(
                            selectedCategory
                                ? MODE.VIEW
                                : MODE.EMPTY
                        );
                    }

                    setNotice(
                        "Đã thêm loại hình kinh doanh."
                    );
                } catch (
                    error
                ) {
                    console.error(
                        "SAVE SERVICE CATEGORY ERROR:",
                        error
                    );

                    setSubmitError(
                        error?.response
                            ?.data
                            ?.message ||
                            "Không thể lưu loại hình kinh doanh."
                    );
                } finally {
                    setSubmitting(
                        false
                    );
                }
            };

        const handleDelete =
            async (
                category
            ) => {
                try {
                    setDeleting(
                        true
                    );

                    setDeleteError(
                        ""
                    );

                    await deleteServiceCategory(
                        category.categoryId
                    );

                    ++providerRequestRef.current;

                    setSelectedCategory(
                        null
                    );

                    setEditingCategory(
                        null
                    );

                    setProviders([]);

                    setProviderKeyword(
                        ""
                    );

                    setProviderType(
                        "ALL"
                    );

                    setMode(
                        MODE.EMPTY
                    );

                    await fetchCategories();

                    setNotice(
                        "Đã xóa loại hình kinh doanh."
                    );
                } catch (
                    error
                ) {
                    console.error(
                        "DELETE SERVICE CATEGORY ERROR:",
                        error
                    );

                    setDeleteError(
                        error?.response
                            ?.data
                            ?.message ||
                            "Không thể xóa loại hình kinh doanh."
                    );
                } finally {
                    setDeleting(
                        false
                    );
                }
            };

        const handleProviderClick =
            (provider) => {
                const providerId =
                    provider.profileId ??
                    provider.authId;

                if (!providerId) {
                    console.error(
                        "PROVIDER ID NOT FOUND:",
                        provider
                    );

                    return;
                }

                navigate(
                    `/admin/business/providers/${providerId}`,
                    {
                        state: {
                            provider,
                        },
                    }
                );
            };

        const retryProviders =
            () => {
                if (
                    !selectedCategory
                ) {
                    return;
                }

                void fetchProviders(
                    selectedCategory.categoryId
                );
            };

        const selectedListId =
            mode ===
            MODE.CREATE
                ? null
                : selectedCategory
                      ?.categoryId ??
                  null;

        const showProviderPane =
            Boolean(
                selectedCategory
            ) &&
            mode !==
                MODE.CREATE;

        return (
            <div
                className="
                    min-h-full
                    w-full
                    overflow-hidden
                    px-3
                    pb-4
                    pt-3
                    text-[#172033]
                    md:px-4
                    xl:px-5
                "
            >
                <div
                    className="
                        mx-auto
                        max-w-[1600px]
                    "
                >
                    <div
                        className="
                            mb-3
                            flex
                            flex-wrap
                            items-end
                            justify-between
                            gap-3
                        "
                    >
                        <div>
                            <h1
                                className="
                                    text-[18px]
                                    font-semibold
                                    tracking-tight
                                    text-[#2F416D]
                                "
                            >
                                Quản lý loại hình kinh doanh
                            </h1>

                            <p
                                className="
                                    mt-1.5
                                    text-[13px]
                                    leading-5
                                    text-[#64748B]
                                "
                            >
                                Quản lý loại hình và các nhà cung cấp tương ứng.
                            </p>
                        </div>

                        <div
                            className="
                                flex
                                items-center
                                gap-2
                            "
                        >
                            {notice && (
                                <div
                                    className="
                                        inline-flex
                                        items-center
                                        gap-1.5
                                        rounded-lg
                                        border
                                        border-emerald-200
                                        bg-emerald-50
                                        px-3
                                        py-1.5
                                        text-[12px]
                                        font-medium
                                        text-emerald-700

                                        transition-all
                                        duration-180
                                    "
                                >
                                    <CheckCircle2
                                        size={13}
                                    />
                                    {notice}
                                </div>
                            )}

                            <div
                                className="
                                    rounded-lg
                                    border
                                    border-[#CBD9E6]
                                    bg-white
                                    px-3
                                    py-1.5
                                    text-[12px]
                                    text-[#587C8D]
                                "
                            >
                                {categories.length} loại hình
                            </div>
                        </div>
                    </div>

                    <div
                        className="
                            overflow-hidden
                            rounded-lg
                            border
                            border-[#CBD9E6]
                            bg-white
                        "
                    >
                        <div
                            className="
                                overflow-x-auto
                                overflow-y-hidden
                                overscroll-contain
                                [scrollbar-width:none]
                                [-ms-overflow-style:none]
                                [&::-webkit-scrollbar]:hidden
                            "
                        >
                            
                            <div
                                className="
                                    grid
                                    h-[calc(100vh-190px)]
                                    min-h-[600px]
                                    min-w-[1080px]

                                    grid-cols-[285px_390px_minmax(405px,1fr)]
                                    grid-rows-[minmax(0,1fr)]
                                    
                                    divide-x
                                    divide-[#D7E0E8]
                                "
                            >
                                <ServiceCategoryListPanel
                                    categories={
                                        filteredCategories
                                    }
                                    selectedCategoryId={
                                        selectedListId
                                    }
                                    keyword={
                                        categoryKeyword
                                    }
                                    loading={
                                        loadingCategories
                                    }
                                    error={
                                        categoryError
                                    }
                                    creating={
                                        mode ===
                                        MODE.CREATE
                                    }
                                    onKeywordChange={
                                        setCategoryKeyword
                                    }
                                    onSelect={
                                        handleSelectCategory
                                    }
                                    onCreate={
                                        handleCreate
                                    }
                                    onRetry={
                                        fetchCategories
                                    }
                                />

                                <div
                                    className="
                                        min-w-0
                                        bg-white
                                    "
                                >
                                    {mode ===
                                    MODE.CREATE ? (
                                        <PaneEnter
                                            key="create"
                                        >
                                            <ServiceCategoryEditorPanel
                                                mode="CREATE"
                                                category={
                                                    null
                                                }
                                                formData={
                                                    formData
                                                }
                                                submitting={
                                                    submitting
                                                }
                                                error={
                                                    submitError
                                                }
                                                onChange={
                                                    setFormData
                                                }
                                                onCancel={
                                                    handleCancelEditor
                                                }
                                                onSubmit={
                                                    handleSubmit
                                                }
                                            />
                                        </PaneEnter>
                                    ) : mode ===
                                          MODE.EDIT &&
                                      selectedCategory ? (
                                        <PaneEnter
                                            key={`edit-${selectedCategory.categoryId}`}
                                        >
                                            <ServiceCategoryEditorPanel
                                                mode="EDIT"
                                                category={
                                                    selectedCategory
                                                }
                                                formData={
                                                    formData
                                                }
                                                submitting={
                                                    submitting
                                                }
                                                error={
                                                    submitError
                                                }
                                                onChange={
                                                    setFormData
                                                }
                                                onCancel={
                                                    handleCancelEditor
                                                }
                                                onSubmit={
                                                    handleSubmit
                                                }
                                            />
                                        </PaneEnter>
                                    ) : selectedCategory ? (
                                        <PaneEnter
                                            key={`detail-${selectedCategory.categoryId}`}
                                        >
                                            <ServiceCategoryDetailPanel
                                                category={
                                                    selectedCategory
                                                }
                                                deleting={
                                                    deleting
                                                }
                                                deleteError={
                                                    deleteError
                                                }
                                                onEdit={
                                                    handleEdit
                                                }
                                                onDelete={
                                                    handleDelete
                                                }
                                            />
                                        </PaneEnter>
                                    ) : null}
                                </div>

                                <div
                                    className="
                                        min-w-0
                                        bg-white
                                    "
                                >
                                    {showProviderPane ? (
                                        <PaneEnter
                                            key={`providers-${selectedCategory.categoryId}`}
                                        >
                                            <CategoryProviderPanel
                                                category={
                                                    selectedCategory
                                                }
                                                providers={
                                                    providers
                                                }
                                                keyword={
                                                    providerKeyword
                                                }
                                                providerType={
                                                    providerType
                                                }
                                                loading={
                                                    loadingProviders
                                                }
                                                error={
                                                    providerError
                                                }
                                                onKeywordChange={(value) => {
                                                    setProviderKeyword(value);
                                                    setProviderPage(0);
                                                }}
                                                onProviderTypeChange={(value) => {
                                                    setProviderType(value);
                                                    setProviderPage(0);
                                                }}
                                                page={providerPage}
                                                totalPages={Math.max(
                                                    1,
                                                    Math.ceil(providerTotals.total / PROVIDER_PAGE_SIZE)
                                                )}
                                                totalElements={providerTotals.total}
                                                totalAll={providerTotals.all}
                                                onPageChange={setProviderPage}
                                                onProviderClick={
                                                    handleProviderClick
                                                }
                                                onRetry={
                                                    retryProviders
                                                }
                                            />
                                        </PaneEnter>
                                    ) : null}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

export default ServiceCategoryManagement;