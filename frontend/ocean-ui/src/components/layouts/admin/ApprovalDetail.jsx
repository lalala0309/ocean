import {
    ArrowLeft,
    Calendar,
    Check,
    ExternalLink,
    FileText,
    RotateCcw,
    ShieldCheck,
    Store,
    User,
    X,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import React from "react";

import {
    resolveApiUrl,
} from "../../../api/apiClient";


export default function ApprovalDetail({
    request,
    onBack,
    onApprove,
    onReject,
    renderStatusBadge,
}) {
    const [previewImage, setPreviewImage] =
        React.useState(null);

    const [zoom, setZoom] =
        React.useState(1);

    // Chỉ di chuyển ảnh bên trong khung preview
    const [imagePosition, setImagePosition] =
        React.useState({
            x: 0,
            y: 0,
        });

    const [isDragging, setIsDragging] =
        React.useState(false);

    const dragStartRef =
        React.useRef({
            x: 0,
            y: 0,
        });


    const getFileUrl = (path) => {
        if (!path) {
            return "";
        }

        return resolveApiUrl(path);
    };


    const formatDateTime = (value) => {
        if (!value) {
            return "—";
        }

        return new Date(value).toLocaleString(
            "vi-VN",
            {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            }
        );
    };


    const openPreview = (url) => {
        setZoom(1);

        setImagePosition({
            x: 0,
            y: 0,
        });

        setPreviewImage(url);
    };


    const closePreview = () => {
        setPreviewImage(null);

        setZoom(1);

        setImagePosition({
            x: 0,
            y: 0,
        });

        setIsDragging(false);
    };


    const resetPreview = () => {
        setZoom(1);

        setImagePosition({
            x: 0,
            y: 0,
        });

        setIsDragging(false);
    };


    const handleWheelZoom = (e) => {
        e.preventDefault();
        e.stopPropagation();

        setZoom((z) => {
            const next =
                z - e.deltaY * 0.001;

            return Math.min(
                4,
                Math.max(1, next)
            );
        });
    };


    const handleMouseDown = (e) => {
        if (zoom <= 1) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        setIsDragging(true);

        dragStartRef.current = {
            x:
                e.clientX
                - imagePosition.x,

            y:
                e.clientY
                - imagePosition.y,
        };
    };


    const handleMouseMove = (e) => {
        if (!isDragging) {
            return;
        }

        e.preventDefault();
        e.stopPropagation();

        setImagePosition({
            x:
                e.clientX
                - dragStartRef.current.x,

            y:
                e.clientY
                - dragStartRef.current.y,
        });
    };


    const handleMouseUp = () => {
        setIsDragging(false);
    };


    const isApproved =
        request.status === "Đã phê duyệt";

    const isRejected =
        request.status === "Đã từ chối";

    const isPending =
        request.status === "Chờ xét duyệt";

    const isIndividual =
        request.providerType === "individual";

    const isCollective =
        request.providerType === "collective";


    const FileBox = ({
        label,
        url,
    }) => {
        if (!url) {
            return (
                <div className="w-full flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                    <span className="text-[11px] font-semibold text-slate-400">
                        {label}
                    </span>

                    <span className="text-[10px] font-semibold text-slate-400">
                        Chưa có file
                    </span>
                </div>
            );
        }

        const fileUrl =
            getFileUrl(url);

        return (
            <button
                type="button"
                onClick={() =>
                    openPreview(fileUrl)
                }
                className="w-full flex items-center justify-between gap-2 rounded-lg border border-sky/30 bg-sky/10 px-3 py-2 hover:bg-sky/20 transition-all cursor-pointer"
            >
                <span className="text-[11px] font-bold text-navy">
                    {label}
                </span>

                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Đã tải lên
                    <ExternalLink size={10} />
                </span>
            </button>
        );
    };


    return (
        <div className="space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between bg-beige/10 border border-sky/20 p-3 rounded-xl">
                <button
                    onClick={onBack}
                    className="flex items-center gap-1.5 text-xs font-bold text-teal hover:text-navy cursor-pointer transition-colors"
                >
                    <ArrowLeft
                        size={13}
                        strokeWidth={2.5}
                    />
                    Quay lại danh sách
                </button>

                {renderStatusBadge(
                    request.status
                )}
            </div>


            <div className="border border-sky/30 rounded-xl bg-white p-4 space-y-3 shadow-2xs">
                <div className="border-b border-sky/20 pb-2 flex items-center gap-2 text-teal">
                    <Calendar size={15} />

                    <h3 className="text-xs font-bold uppercase tracking-wide text-navy">
                        Thời gian xử lý hồ sơ
                    </h3>
                </div>

                <div className="space-y-2.5 text-xs">
                    <InfoRow
                        label="Thời gian gửi:"
                        value={formatDateTime(
                            request.createdAt
                            || request.date
                        )}
                    />

                    {isApproved && (
                        <InfoRow
                            label="Thời gian duyệt:"
                            value={formatDateTime(
                                request.reviewedAt
                            )}
                        />
                    )}

                    {isRejected && (
                        <InfoRow
                            label="Thời gian từ chối:"
                            value={formatDateTime(
                                request.reviewedAt
                            )}
                        />
                    )}

                    {isPending && (
                        <InfoRow
                            label="Xét duyệt:"
                            value="Chưa được xét duyệt"
                        />
                    )}
                </div>
            </div>


            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Section
                    icon={
                        <User size={15} />
                    }
                    title="Thông tin chủ sở hữu"
                >
                    <InfoRow
                        label="Họ và tên:"
                        value={request.fullName}
                        strong
                    />

                    <InfoRow
                        label="Email liên hệ:"
                        value={request.email}
                        mono
                    />

                    <InfoRow
                        label="SĐT cá nhân:"
                        value={request.phone}
                    />

                    <InfoRow
                        label="Ngày sinh:"
                        value={request.dateOfBirth}
                    />

                    <InfoRow
                        label="Giới tính:"
                        value={request.gender}
                        last
                    />
                </Section>


                <Section
                    icon={
                        <Store size={15} />
                    }
                    title="Thông tin nhà cung cấp"
                >
                    <InfoRow
                        label="Tên thương hiệu:"
                        value={
                            request.providerName
                        }
                        strong
                        teal
                    />

                    <InfoRow
                        label="Hotline cơ sở:"
                        value={
                            request.shopPhone
                        }
                    />

                    <InfoRow
                        label="Hình thức vận hành:"
                        value={
                            isIndividual
                                ? "Cá nhân tự do"
                                : "Cửa tiệm / Công ty / Doanh nghiệp / Tổ chức"
                        }
                    />

                    <InfoRow
                        label="Lĩnh vực chính:"
                        value={
                            request.serviceCategoryName
                            || "Chưa có thông tin"
                        }
                        last
                    />
                </Section>
            </div>


            <div className="border border-sky/30 rounded-xl bg-white p-4 space-y-4 shadow-2xs">
                <div className="border-b border-sky/20 pb-2 flex items-center gap-2 text-teal">
                    <ShieldCheck size={15} />

                    <h3 className="text-xs font-bold uppercase tracking-wide text-navy">
                        Hồ sơ xác minh
                    </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="space-y-2.5 text-xs">
                        <InfoRow
                            label={
                                isCollective
                                    ? "CCCD người đại diện:"
                                    : "Số CCCD:"
                            }
                            value={
                                request.identityNumber
                            }
                        />

                        {isIndividual && (
                            <>
                                <InfoRow
                                    label="Số năm kinh nghiệm:"
                                    value={
                                        request.experienceYears
                                            !== null
                                            && request.experienceYears
                                            !== undefined
                                            ? `${request.experienceYears} năm`
                                            : ""
                                    }
                                />

                                <InfoRow
                                    label="Mô tả kinh nghiệm:"
                                    value={
                                        request.experienceDescription
                                        || "Chưa có thông tin"
                                    }
                                />
                            </>
                        )}

                        {isCollective && (
                            <InfoRow
                                label="Mã số thuế:"
                                value={
                                    request.taxCode
                                }
                                last
                            />
                        )}
                    </div>


                    <div className="space-y-3">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-navy">
                            <FileText size={13} />
                            File giấy tờ
                        </div>

                        <div className="grid grid-cols-1 gap-2">
                            <FileBox
                                label="Ảnh CCCD mặt trước"
                                url={
                                    request.identityFrontUrl
                                }
                            />

                            <FileBox
                                label="Ảnh CCCD mặt sau"
                                url={
                                    request.identityBackUrl
                                }
                            />

                            {isIndividual && (
                                <FileBox
                                    label="Chứng chỉ / Bằng cấp"
                                    url={
                                        request.certificateUrl
                                    }
                                />
                            )}

                            {isCollective && (
                                <FileBox
                                    label="Giấy chứng nhận đăng ký kinh doanh"
                                    url={
                                        request.businessLicenseUrl
                                    }
                                />
                            )}
                        </div>
                    </div>
                </div>
            </div>


            {isRejected
                && request.rejectReason && (
                    <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/50">
                        <p className="text-xs font-bold text-rose-700 mb-1">
                            Lý do từ chối
                        </p>

                        <p className="text-xs text-rose-800">
                            {request.rejectReason}
                        </p>
                    </div>
                )}


            {isPending && (
                <div className="pt-4 border-t border-sky/20 flex justify-end gap-2.5">
                    <button
                        onClick={() =>
                            onReject(
                                request.id
                            )
                        }
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-all cursor-pointer"
                    >
                        <X
                            size={13}
                            strokeWidth={2.5}
                        />
                        Từ chối hồ sơ
                    </button>

                    <button
                        onClick={() =>
                            onApprove(
                                request.id
                            )
                        }
                        className="inline-flex items-center gap-1.5 text-[11px] font-bold px-4 py-2 rounded-lg bg-[#4A677A] text-white hover:bg-[#3B5466] shadow-xs transition-all cursor-pointer"
                    >
                        <Check
                            size={13}
                            strokeWidth={2.5}
                        />
                        Phê duyệt & Kích hoạt
                    </button>
                </div>
            )}


            {previewImage && (
                <div
                    className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-6"
                    onClick={
                        closePreview
                    }
                >
                    <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
                        <button
                            onClick={(e) => {
                                e.stopPropagation();

                                setZoom(
                                    (z) =>
                                        Math.min(
                                            4,
                                            z + 0.25
                                        )
                                );
                            }}
                            className="h-9 w-9 flex items-center justify-center rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg"
                            title="Phóng to"
                        >
                            <ZoomIn
                                size={16}
                            />
                        </button>

                        <button
                            onClick={(e) => {
                                e.stopPropagation();

                                setZoom(
                                    (z) =>
                                        Math.max(
                                            1,
                                            z - 0.25
                                        )
                                );
                            }}
                            className="h-9 w-9 flex items-center justify-center rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg"
                            title="Thu nhỏ"
                        >
                            <ZoomOut
                                size={16}
                            />
                        </button>

                        <button
                            onClick={(e) => {
                                e.stopPropagation();

                                resetPreview();
                            }}
                            className="h-9 w-9 flex items-center justify-center rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg"
                            title="Đặt lại"
                        >
                            <RotateCcw
                                size={16}
                            />
                        </button>

                        <button
                            onClick={(e) => {
                                e.stopPropagation();

                                closePreview();
                            }}
                            className="h-9 w-9 flex items-center justify-center rounded-full bg-white/90 text-gray-700 hover:bg-white shadow-lg"
                            title="Đóng"
                        >
                            ✕
                        </button>
                    </div>


                    {/* KHUNG ẢNH ĐỨNG YÊN */}
                    <div
                        className="relative w-[85vw] h-[85vh] overflow-hidden flex items-center justify-center rounded-xl"
                        onClick={(e) =>
                            e.stopPropagation()
                        }
                        onWheel={
                            handleWheelZoom
                        }
                        onMouseMove={
                            handleMouseMove
                        }
                        onMouseUp={
                            handleMouseUp
                        }
                        onMouseLeave={
                            handleMouseUp
                        }
                    >
                        {/* ẢNH BÊN TRONG MỚI ĐƯỢC ZOOM + KÉO */}
                        <img
                            src={
                                previewImage
                            }
                            alt=""
                            draggable={false}
                            onMouseDown={
                                handleMouseDown
                            }
                            style={{
                                transform:
                                    `translate(${imagePosition.x}px, ${imagePosition.y}px) scale(${zoom})`,

                                transition:
                                    isDragging
                                        ? "none"
                                        : "transform 0.15s ease-out",

                                cursor:
                                    zoom > 1
                                        ? (
                                            isDragging
                                                ? "grabbing"
                                                : "grab"
                                        )
                                        : "default",
                            }}
                            className="max-h-full max-w-full rounded-xl shadow-2xl select-none object-contain"
                        />
                    </div>
                </div>
            )}
        </div>
    );
}


function Section({
    icon,
    title,
    children,
}) {
    return (
        <div className="border border-sky/30 rounded-xl bg-white p-4 space-y-4 shadow-2xs">
            <div className="border-b border-sky/20 pb-2 flex items-center gap-2 text-teal">
                {icon}

                <h3 className="text-xs font-bold uppercase tracking-wide text-navy">
                    {title}
                </h3>
            </div>

            <div className="space-y-2.5 text-xs">
                {children}
            </div>
        </div>
    );
}


function InfoRow({
    label,
    value,
    strong,
    mono,
    teal,
    last,
}) {
    return (
        <div
            className={`grid grid-cols-3 ${last
                ? ""
                : "border-b border-sky/5 pb-2"
                }`}
        >
            <span className="text-teal/70 font-medium">
                {label}
            </span>

            <span
                className={`col-span-2 ${strong
                    ? "font-bold"
                    : "font-medium"
                    } ${teal
                        ? "text-teal"
                        : "text-navy/80"
                    } ${mono
                        ? "font-mono"
                        : ""
                    }`}
            >
                {value || "Chưa có thông tin"}
            </span>
        </div>
    );
}
