import {
    ExternalLink,
    ImageOff,
    X,
} from "lucide-react";

import {
    useMemo,
    useState,
} from "react";

import {
    resolveAdminServiceFileUrl,
} from "../../../../../api/admin/AdminServiceApi";


function InfoItem({
    label,
    value,
}) {
    return (
        <div className="min-w-0">
            <dt className="text-xs text-slate-500">
                {label}
            </dt>

            <dd className="mt-1 text-sm font-medium text-[#172033]">
                {value === null ||
                    value === undefined ||
                    value === ""
                    ? "Chưa có"
                    : value}
            </dd>
        </div>
    );
}


function ProviderField({
    label,
    value,
    prefix = "",
}) {
    const hasValue =
        value !== null &&
        value !== undefined &&
        value !== "";

    const displayValue =
        hasValue
            ? `${prefix}${value}`
            : "Chưa có";

    return (
        <div
            className="
                grid
                grid-cols-[max-content_minmax(0,1fr)]
                items-center
                gap-4
                text-xs
            "
        >
            <dt
                className="
                    whitespace-nowrap
                    text-left
                    text-slate-500
                "
            >
                {label}
            </dt>

            <dd
                className="
                    min-w-0
                    truncate
                    whitespace-nowrap
                    text-right
                    font-medium
                    text-[#172033]
                "
                title={displayValue}
            >
                {displayValue}
            </dd>
        </div>
    );
}


export default function ServiceOverview({
    service,
    category,
    images = [],
    packages = [],
    provider,
    onViewProvider,
}) {
    const gallery =
        useMemo(() => {
            const result = [];

            if (
                service?.imageUrl
            ) {
                const resolvedMainImage =
                    resolveAdminServiceFileUrl(
                        service.imageUrl
                    );

                if (
                    resolvedMainImage
                ) {
                    result.push({
                        key: "main",

                        imageUrl:
                            resolvedMainImage,

                        originalImageUrl:
                            service.imageUrl,

                        caption:
                            "Ảnh chính",
                    });
                }
            }

            images.forEach(
                (image) => {
                    if (
                        !image?.imageUrl
                    ) {
                        return;
                    }

                    const resolvedImage =
                        resolveAdminServiceFileUrl(
                            image.imageUrl
                        );

                    if (
                        !resolvedImage
                    ) {
                        return;
                    }

                    const existed =
                        result.some(
                            (item) =>
                                item.imageUrl ===
                                resolvedImage
                        );

                    if (
                        !existed
                    ) {
                        result.push({
                            key:
                                image.imageId ??
                                image.imageUrl,

                            imageUrl:
                                resolvedImage,

                            originalImageUrl:
                                image.imageUrl,

                            caption:
                                image.caption ||
                                "Ảnh chi tiết",
                        });
                    }
                }
            );

            return result;
        }, [
            service?.imageUrl,
            images,
        ]);


    const [
        selectedIndex,
        setSelectedIndex,
    ] = useState(0);


    const [
        previewImage,
        setPreviewImage,
    ] = useState(null);


    const currentImage =
        gallery[
        selectedIndex
        ] ?? null;


    const activePackageCount =
        packages.filter(
            (item) =>
                item.isActive
        ).length;


    const providerAvatar =
        provider?.avatarUrl
            ? resolveAdminServiceFileUrl(
                provider.avatarUrl
            )
            : null;


    const address =
        provider?.address
            ?.fullAddress
            ?.trim() ||
        provider?.address
            ?.addressText
            ?.trim() ||
        "";


    return (
        <>
            <section
                className="
                    mt-2
                    grid
                    overflow-hidden
                    rounded-lg
                    border border-slate-200
                    bg-white
                    lg:grid-cols-[minmax(230px,1fr)_minmax(0,2fr)_280px]
                "
            >
                {/* Hình ảnh dịch vụ */}
                <div
                    className="
                        border-b
                        border-slate-200
                        p-4
                        lg:border-b-0
                        lg:border-r
                    "
                >
                    <h2
                        className="
                            mb-3
                            text-sm
                            font-semibold
                            text-[#172033]
                        "
                    >
                        Hình ảnh dịch vụ
                    </h2>

                    <button
                        type="button"
                        onClick={() => {
                            if (
                                currentImage
                            ) {
                                setPreviewImage(
                                    currentImage
                                );
                            }
                        }}
                        className="
                            flex h-[190px]
                            w-full
                            items-center
                            justify-center
                            overflow-hidden
                            rounded-md
                            border border-slate-200
                            bg-slate-50
                            text-left
                        "
                    >
                        {currentImage ? (
                            <img
                                src={
                                    currentImage.imageUrl
                                }
                                alt={
                                    currentImage.caption
                                }
                                className="
                                    h-full w-full
                                    object-cover
                                "
                            />
                        ) : (
                            <ImageOff
                                size={26}
                                className="text-slate-300"
                            />
                        )}
                    </button>


                    {gallery.length >
                        1 && (
                            <div
                                className="
                                mt-2
                                flex gap-2
                                overflow-x-auto
                                pb-1
                            "
                            >
                                {gallery.map(
                                    (
                                        image,
                                        index
                                    ) => (
                                        <button
                                            key={
                                                image.key
                                            }
                                            type="button"
                                            onClick={() =>
                                                setSelectedIndex(
                                                    index
                                                )
                                            }
                                            onDoubleClick={() =>
                                                setPreviewImage(
                                                    image
                                                )
                                            }
                                            className={`
                                            h-11 w-11
                                            shrink-0
                                            overflow-hidden
                                            rounded
                                            border
                                            bg-slate-50
                                            ${selectedIndex ===
                                                    index
                                                    ? "border-[#2F416D]"
                                                    : "border-slate-200"
                                                }
                                        `}
                                        >
                                            <img
                                                src={
                                                    image.imageUrl
                                                }
                                                alt={
                                                    image.caption
                                                }
                                                className="
                                                h-full w-full
                                                object-cover
                                            "
                                            />
                                        </button>
                                    )
                                )}
                            </div>
                        )}


                    {currentImage && (
                        <button
                            type="button"
                            onClick={() =>
                                setPreviewImage(
                                    currentImage
                                )
                            }
                            className="
                                mt-2
                                text-xs
                                font-medium
                                text-[#2F416D]
                                hover:underline
                            "
                        >
                            Xem ảnh chi tiết
                        </button>
                    )}
                </div>


                {/* Thông tin dịch vụ */}
                <div
                    className="
                        border-b
                        border-slate-200
                        p-4
                        lg:border-b-0
                        lg:border-r
                    "
                >
                    <h2
                        className="
                            mb-4
                            text-sm
                            font-semibold
                            text-[#172033]
                        "
                    >
                        Thông tin dịch vụ
                    </h2>

                    <dl
                        className="
                            grid
                            gap-x-8 gap-y-5
                            sm:grid-cols-2
                            xl:grid-cols-3
                        "
                    >
                        <InfoItem
                            label="Danh mục"
                            value={
                                category?.name
                            }
                        />

                        <InfoItem
                            label="Loại hình kinh doanh"
                            value={
                                category
                                    ?.parent
                                    ?.name
                            }
                        />

                        <InfoItem
                            label="Số gói dịch vụ"
                            value={
                                packages.length
                            }
                        />

                        <InfoItem
                            label="Gói đang hoạt động"
                            value={
                                activePackageCount
                            }
                        />

                        <InfoItem
                            label="Điểm đánh giá"
                            value={`${Number(
                                service?.ratingAvg ??
                                0
                            ).toFixed(
                                1
                            )} / 5`}
                        />

                        <InfoItem
                            label="Số đánh giá"
                            value={
                                service?.ratingCount ??
                                0
                            }
                        />

                        <InfoItem
                            label="Số lượt đặt"
                            value={
                                service?.bookingCount ??
                                0
                            }
                        />
                    </dl>
                </div>


                {/* Nhà cung cấp */}
                <aside className="p-4">

                    <div
                        className="
                            flex
                            items-center
                            justify-between
                            gap-2
                        "
                    >
                        <h2
                            className="
                                whitespace-nowrap
                                text-sm
                                font-semibold
                                text-[#172033]
                            "
                        >
                            Nhà cung cấp
                        </h2>

                        <button
                            type="button"
                            onClick={
                                onViewProvider
                            }
                            disabled={
                                !provider
                            }
                            className="
                                inline-flex
                                items-center
                                gap-1
                                whitespace-nowrap
                                text-xs
                                font-medium
                                text-[#2F416D]
                                hover:underline
                                disabled:cursor-not-allowed
                                disabled:opacity-50
                            "
                        >
                            Xem nhà cung cấp

                            <ExternalLink
                                size={12}
                            />
                        </button>
                    </div>


                    {provider ? (
                        <>
                            <div
                                className="
                                    mt-4
                                    flex
                                    items-center
                                    gap-3
                                "
                            >
                                <div
                                    className="
                                        flex
                                        h-11 w-11
                                        shrink-0
                                        items-center
                                        justify-center
                                        overflow-hidden
                                        rounded-full
                                        border border-slate-200
                                        bg-slate-50
                                    "
                                >
                                    {providerAvatar ? (
                                        <img
                                            src={
                                                providerAvatar
                                            }
                                            alt={
                                                provider.shopName ||
                                                "Nhà cung cấp"
                                            }
                                            className="
                                                h-full w-full
                                                object-cover
                                            "
                                        />
                                    ) : (
                                        <span
                                            className="
                                                text-sm
                                                font-semibold
                                                text-slate-400
                                            "
                                        >
                                            {provider
                                                .shopName
                                                ?.trim()
                                                ?.charAt(
                                                    0
                                                )
                                                ?.toUpperCase() ||
                                                "N"}
                                        </span>
                                    )}
                                </div>


                                <div className="min-w-0">

                                    <p
                                        className="
                                            truncate
                                            text-sm
                                            font-semibold
                                            text-[#172033]
                                        "
                                    >
                                        {
                                            provider.shopName ||
                                            "Chưa có tên"
                                        }
                                    </p>

                                    <p
                                        className="
                                            mt-0.5
                                            text-xs
                                            text-slate-500
                                        "
                                    >
                                        {provider.providerType ===
                                            "ORGANIZATION"
                                            ? "Tổ chức"
                                            : "Cá nhân"}
                                    </p>
                                </div>
                            </div>


                            <dl
                                className="
                                    mt-4
                                    grid
                                    gap-y-2.5
                                "
                            >
                                <ProviderField
                                    label="Mã nhà cung cấp"
                                    value={
                                        provider.profileId
                                    }
                                    prefix="#"
                                />

                                <ProviderField
                                    label="Số điện thoại"
                                    value={
                                        provider.phone
                                    }
                                />

                                <ProviderField
                                    label="Trạng thái"
                                    value={
                                        provider.status
                                    }
                                />

                                <ProviderField
                                    label="Hoạt động"
                                    value={
                                        provider.isOpen
                                            ? "Đang mở"
                                            : "Đang đóng"
                                    }
                                />

                                <ProviderField
                                    label="Đánh giá"
                                    value={`${Number(
                                        provider.ratingAvg ??
                                        0
                                    ).toFixed(
                                        1
                                    )} / 5`}
                                />

                                <ProviderField
                                    label="Số lượt đặt"
                                    value={
                                        provider.bookingCount ??
                                        0
                                    }
                                />

                                {address && (
                                    <ProviderField
                                        label="Địa chỉ"
                                        value={
                                            address
                                        }
                                    />
                                )}
                            </dl>
                        </>
                    ) : (
                        <p
                            className="
                                mt-4
                                text-sm
                                text-slate-500
                            "
                        >
                            Chưa có thông tin nhà cung cấp.
                        </p>
                    )}
                </aside>
            </section>


            {/* Xem ảnh lớn */}
            {previewImage && (
                <div
                    className="
                        fixed inset-0
                        z-[100]
                        flex
                        items-center
                        justify-center
                        bg-black/60
                        p-6
                    "
                    onClick={() =>
                        setPreviewImage(
                            null
                        )
                    }
                >
                    <div
                        className="
                            relative
                            max-h-[90vh]
                            max-w-5xl
                        "
                        onClick={(
                            event
                        ) =>
                            event.stopPropagation()
                        }
                    >
                        <button
                            type="button"
                            onClick={() =>
                                setPreviewImage(
                                    null
                                )
                            }
                            aria-label="Đóng"
                            className="
                                absolute
                                -right-3
                                -top-3
                                z-10
                                flex h-8 w-8
                                items-center
                                justify-center
                                rounded-full
                                bg-white
                                text-slate-700
                                shadow
                            "
                        >
                            <X
                                size={16}
                            />
                        </button>

                        <img
                            src={
                                previewImage.imageUrl
                            }
                            alt={
                                previewImage.caption
                            }
                            className="
                                max-h-[90vh]
                                max-w-full
                                rounded-lg
                                bg-white
                                object-contain
                            "
                        />
                    </div>
                </div>
            )}
        </>
    );
}
