import { formatApiDate } from "../../../../../utils/dateTime";
import {
    Image as ImageIcon,
    Star,
    ThumbsUp,
    UserRound,
} from "lucide-react";


function formatDate(
    value
) {
    if (!value) {
        return "";
    }

    return formatApiDate(value);
}


function RatingStars({
    rating,
    size = 13,
}) {
    return (
        <div
            className="
                flex items-center
                gap-0.5
            "
        >
            {[1, 2, 3, 4, 5].map(
                (star) => (
                    <Star
                        key={
                            star
                        }
                        size={size}
                        className={
                            star <=
                                rating
                                ? "text-amber-500"
                                : "text-slate-300"
                        }
                        fill={
                            star <=
                                rating
                                ? "currentColor"
                                : "none"
                        }
                    />
                )
            )}
        </div>
    );
}


function RatingLine({
    star,
    count,
    total,
}) {
    const percent =
        total > 0
            ? Math.min(
                100,
                (Number(count) /
                    Number(total)) *
                100
            )
            : 0;

    return (
        <div
            className="
                grid
                grid-cols-[34px_minmax(0,1fr)_28px]
                items-center
                gap-2
            "
        >
            <span
                className="
                    whitespace-nowrap
                    text-xs
                    text-slate-500
                "
            >
                {star} ★
            </span>

            <div
                className="
                    h-1.5
                    overflow-hidden
                    rounded-full
                    bg-slate-100
                "
            >
                <div
                    className="
                        h-full
                        bg-[#2F416D]
                    "
                    style={{
                        width: `${percent}%`,
                    }}
                />
            </div>

            <span
                className="
                    text-right
                    text-xs
                    text-slate-400
                "
            >
                {count}
            </span>
        </div>
    );
}


function getPackageName(
    review,
    packages
) {
    if (
        review.packageName?.trim()
    ) {
        return review.packageName;
    }

    if (
        review.packageId === null ||
        review.packageId ===
        undefined
    ) {
        return "Không có gói dịch vụ";
    }

    const found =
        packages.find(
            (item) =>
                Number(
                    item.packageId
                ) ===
                Number(
                    review.packageId
                )
        );

    return (
        found?.name ||
        "Không xác định gói dịch vụ"
    );
}


function ReviewItem({
    review,
    packages,
}) {
    const reviewerName =
        review.reviewerName?.trim() ||
        "Người dùng";

    const packageName =
        getPackageName(
            review,
            packages
        );

    return (
        <article
            className="
                border-b
                border-slate-100
                px-5 py-4
                last:border-b-0
            "
        >
            <div
                className="
                    flex
                    items-start
                    gap-3
                "
            >
                <div
                    className="
                        flex h-9 w-9
                        shrink-0
                        items-center
                        justify-center
                        rounded-full
                        bg-slate-100
                        text-slate-500
                    "
                >
                    <UserRound
                        size={17}
                    />
                </div>

                <div
                    className="
                        min-w-0
                        flex-1
                    "
                >
                    <div
                        className="
                            flex
                            items-start
                            justify-between
                            gap-3
                        "
                    >
                        <div className="min-w-0">
                            <p
                                className="
                                    truncate
                                    text-sm
                                    font-semibold
                                    text-[#172033]
                                "
                            >
                                {reviewerName}
                                {" - "}
                                <span
                                    className="
                                        font-medium
                                        text-slate-500
                                    "
                                >
                                    #{review.userId}
                                </span>
                            </p>

                            <div
                                className="
                                    mt-1
                                    flex flex-wrap
                                    items-center
                                    gap-x-3 gap-y-1
                                "
                            >
                                <RatingStars
                                    rating={
                                        review.rating
                                    }
                                />

                                <span
                                    className="
                                        text-xs
                                        text-slate-500
                                    "
                                >
                                    {packageName}
                                </span>
                            </div>
                        </div>

                        <span
                            className="
                                shrink-0
                                whitespace-nowrap
                                text-xs
                                text-slate-400
                            "
                        >
                            {formatDate(
                                review.createdAt
                            )}
                        </span>
                    </div>

                    <p
                        className="
                            mt-3
                            text-sm
                            leading-6
                            text-slate-600
                        "
                    >
                        {review.comment?.trim()
                            ? review.comment
                            : "Không có nội dung"}
                    </p>

                    {review.images?.length >
                        0 && (
                            <div
                                className="
                                mt-3
                                flex flex-wrap
                                gap-2
                            "
                            >
                                {review.images.map(
                                    (
                                        image
                                    ) => (
                                        <img
                                            key={
                                                image.imageId
                                            }
                                            src={
                                                image.imageUrl
                                            }
                                            alt=""
                                            className="
                                            h-16 w-16
                                            rounded-md
                                            border border-slate-200
                                            object-cover
                                        "
                                        />
                                    )
                                )}
                            </div>
                        )}

                    {review.reply && (
                        <div
                            className="
                                mt-3
                                rounded-md
                                bg-slate-50
                                px-3 py-2.5
                            "
                        >
                            <p
                                className="
                                    text-xs
                                    font-semibold
                                    text-slate-700
                                "
                            >
                                Phản hồi từ nhà cung cấp
                            </p>

                            <p
                                className="
                                    mt-1
                                    text-sm
                                    leading-5
                                    text-slate-600
                                "
                            >
                                {review.reply
                                    .replyContent
                                    ?.trim()
                                    ? review.reply
                                        .replyContent
                                    : "Không có nội dung"}
                            </p>
                        </div>
                    )}

                    <div
                        className="
                            mt-3
                            flex items-center
                            gap-1.5
                            text-xs
                            text-slate-500
                        "
                    >
                        <ThumbsUp
                            size={13}
                        />

                        <span>
                            {review.helpfulCount ??
                                0}{" "}
                            người thấy hữu ích
                        </span>
                    </div>
                </div>
            </div>
        </article>
    );
}


export default function ServiceReviews({
    service,
    reviews = [],
    packages = [],
    filters,
    onFiltersChange,
}) {
    const total =
        Number(
            service.ratingCount ??
            0
        );

    const filteredReviews =
        reviews.filter(
            (review) => {
                if (
                    filters.rating !==
                    "ALL" &&
                    Number(
                        review.rating
                    ) !==
                    Number(
                        filters.rating
                    )
                ) {
                    return false;
                }

                if (
                    filters.hasImages &&
                    !review.images
                        ?.length
                ) {
                    return false;
                }

                if (
                    filters.packageId !==
                    "ALL" &&
                    Number(
                        review.packageId
                    ) !==
                    Number(
                        filters.packageId
                    )
                ) {
                    return false;
                }

                return true;
            }
        );

    return (
        <div
            className="
                grid gap-2
                xl:grid-cols-[minmax(260px,2fr)_minmax(0,5fr)]
            "
        >
            <aside
                className="
                    self-start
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
                        px-4 py-3
                    "
                >
                    <h2
                        className="
                            text-sm
                            font-semibold
                            text-[#172033]
                        "
                    >
                        Tổng quan đánh giá
                    </h2>
                </div>

                <div className="p-4">
                    <div
                        className="
                            flex
                            items-end
                            gap-2
                        "
                    >
                        <span
                            className="
                                text-[30px]
                                font-semibold
                                leading-none
                                text-[#172033]
                            "
                        >
                            {Number(
                                service.ratingAvg ??
                                0
                            ).toFixed(
                                1
                            )}
                        </span>

                        <span
                            className="
                                pb-0.5
                                text-sm
                                text-slate-400
                            "
                        >
                            / 5
                        </span>
                    </div>

                    <div className="mt-2">
                        <RatingStars
                            rating={Math.round(
                                Number(
                                    service.ratingAvg ??
                                    0
                                )
                            )}
                            size={14}
                        />
                    </div>

                    <p
                        className="
                            mt-1.5
                            text-xs
                            text-slate-500
                        "
                    >
                        {total} đánh giá
                    </p>

                    <div
                        className="
                            mt-4
                            space-y-2
                        "
                    >
                        <RatingLine
                            star={5}
                            count={
                                service.rating5Count ??
                                0
                            }
                            total={
                                total
                            }
                        />

                        <RatingLine
                            star={4}
                            count={
                                service.rating4Count ??
                                0
                            }
                            total={
                                total
                            }
                        />

                        <RatingLine
                            star={3}
                            count={
                                service.rating3Count ??
                                0
                            }
                            total={
                                total
                            }
                        />

                        <RatingLine
                            star={2}
                            count={
                                service.rating2Count ??
                                0
                            }
                            total={
                                total
                            }
                        />

                        <RatingLine
                            star={1}
                            count={
                                service.rating1Count ??
                                0
                            }
                            total={
                                total
                            }
                        />
                    </div>
                </div>

                <div
                    className="
                        border-t
                        border-slate-200
                        px-4 py-4
                    "
                >
                    <h3
                        className="
                            text-xs
                            font-semibold
                            text-[#172033]
                        "
                    >
                        Bộ lọc
                    </h3>

                    <div
                        className="
                            mt-3
                            space-y-3
                        "
                    >
                        <div>
                            <label
                                className="
                                    text-xs
                                    text-slate-500
                                "
                            >
                                Số sao
                            </label>

                            <select
                                value={
                                    filters.rating
                                }
                                onChange={(
                                    event
                                ) =>
                                    onFiltersChange({
                                        ...filters,

                                        rating:
                                            event
                                                .target
                                                .value,
                                    })
                                }
                                className="
                                    mt-1
                                    h-9 w-full
                                    rounded-md
                                    border border-slate-200
                                    bg-white
                                    px-2.5
                                    text-sm
                                    text-slate-700
                                    outline-none
                                    focus:border-[#587C8D]
                                "
                            >
                                <option value="ALL">
                                    Tất cả
                                </option>

                                <option value="5">
                                    5 sao
                                </option>

                                <option value="4">
                                    4 sao
                                </option>

                                <option value="3">
                                    3 sao
                                </option>

                                <option value="2">
                                    2 sao
                                </option>

                                <option value="1">
                                    1 sao
                                </option>
                            </select>
                        </div>

                        <div>
                            <label
                                className="
                                    text-xs
                                    text-slate-500
                                "
                            >
                                Gói dịch vụ
                            </label>

                            <select
                                value={
                                    filters.packageId
                                }
                                onChange={(
                                    event
                                ) =>
                                    onFiltersChange({
                                        ...filters,

                                        packageId:
                                            event
                                                .target
                                                .value,
                                    })
                                }
                                className="
                                    mt-1
                                    h-9 w-full
                                    rounded-md
                                    border border-slate-200
                                    bg-white
                                    px-2.5
                                    text-sm
                                    text-slate-700
                                    outline-none
                                    focus:border-[#587C8D]
                                "
                            >
                                <option value="ALL">
                                    Tất cả gói dịch vụ
                                </option>

                                {packages.map(
                                    (
                                        item
                                    ) => (
                                        <option
                                            key={
                                                item.packageId
                                            }
                                            value={
                                                item.packageId
                                            }
                                        >
                                            {
                                                item.name
                                            }
                                        </option>
                                    )
                                )}
                            </select>
                        </div>

                        <label
                            className="
                                flex
                                cursor-pointer
                                items-center
                                gap-2
                                text-sm
                                text-slate-600
                            "
                        >
                            <input
                                type="checkbox"
                                checked={
                                    filters.hasImages
                                }
                                onChange={(
                                    event
                                ) =>
                                    onFiltersChange({
                                        ...filters,

                                        hasImages:
                                            event
                                                .target
                                                .checked,
                                    })
                                }
                                className="
                                    h-4 w-4
                                    accent-[#2F416D]
                                "
                            />

                            <ImageIcon
                                size={14}
                            />

                            Có hình ảnh
                        </label>

                        <button
                            type="button"
                            onClick={() =>
                                onFiltersChange({
                                    rating:
                                        "ALL",

                                    packageId:
                                        "ALL",

                                    hasImages:
                                        false,
                                })
                            }
                            className="
                                text-xs
                                font-medium
                                text-[#2F416D]
                                hover:underline
                            "
                        >
                            Xóa bộ lọc
                        </button>
                    </div>
                </div>
            </aside>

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
                        flex
                        items-center
                        justify-between
                        gap-4
                        border-b
                        border-slate-200
                        px-5 py-3
                    "
                >
                    <div>
                        <h2
                            className="
                                text-sm
                                font-semibold
                                text-[#172033]
                            "
                        >
                            Danh sách đánh giá
                        </h2>

                        <p
                            className="
                                mt-0.5
                                text-xs
                                text-slate-500
                            "
                        >
                            {
                                filteredReviews.length
                            }{" "}
                            đánh giá
                        </p>
                    </div>
                </div>

                {filteredReviews.length ===
                    0 ? (
                    <div
                        className="
                            px-5 py-10
                            text-center
                            text-sm
                            text-slate-500
                        "
                    >
                        Không có đánh giá phù hợp.
                    </div>
                ) : (
                    <div>
                        {filteredReviews.map(
                            (
                                review
                            ) => (
                                <ReviewItem
                                    key={
                                        review.reviewId
                                    }
                                    review={
                                        review
                                    }
                                    packages={
                                        packages
                                    }
                                />
                            )
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}
