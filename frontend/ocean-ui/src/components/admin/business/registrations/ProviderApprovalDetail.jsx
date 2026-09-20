import {
    useEffect,
    useState,
} from "react";

import {
    ArrowLeft,
    X,
} from "lucide-react";

/*
 * =========================================================
 * STATUS
 * =========================================================
 */

function StatusBadge({
    status,
}) {
    const config = {
        "Chờ xét duyệt": {
            label:
                "Chờ duyệt",
            className:
                "border-amber-200 bg-amber-50 text-amber-700",
        },

        "Đã phê duyệt": {
            label:
                "Đã duyệt",
            className:
                "border-emerald-200 bg-emerald-50 text-emerald-700",
        },

        "Đã từ chối": {
            label:
                "Từ chối",
            className:
                "border-rose-200 bg-rose-50 text-rose-700",
        },
    };

    const item =
        config[status];

    if (!item) {
        return null;
    }

    return (
        <span
            className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-semibold ${item.className}`}
        >
            {
                item.label
            }
        </span>
    );
}

/*
 * =========================================================
 * INFO LINE
 * =========================================================
 */

function InfoLine({
    label,
    value,
    full = false,
}) {
    return (
        <div
            className={`${full ? "col-span-full" : ""} min-w-0 text-[13px] leading-5`}
        >
            <span className="font-semibold text-slate-600">
                {label}:
            </span>{" "}

            <span className="font-medium text-navy">
                {value ||
                    "—"}
            </span>
        </div>
    );
}

/*
 * =========================================================
 * INFO BLOCK
 * =========================================================
 */

function InfoBlock({
    title,
    children,
    right = false,
}) {
    return (
        <section
            className={`
                min-w-0
                ${right
                    ? "border-t border-sky lg:border-l lg:border-t-0"
                    : ""
                }
            `}
        >
            <div className="border-b border-sky bg-slate-50/60 px-3 py-2">
                <h3 className="text-[12px] font-bold text-navy">
                    {title}
                </h3>
            </div>

            <div className="grid grid-cols-1 gap-x-5 gap-y-1 px-3 py-2.5 xl:grid-cols-2">
                {
                    children
                }
            </div>
        </section>
    );
}

/*
 * =========================================================
 * DOCUMENT
 * =========================================================
 */

function DocumentPreview({
    label,
    url,
    onPreview,
}) {
    const [
        failed,
        setFailed,
    ] =
        useState(false);

    useEffect(
        () => {
            setFailed(
                false
            );
        },
        [url]
    );

    const isPdf =
        /\.pdf(?:$|\?)/i.test(
            url || ""
        );

    return (
        <div className="min-w-0">
            <p className="mb-1 text-[11px] font-semibold text-slate-600">
                {label}
            </p>

            {!url ||
                failed ? (
                <div className="flex h-[150px] items-center justify-center rounded-md border border-sky bg-slate-50 px-2 text-center text-[11px] text-teal">
                    {failed
                        ? "Không tải được tài liệu"
                        : "Chưa có tài liệu"}
                </div>
            ) : isPdf ? (
                <button
                    type="button"
                    onClick={() =>
                        onPreview({
                            label,
                            url,
                            isPdf:
                                true,
                        })
                    }
                    className="flex h-[150px] w-full items-center justify-center rounded-md border border-sky bg-slate-50 text-[12px] font-semibold text-navy hover:border-teal"
                >
                    Xem tài liệu
                    PDF
                </button>
            ) : (
                <button
                    type="button"
                    onClick={() =>
                        onPreview({
                            label,
                            url,
                            isPdf:
                                false,
                        })
                    }
                    className="block h-[150px] w-full overflow-hidden rounded-md border border-sky bg-slate-50 p-1 hover:border-teal"
                >
                    <img
                        src={
                            url
                        }
                        alt={
                            label
                        }
                        onError={() =>
                            setFailed(
                                true
                            )
                        }
                        className="h-full w-full object-contain"
                    />
                </button>
            )}
        </div>
    );
}

/*
 * =========================================================
 * PREVIEW MODAL
 * =========================================================
 */

function PreviewModal({
    preview,
    onClose,
}) {
    if (!preview) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-4"
            onClick={
                onClose
            }
        >
            <div
                className="max-h-[92vh] max-w-[94vw] overflow-hidden rounded-md bg-white shadow-2xl"
                onClick={(
                    event
                ) =>
                    event.stopPropagation()
                }
            >
                <div className="flex h-10 items-center justify-between border-b border-sky px-3">
                    <span className="text-[13px] font-semibold text-navy">
                        {
                            preview.label
                        }
                    </span>

                    <button
                        type="button"
                        onClick={
                            onClose
                        }
                        className="flex h-7 w-7 items-center justify-center rounded text-teal hover:bg-beige"
                    >
                        <X
                            size={
                                15
                            }
                        />
                    </button>
                </div>

                <div className="flex max-h-[calc(92vh-40px)] min-h-[300px] min-w-[300px] items-center justify-center bg-slate-100 p-2">
                    {preview.isPdf ? (
                        <iframe
                            src={
                                preview.url
                            }
                            title={
                                preview.label
                            }
                            className="h-[80vh] w-[80vw] bg-white"
                        />
                    ) : (
                        <img
                            src={
                                preview.url
                            }
                            alt={
                                preview.label
                            }
                            className="max-h-[calc(92vh-56px)] max-w-[90vw] object-contain"
                        />
                    )}
                </div>
            </div>
        </div>
    );
}

/*
 * =========================================================
 * REJECT MODAL
 * =========================================================
 */

function RejectModal({
    open,
    loading,
    onClose,
    onConfirm,
}) {
    const [
        reason,
        setReason,
    ] =
        useState("");

    useEffect(
        () => {
            if (!open) {
                setReason(
                    ""
                );
            }
        },
        [open]
    );

    if (!open) {
        return null;
    }

    return (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-navy/20 p-4">
            <div className="w-full max-w-[420px] rounded-md border border-sky bg-white shadow-lg">
                <div className="flex h-10 items-center justify-between border-b border-sky px-3">
                    <h3 className="text-[13px] font-bold text-navy">
                        Từ chối hồ sơ
                    </h3>

                    <button
                        type="button"
                        onClick={
                            onClose
                        }
                        className="text-teal hover:text-navy"
                    >
                        <X
                            size={
                                15
                            }
                        />
                    </button>
                </div>

                <div className="p-3">
                    <textarea
                        rows={
                            3
                        }
                        value={
                            reason
                        }
                        onChange={(
                            event
                        ) =>
                            setReason(
                                event
                                    .target
                                    .value
                            )
                        }
                        placeholder="Nhập lý do từ chối..."
                        className="w-full resize-none rounded-md border border-sky px-3 py-2 text-[13px] text-navy outline-none focus:border-navy"
                    />

                    <div className="mt-2 flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={
                                onClose
                            }
                            className="h-8 rounded-md border border-sky px-3 text-[11px] font-semibold text-navy hover:bg-beige"
                        >
                            Hủy
                        </button>

                        <button
                            type="button"
                            disabled={
                                loading ||
                                !reason.trim()
                            }
                            onClick={() =>
                                onConfirm(
                                    reason.trim()
                                )
                            }
                            className="h-8 rounded-md bg-rose-600 px-3 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                            {loading
                                ? "Đang xử lý..."
                                : "Xác nhận"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

/*
 * =========================================================
 * DETAIL
 * =========================================================
 */

export default function ProviderApprovalDetail({
    request,
    onBack,
    onApprove,
    onReject,
    approvingId,
    rejectingId,
}) {
    const [
        preview,
        setPreview,
    ] =
        useState(null);

    const [
        rejectOpen,
        setRejectOpen,
    ] =
        useState(false);

    useEffect(
        () => {
            setPreview(
                null
            );

            setRejectOpen(
                false
            );
        },
        [
            request?.id,
        ]
    );

    if (!request) {
        return (
            <div className="flex h-full items-center justify-center bg-white">
                <div className="text-center">
                    <p className="text-[14px] font-semibold text-navy">
                        Chọn một hồ sơ
                    </p>

                    <p className="mt-1 text-[12px] text-teal">
                        Thông tin hồ sơ
                        sẽ hiển thị tại
                        đây.
                    </p>
                </div>
            </div>
        );
    }

    const pending =
        request.status ===
        "Chờ xét duyệt";

    const approving =
        Number(
            approvingId
        ) ===
        Number(
            request.id
        );

    const rejecting =
        Number(
            rejectingId
        ) ===
        Number(
            request.id
        );

    const busy =
        approving ||
        rejecting;

    const extraDocument =
        request.providerType ===
            "INDIVIDUAL"
            ? request.certificateUrl
                ? {
                    label:
                        "Chứng chỉ chuyên môn",
                    url:
                        request.certificateUrl,
                }
                : null
            : request.businessLicenseUrl
                ? {
                    label:
                        "Giấy phép kinh doanh",
                    url:
                        request.businessLicenseUrl,
                }
                : null;

    return (
        <div className="relative flex h-full min-h-0 flex-col bg-white">
            {/* HEADER */}
            <header className="flex h-[50px] shrink-0 items-center gap-2 border-b border-sky px-3">
                <button
                    type="button"
                    onClick={
                        onBack
                    }
                    className="flex h-7 w-7 items-center justify-center rounded text-teal hover:bg-beige lg:hidden"
                >
                    <ArrowLeft
                        size={
                            15
                        }
                    />
                </button>

                <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                        <h2 className="truncate text-[14px] font-bold text-navy">
                            HS
                            {
                                request.id
                            }{" "}
                            ·{" "}
                            {
                                request.providerName
                            }
                        </h2>

                        <StatusBadge
                            status={
                                request.status
                            }
                        />
                    </div>

                    <p className="mt-0.5 truncate text-[11px] text-teal">
                        {
                            request.fullName
                        }{" "}
                        · Gửi{" "}
                        {
                            request.createdAtLabel
                        }
                    </p>
                </div>
            </header>

            {/* BODY */}
            <div className="min-h-0 flex-1 overflow-y-auto p-2.5">
                {/* INFORMATION */}
                <div className="grid overflow-hidden rounded-md border border-sky lg:grid-cols-2">
                    <InfoBlock title="Thông tin chủ sở hữu">
                        <InfoLine
                            label="Họ tên"
                            value={
                                request.fullName
                            }
                        />

                        <InfoLine
                            label="Email"
                            value={
                                request.email
                            }
                        />

                        <InfoLine
                            label="Số điện thoại"
                            value={
                                request.phone
                            }
                        />

                        <InfoLine
                            label="Ngày sinh"
                            value={
                                request.dateOfBirth
                            }
                        />

                        <InfoLine
                            label="Giới tính"
                            value={
                                request.genderLabel
                            }
                        />

                        <InfoLine
                            label="Số CCCD"
                            value={
                                request.identityNumber
                            }
                        />
                    </InfoBlock>

                    <InfoBlock
                        title="Thông tin đăng ký kinh doanh"
                        right
                    >
                        <InfoLine
                            label="Tên thương hiệu"
                            value={
                                request.providerName
                            }
                        />

                        <InfoLine
                            label="Loại nhà cung cấp"
                            value={
                                request.providerTypeLabel
                            }
                        />

                        <InfoLine
                            label="Điện thoại cơ sở"
                            value={
                                request.shopPhone
                            }
                        />

                        <InfoLine
                            label="Lĩnh vực"
                            value={
                                request.serviceCategoryName
                            }
                        />

                        {request.providerType ===
                            "INDIVIDUAL" && (
                                <InfoLine
                                    label="Kinh nghiệm"
                                    value={
                                        request.experienceYears !=
                                            null
                                            ? `${request.experienceYears} năm`
                                            : "—"
                                    }
                                />
                            )}

                        {request.providerType ===
                            "ORGANIZATION" && (
                                <InfoLine
                                    label="Mã số thuế"
                                    value={
                                        request.taxCode
                                    }
                                />
                            )}

                        {request.experienceDescription && (
                            <InfoLine
                                label="Mô tả kinh nghiệm"
                                value={
                                    request.experienceDescription
                                }
                                full
                            />
                        )}
                    </InfoBlock>
                </div>

                {/* REJECT REASON */}
                {request.status ===
                    "Đã từ chối" &&
                    request.rejectReason && (
                        <div className="mt-2 rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[12px] text-rose-700">
                            <span className="font-semibold">
                                Lý do từ
                                chối:
                            </span>{" "}
                            {
                                request.rejectReason
                            }
                        </div>
                    )}

                {/* DOCUMENT */}
                <section className="mt-2 rounded-md border border-sky">
                    <div className="border-b border-sky bg-slate-50/60 px-3 py-2">
                        <h3 className="text-[12px] font-bold text-navy">
                            Giấy tờ xác minh
                        </h3>
                    </div>

                    <div
                        className={`grid gap-2 p-2.5 ${extraDocument
                            ? "grid-cols-1 sm:grid-cols-3"
                            : "grid-cols-1 sm:grid-cols-2"
                            }`}
                    >
                        <DocumentPreview
                            label="CCCD mặt trước"
                            url={
                                request.identityFrontUrl
                            }
                            onPreview={
                                setPreview
                            }
                        />

                        <DocumentPreview
                            label="CCCD mặt sau"
                            url={
                                request.identityBackUrl
                            }
                            onPreview={
                                setPreview
                            }
                        />

                        {extraDocument && (
                            <DocumentPreview
                                label={
                                    extraDocument.label
                                }
                                url={
                                    extraDocument.url
                                }
                                onPreview={
                                    setPreview
                                }
                            />
                        )}
                    </div>
                </section>
            </div>

            {/* ACTION BAR */}
            {pending && (
                <footer className="flex h-[46px] shrink-0 items-center justify-end gap-2 border-t border-sky px-3">
                    <button
                        type="button"
                        disabled={
                            busy
                        }
                        onClick={() =>
                            setRejectOpen(
                                true
                            )
                        }
                        className="h-8 rounded-md border border-rose-200 bg-white px-4 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                        Từ chối
                    </button>

                    <button
                        type="button"
                        disabled={
                            busy
                        }
                        onClick={() => {
                            if (
                                window.confirm(
                                    `Phê duyệt hồ sơ HS${request.id}?`
                                )
                            ) {
                                onApprove(
                                    request.id
                                );
                            }
                        }}
                        className="h-8 rounded-md bg-navy px-4 text-[11px] font-semibold text-white hover:bg-teal disabled:opacity-50"
                    >
                        {approving
                            ? "Đang xử lý..."
                            : "Phê duyệt"}
                    </button>
                </footer>
            )}

            <RejectModal
                open={
                    rejectOpen
                }
                loading={
                    rejecting
                }
                onClose={() =>
                    setRejectOpen(
                        false
                    )
                }
                onConfirm={(
                    reason
                ) =>
                    onReject(
                        request.id,
                        reason
                    )
                }
            />

            <PreviewModal
                preview={
                    preview
                }
                onClose={() =>
                    setPreview(
                        null
                    )
                }
            />
        </div>
    );
}
