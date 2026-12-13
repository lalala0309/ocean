import { formatApiDateTime } from "../../../../../utils/dateTime";
import {
    useState,
} from "react";


function InformationSection({
    title,
    value,
}) {
    const [
        expanded,
        setExpanded,
    ] = useState(false);

    if (!value?.trim()) {
        return null;
    }

    const isLong =
        value.length > 700;

    return (
        <div
            className="
                border-b
                border-slate-100
                py-4
                last:border-b-0
            "
        >
            <h3
                className="
                    text-sm
                    font-semibold
                    text-[#172033]
                "
            >
                {title}
            </h3>

            <div
                className={`
                    relative
                    mt-2
                    whitespace-pre-line
                    text-sm
                    leading-6
                    text-slate-600
                    ${isLong &&
                        !expanded
                        ? "max-h-[170px] overflow-hidden"
                        : ""
                    }
                `}
            >
                {value}

                {isLong &&
                    !expanded && (
                        <div
                            className="
                            absolute
                            inset-x-0
                            bottom-0
                            h-14
                            bg-gradient-to-t
                            from-white
                            to-transparent
                        "
                        />
                    )}
            </div>

            {isLong && (
                <button
                    type="button"
                    onClick={() =>
                        setExpanded(
                            (current) =>
                                !current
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
                    {expanded
                        ? "Thu gọn"
                        : "Xem đầy đủ"}
                </button>
            )}
        </div>
    );
}


function SystemRow({
    label,
    value,
}) {
    return (
        <div
            className="
                grid
                grid-cols-[max-content_minmax(0,1fr)]
                items-center
                gap-4
                border-b
                border-slate-100
                py-3
                last:border-b-0
            "
        >
            <dt
                className="
                    whitespace-nowrap
                    text-xs
                    text-slate-500
                "
            >
                {label}
            </dt>

            <dd
                className="
                    truncate
                    whitespace-nowrap
                    text-right
                    text-xs
                    font-medium
                    text-[#172033]
                "
                title={
                    value === null ||
                        value === undefined
                        ? ""
                        : String(value)
                }
            >
                {value === null ||
                    value === undefined ||
                    value === ""
                    ? "Chưa có"
                    : value}
            </dd>
        </div>
    );
}


function formatDate(
    value
) {
    if (!value) {
        return "Chưa có";
    }

    return formatApiDateTime(value);
}


export default function ServiceInformation({
    service,
    category,
}) {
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
                    grid
                    lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]
                "
            >
                <div
                    className="
                        min-w-0
                        lg:border-r
                        lg:border-slate-200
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
                            Nội dung dịch vụ
                        </h2>
                    </div>

                    <div className="px-5">
                        <InformationSection
                            title="Mô tả ngắn"
                            value={
                                service.shortDescription
                            }
                        />

                        <InformationSection
                            title="Mô tả chi tiết"
                            value={
                                service.description
                            }
                        />

                        <InformationSection
                            title="Quy trình thực hiện"
                            value={
                                service.steps
                            }
                        />

                        <InformationSection
                            title="Điều kiện áp dụng"
                            value={
                                service.condition
                            }
                        />

                        <InformationSection
                            title="Chính sách dịch vụ"
                            value={
                                service.policy
                            }
                        />

                        <InformationSection
                            title="Lưu ý"
                            value={
                                service.notes
                            }
                        />
                    </div>
                </div>

                <aside
                    className="
                        min-w-0
                        border-t
                        border-slate-200
                        lg:border-t-0
                    "
                >
                    <div
                        className="
                            border-b
                            border-slate-200
                            px-4 py-3.5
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
                            Thông tin hệ thống
                        </h2>
                    </div>

                    <dl className="px-4 py-1">
                        <SystemRow
                            label="Service ID"
                            value={
                                service.serviceId
                            }
                        />

                        <SystemRow
                            label="Category ID"
                            value={
                                service.categoryId
                            }
                        />

                        <SystemRow
                            label="Parent Category ID"
                            value={
                                category
                                    ?.parent
                                    ?.categoryId
                            }
                        />

                        <SystemRow
                            label="Provider ID"
                            value={
                                category?.providerId
                            }
                        />

                        <SystemRow
                            label="Trạng thái"
                            value={
                                service.isActive
                                    ? "Đang hoạt động"
                                    : "Ngừng hoạt động"
                            }
                        />

                        <SystemRow
                            label="Ngày tạo"
                            value={formatDate(
                                service.createdAt
                            )}
                        />

                        <SystemRow
                            label="Cập nhật"
                            value={formatDate(
                                service.updatedAt
                            )}
                        />
                    </dl>
                </aside>
            </div>
        </section>
    );
}
