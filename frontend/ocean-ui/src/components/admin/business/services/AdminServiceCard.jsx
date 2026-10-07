import {
    Star,
} from "lucide-react";

import {
    resolveAdminServiceFileUrl,
} from "../../../../api/admin/AdminServiceApi";

const formatCurrency = (
    value
) => {
    const number =
        Number(value);

    if (
        value === null ||
        value === undefined ||
        value === "" ||
        !Number.isFinite(number)
    ) {
        return "Chưa có giá";
    }

    return number.toLocaleString(
        "vi-VN",
        {
            style: "currency",
            currency: "VND",
            maximumFractionDigits: 0,
        }
    );
};

const formatCompactNumber = (
    value
) => {
    const number =
        Number(value ?? 0);

    if (number >= 1_000_000) {
        const result =
            number / 1_000_000;

        return `${result.toFixed(
            Number.isInteger(result)
                ? 0
                : 1
        )}tr`;
    }

    if (number >= 1_000) {
        const result =
            number / 1_000;

        return `${result.toFixed(
            Number.isInteger(result)
                ? 0
                : 1
        )}k`;
    }

    return String(number);
};

const AdminServiceCard = ({
    service,
    onOpen,
}) => {
    const serviceImage =
        resolveAdminServiceFileUrl(
            service.imageUrl ??
            service.thumbnailUrl
        );

    const providerAvatar =
        resolveAdminServiceFileUrl(
            service.providerAvatarUrl ??
            service.providerAvatar
        );

    return (
        <article
            className="
                group
                min-w-0
                overflow-hidden
                rounded-lg
                border
                border-[#E2E8F0]
                bg-white

                transition-all
                duration-150

                hover:-translate-y-px
                hover:border-[#CBD9E6]
                hover:shadow-[0_5px_14px_rgba(47,65,109,0.08)]
            "
        >
            <button
                type="button"
                onClick={() =>
                    onOpen(service)
                }
                className="
                    block
                    w-full
                    text-left
                "
            >
                {/* IMAGE */}
                <div
                    className="
                        relative
                        aspect-[16/7]
                        overflow-hidden
                        bg-[#F1F5F9]
                    "
                >
                    {serviceImage ? (
                        <img
                            src={
                                serviceImage
                            }
                            alt={
                                service.name
                            }
                            loading="lazy"
                            className="
                                h-full
                                w-full
                                object-cover

                                transition-transform
                                duration-300

                                group-hover:scale-[1.02]
                            "
                        />
                    ) : (
                        <div
                            className="
                                flex
                                h-full
                                items-center
                                justify-center
                                text-[11px]
                                text-[#94A3B8]
                            "
                        >
                            Chưa có ảnh
                        </div>
                    )}

                    {/* LOẠI DỊCH VỤ */}
                    <span
                        className="
                            absolute
                            left-1.5
                            top-1.5
                            max-w-[70%]
                            truncate
                            rounded
                            bg-[#172033]/80
                            px-1.5
                            py-0.5
                            text-[10px]
                            font-medium
                            text-white
                            backdrop-blur-sm
                        "
                        title={
                            service.categoryName
                        }
                    >
                        {service.categoryName ||
                            "Chưa phân loại"}
                    </span>

                    {/* ID */}
                    <span
                        className="
                            absolute
                            right-1.5
                            top-1.5
                            rounded
                            bg-white/95
                            px-1.5
                            py-0.5
                            font-mono
                            text-[10px]
                            font-semibold
                            text-[#2F416D]
                            shadow-sm
                        "
                    >
                        #{service.serviceId}
                    </span>
                </div>

                {/* CONTENT */}
                <div className="p-2">
                    <h2
                        className="
                            truncate
                            text-[13px]
                            font-semibold
                            leading-[18px]
                            text-[#172033]
                        "
                        title={
                            service.name
                        }
                    >
                        {service.name}
                    </h2>

                    <p
                        className="
                            mt-0.5
                            truncate
                            text-[11px]
                            leading-4
                            text-[#64748B]
                        "
                        title={
                            service.shortDescription ||
                            "Chưa có mô tả tóm tắt."
                        }
                    >
                        {service.shortDescription ||
                            "Chưa có mô tả tóm tắt."}
                    </p>

                    {/* PROVIDER */}
                    <div
                        className="
                            mt-1.5
                            flex
                            min-w-0
                            items-center
                            gap-1.5
                        "
                    >
                        <div
                            className="
                                flex
                                h-[22px]
                                w-[22px]
                                shrink-0
                                items-center
                                justify-center
                                overflow-hidden
                                rounded-full
                                border
                                border-[#D7E0E8]
                                bg-[#F8FAFC]
                                text-[9px]
                                font-semibold
                                text-[#587C8D]
                            "
                        >
                            {providerAvatar ? (
                                <img
                                    src={
                                        providerAvatar
                                    }
                                    alt={
                                        service.providerName
                                    }
                                    className="
                                        h-full
                                        w-full
                                        object-cover
                                    "
                                />
                            ) : (
                                (
                                    service.providerName?.[0] ??
                                    "N"
                                ).toUpperCase()
                            )}
                        </div>

                        <span
                            className="
                                min-w-0
                                flex-1
                                truncate
                                text-[11px]
                                font-medium
                                text-[#475569]
                            "
                            title={
                                service.providerName
                            }
                        >
                            {service.providerName}
                        </span>
                    </div>

                    {/* CATEGORY + PRICE */}
                    <div
                        className="
                            mt-1.5
                            flex
                            items-end
                            justify-between
                            gap-1.5
                        "
                    >
                        <p
                            className="
                                min-w-0
                                flex-1
                                truncate
                                text-[10px]
                                text-[#94A3B8]
                            "
                            title={
                                service.parentCategoryName
                            }
                        >
                            {service.parentCategoryName ||
                                "Loại hình kinh doanh"}
                        </p>

                        <p
                            className="
                                shrink-0
                                text-[12px]
                                font-semibold
                                text-[#D9485F]
                            "
                        >
                            {formatCurrency(
                                service.minPrice
                            )}
                        </p>
                    </div>

                    {/* STATISTICS */}
                    <div
                        className="
                            mt-1.5
                            flex
                            min-w-0
                            items-center
                            gap-1
                            overflow-hidden
                            border-t
                            border-[#F1F5F9]
                            pt-1.5
                            text-[10px]
                            text-[#64748B]
                        "
                    >
                        <span
                            className="
                                inline-flex
                                shrink-0
                                items-center
                                gap-0.5
                                text-[#334155]
                            "
                        >
                            <Star
                                size={10}
                                className="
                                    fill-amber-400
                                    text-amber-400
                                "
                            />

                            <span
                                className="
                                    font-medium
                                "
                            >
                                {Number(
                                    service.ratingAvg ??
                                    0
                                ).toFixed(1)}
                            </span>
                        </span>

                        <span
                            className="
                                shrink-0
                                text-[#CBD5E1]
                            "
                        >
                            ·
                        </span>

                        <span
                            className="
                                shrink-0
                            "
                        >
                            {formatCompactNumber(
                                service.bookingCount
                            )}{" "}
                            lượt đặt
                        </span>

                        <span
                            className="
                                shrink-0
                                text-[#CBD5E1]
                            "
                        >
                            ·
                        </span>

                        <span
                            className="
                                min-w-0
                                truncate
                            "
                        >
                            {formatCompactNumber(
                                service.ratingCount
                            )}{" "}
                            đánh giá
                        </span>
                    </div>
                </div>
            </button>
        </article>
    );
};

export default AdminServiceCard;
