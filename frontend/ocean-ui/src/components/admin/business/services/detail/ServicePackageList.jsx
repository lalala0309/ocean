function formatMoney(
    value
) {
    if (
        value === null ||
        value === undefined
    ) {
        return "Chưa có";
    }

    return `${Number(
        value
    ).toLocaleString(
        "vi-VN"
    )}đ`;
}


export default function ServicePackageList({
    packages = [],
    discounts = [],
    serviceId,
}) {
    if (!packages.length) {
        return (
            <div
                className="
                    rounded-lg
                    border border-slate-200
                    bg-white
                    p-8
                    text-center
                    text-sm
                    text-slate-500
                "
            >
                Chưa có gói dịch vụ.
            </div>
        );
    }

    return (
        <section
            className="
                overflow-hidden
                rounded-lg
                border border-slate-200
                bg-white
            "
        >
            <div
                className="
                    border-b
                    border-slate-200
                    px-5 py-3.5
                "
            >
                <h2
                    className="
                        text-sm
                        font-semibold
                        text-[#172033]
                    "
                >
                    Danh sách gói dịch vụ
                </h2>
            </div>

            <div className="overflow-x-auto">
                <table
                    className="
                        w-full
                        min-w-[850px]
                        text-left
                        text-sm
                    "
                >
                    <thead
                        className="
                            border-b
                            border-slate-200
                            bg-slate-50
                            text-xs
                            font-medium
                            text-slate-500
                        "
                    >
                        <tr>
                            <th className="px-4 py-3">
                                Gói dịch vụ
                            </th>

                            <th className="px-4 py-3">
                                Giá
                            </th>

                            <th className="px-4 py-3">
                                Thời lượng
                            </th>

                            <th className="px-4 py-3">
                                Đơn vị
                            </th>

                            <th className="px-4 py-3">
                                Đánh giá
                            </th>

                            <th className="px-4 py-3">
                                Lượt đặt
                            </th>

                            <th className="px-4 py-3">
                                Trạng thái
                            </th>
                        </tr>
                    </thead>

                    <tbody
                        className="
                            divide-y
                            divide-slate-100
                        "
                    >
                        {packages.map(
                            (item) => {
                                const relatedDiscounts =
                                    discounts.filter(
                                        (
                                            discount
                                        ) =>
                                            (
                                                discount.scope ===
                                                "SERVICE" &&
                                                Number(
                                                    discount.serviceId
                                                ) ===
                                                Number(
                                                    serviceId
                                                )
                                            ) ||
                                            (
                                                discount.scope ===
                                                "PACKAGE" &&
                                                Number(
                                                    discount.packageId
                                                ) ===
                                                Number(
                                                    item.packageId
                                                )
                                            )
                                    );

                                return (
                                    <tr
                                        key={
                                            item.packageId
                                        }
                                        className="
                                            align-top
                                            hover:bg-slate-50/60
                                        "
                                    >
                                        <td
                                            className="
                                                max-w-[400px]
                                                px-4 py-3.5
                                            "
                                        >
                                            <p
                                                className="
                                                    font-medium
                                                    text-[#172033]
                                                "
                                            >
                                                {
                                                    item.name
                                                }
                                            </p>

                                            {item.description && (
                                                <p
                                                    className="
                                                        mt-1
                                                        text-xs
                                                        leading-5
                                                        text-slate-500
                                                    "
                                                >
                                                    {
                                                        item.description
                                                    }
                                                </p>
                                            )}

                                            {relatedDiscounts.length >
                                                0 && (
                                                    <div
                                                        className="
                                                        mt-2
                                                        space-y-1
                                                        text-xs
                                                        text-slate-500
                                                    "
                                                    >
                                                        {relatedDiscounts.map(
                                                            (
                                                                discount
                                                            ) => (
                                                                <div
                                                                    key={
                                                                        discount.packageDiscountId
                                                                    }
                                                                >
                                                                    Khuyến mãi:{" "}

                                                                    <span
                                                                        className="
                                                                        font-medium
                                                                        text-slate-700
                                                                    "
                                                                    >
                                                                        {discount.discountType ===
                                                                            "PERCENT"
                                                                            ? `${discount.value}%`
                                                                            : formatMoney(
                                                                                discount.value
                                                                            )}
                                                                    </span>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}
                                        </td>

                                        <td
                                            className="
                                                whitespace-nowrap
                                                px-4 py-3.5
                                                font-medium
                                                text-slate-700
                                            "
                                        >
                                            {formatMoney(
                                                item.basePrice
                                            )}
                                        </td>

                                        <td
                                            className="
                                                whitespace-nowrap
                                                px-4 py-3.5
                                                text-slate-600
                                            "
                                        >
                                            {
                                                item.durationMinutes
                                            }{" "}
                                            phút
                                        </td>

                                        <td
                                            className="
                                                px-4 py-3.5
                                                text-slate-600
                                            "
                                        >
                                            {item.unit ||
                                                "Chưa có"}
                                        </td>

                                        <td
                                            className="
                                                whitespace-nowrap
                                                px-4 py-3.5
                                                text-slate-600
                                            "
                                        >
                                            {Number(
                                                item.ratingAvg ??
                                                0
                                            ).toFixed(
                                                1
                                            )}

                                            {" ("}

                                            {item.ratingCount ??
                                                0}

                                            {")"}
                                        </td>

                                        <td
                                            className="
                                                px-4 py-3.5
                                                text-slate-600
                                            "
                                        >
                                            {item.bookingCount ??
                                                0}
                                        </td>

                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`
                                                    whitespace-nowrap
                                                    rounded-md
                                                    px-2 py-1
                                                    text-xs
                                                    font-medium
                                                    ${item.isActive
                                                        ? "bg-emerald-50 text-emerald-700"
                                                        : "bg-slate-100 text-slate-600"
                                                    }
                                                `}
                                            >
                                                {item.isActive
                                                    ? "Hoạt động"
                                                    : "Ngừng"}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            }
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
