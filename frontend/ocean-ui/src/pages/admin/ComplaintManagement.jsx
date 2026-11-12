import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    Ban,
    CheckCircle2,
    Clock,
    FileText,
    ShieldCheck,
    X,
} from "lucide-react";

import { useEffect, useState } from "react";

import ComplaintDetail, {
    GalleryModal,
    ZoomModal,
} from "../../components/layouts/admin/ComplaintDetail";

import {
    decideAdminComplaint,
    getAdminComplaintDetail,
    getAdminComplaints,
} from "../../api/ComplaintApi";

import { API_BASE_URL } from "../../api/apiClient";

const ComplaintManagement = () => {
    const [statusTab, setStatusTab] = useState("Chờ xử lý");
    const [viewId, setViewId] = useState(null);

    const [isGalleryOpen, setIsGalleryOpen] = useState(false);
    const [galleryImages, setGalleryImages] = useState([]);
    const [activeZoomImage, setActiveZoomImage] = useState(null);

    const [complaints, setComplaints] = useState([]);
    const [loading, setLoading] = useState(true);

    const [decisionOpen, setDecisionOpen] = useState(false);
    const [decision, setDecision] = useState(
        "APPROVED_COMPLAINT"
    );

    const [providerAction, setProviderAction] = useState(
        "RECORD_VIOLATION"
    );

    const [decisionNote, setDecisionNote] = useState("");
    const [decisionLoading, setDecisionLoading] =
        useState(false);

    const [suspendDays, setSuspendDays] = useState(7);

    const STATUS_MAP = {
        NEW: "Chờ xử lý",
        UNDER_REVIEW: "Đang xử lý",
        RESOLVED: "Đã giải quyết",
        REJECTED: "Đã từ chối",
    };

    const PRIORITY_MAP = {
        LOW: "Thấp",
        MEDIUM: "Trung bình",
        HIGH: "Cao",
        URGENT: "Khẩn cấp",
    };

    const resolveApiUrl = (url) => {
        if (!url) return "";

        if (
            url.startsWith("http://") ||
            url.startsWith("https://") ||
            url.startsWith("blob:") ||
            url.startsWith("data:")
        ) {
            return url;
        }

        return `${API_BASE_URL}${url}`;
    };

    const toImageUrls = (evidences = []) =>
        evidences
            .map((e) => resolveApiUrl(e.fileUrl))
            .filter(Boolean);

    const mapComplaint = (item) => ({
        id: `KN${item.complaintId}`,

        complaintId: item.complaintId,

        customer: item.customerName,

        provider: item.providerName,

        providerType: item.providerType,

        reason: item.description,

        title: item.title,

        date: item.createdAt
            ? new Date(
                item.createdAt
            ).toLocaleDateString("vi-VN")
            : "-",

        received: item.createdAt
            ? new Date(
                item.createdAt
            ).toLocaleString("vi-VN")
            : "-",

        status:
            STATUS_MAP[item.status] ||
            item.status,

        rawStatus: item.status,

        level:
            PRIORITY_MAP[item.priority] ||
            item.priority,

        orderId: `Booking #${item.bookingId}`,

        avatar: item.customerAvatarUrl
            ? resolveApiUrl(
                item.customerAvatarUrl
            )
            : "https://ui-avatars.com/api/?name=Customer&background=4A677A&color=fff",

        evidence: toImageUrls(
            item.evidences || []
        ),

        providerResponse: null,

        staffResponse: null,

        decision: item.decision,

        adminDecision: item.adminDecision,
    });

    const loadComplaints = async () => {
        try {
            setLoading(true);

            const token =
                localStorage.getItem("token");

            const res =
                await getAdminComplaints(
                    token
                );

            setComplaints(
                (res.data || []).map(
                    mapComplaint
                )
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadComplaints();
    }, []);

    const TABS = [
        "Chờ xử lý",
        "Đang xử lý",
        "Đã giải quyết",
        "Đã từ chối",
    ];

    const filtered = complaints.filter(
        (c) => c.status === statusTab
    );

    const viewing = viewId
        ? complaints.find(
            (c) => c.id === viewId
        )
        : null;

    const handleViewDetail = async (
        complaintId
    ) => {
        const token =
            localStorage.getItem("token");

        const res =
            await getAdminComplaintDetail(
                token,
                complaintId
            );

        const detail = res.data;

        console.log(
            "ADMIN DECISION:",
            detail.adminDecision
        );

        console.log(
            "ADMIN COMPLAINT DETAIL:",
            detail
        );

        const providerReply =
            detail.replies?.find((reply) =>
                reply.responderRole?.startsWith(
                    "SERVICE_PROVIDER"
                )
            );

        const staffReply =
            detail.replies?.find(
                (reply) =>
                    reply.responderRole ===
                    "STAFF"
            );

        const providerType =
            providerReply?.responderRole ===
                "SERVICE_PROVIDER_ORGANIZATION"
                ? "ORGANIZATION"
                : "INDIVIDUAL";

        setViewId(
            `KN${detail.complaintId}`
        );

        setComplaints((prev) =>
            prev.map((item) =>
                item.complaintId ===
                    detail.complaintId
                    ? {
                        ...item,

                        providerType,

                        detail,

                        booking:
                            detail.booking,

                        adminDecision:
                            detail.adminDecision,

                        penaltyType:
                            detail.penaltyType,

                        evidence:
                            toImageUrls(
                                detail.evidences ||
                                []
                            ),

                        providerResponse:
                            providerReply
                                ? {
                                    date: providerReply.createdAt
                                        ? new Date(
                                            providerReply.createdAt
                                        ).toLocaleString(
                                            "vi-VN"
                                        )
                                        : "-",

                                    content:
                                        providerReply.message,

                                    evidence:
                                        toImageUrls(
                                            providerReply.evidences ||
                                            []
                                        ),
                                }
                                : null,

                        staffResponse:
                            staffReply
                                ? {
                                    date: staffReply.createdAt
                                        ? new Date(
                                            staffReply.createdAt
                                        ).toLocaleString(
                                            "vi-VN"
                                        )
                                        : "-",

                                    content:
                                        staffReply.message,

                                    evidence:
                                        toImageUrls(
                                            staffReply.evidences ||
                                            []
                                        ),
                                }
                                : null,
                    }
                    : item
            )
        );
    };

    const handleResolve = (
        id,
        selectedDecision
    ) => {
        setDecision(
            selectedDecision
        );

        setProviderAction(
            "RECORD_VIOLATION"
        );

        setDecisionNote("");

        setSuspendDays(7);

        setDecisionOpen(true);
    };

    const handleConfirmDecision =
        async () => {
            if (
                !viewing?.complaintId
            ) {
                return;
            }

            if (
                !decisionNote.trim()
            ) {
                alert(
                    "Vui lòng nhập ghi chú quyết định."
                );

                return;
            }

            try {
                setDecisionLoading(
                    true
                );

                const token =
                    localStorage.getItem(
                        "token"
                    );

                const accountStatus =
                    decision ===
                        "APPROVED_COMPLAINT" &&
                        providerAction ===
                        "TEMPORARY_BAN"
                        ? "SUSPENDED"
                        : decision ===
                            "APPROVED_COMPLAINT" &&
                            providerAction ===
                            "PERMANENT_BAN"
                            ? "BANNED"
                            : null;

                const penaltyTypeMap = {
                    RECORD_VIOLATION:
                        "WARNING",

                    TEMPORARY_BAN:
                        "TEMPORARY_SUSPENSION",

                    PERMANENT_BAN:
                        "PERMANENT_BAN",
                };

                const payload = {
                    decision,

                    penaltyType:
                        decision ===
                            "APPROVED_COMPLAINT"
                            ? penaltyTypeMap[
                            providerAction
                            ]
                            : null,

                    accountStatus,

                    suspendDays:
                        decision ===
                            "APPROVED_COMPLAINT" &&
                            providerAction ===
                            "TEMPORARY_BAN"
                            ? suspendDays
                            : null,

                    decisionNote:
                        decisionNote.trim(),
                };

                console.log(
                    "PAYLOAD DECISION:",
                    payload
                );

                await decideAdminComplaint(
                    token,
                    viewing.complaintId,
                    payload
                );

                setDecisionOpen(false);

                await loadComplaints();

                setStatusTab(
                    decision ===
                        "REJECTED_COMPLAINT"
                        ? "Đã từ chối"
                        : "Đã giải quyết"
                );

                setViewId(null);

                alert(
                    "Xử lý khiếu nại thành công."
                );
            } catch (error) {
                console.error(error);

                alert(
                    "Xử lý khiếu nại thất bại. Vui lòng kiểm tra lại API."
                );
            } finally {
                setDecisionLoading(
                    false
                );
            }
        };

    const openGallery = (images) => {
        setGalleryImages(images);

        setIsGalleryOpen(true);
    };

    const renderStatusBadge = (
        status
    ) => {
        switch (status) {
            case "Chờ xử lý":
                return (
                    <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
                        <Clock
                            size={11}
                        />
                        Chờ xử lý
                    </span>
                );

            case "Đang xử lý":
                return (
                    <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
                        <Clock
                            size={11}
                        />
                        Đang xử lý
                    </span>
                );

            case "Đã giải quyết":
                return (
                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">
                        <CheckCircle2
                            size={11}
                        />
                        Đã giải quyết
                    </span>
                );

            default:
                return null;
        }
    };

    return (
        <div className="w-full bg-white text-navy antialiased font-sans p-4 relative">
            {/* TIÊU ĐỀ */}
            <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
                <div className="flex items-center gap-2.5">
                    {viewing && (
                        <button
                            onClick={() =>
                                setViewId(
                                    null
                                )
                            }
                            className="p-1 hover:bg-sky/20 text-teal rounded-lg border border-sky/40 cursor-pointer transition-colors"
                        >
                            <ArrowLeft
                                size={14}
                                strokeWidth={
                                    2.5
                                }
                            />
                        </button>
                    )}

                    <div>
                        <h1 className="text-sm font-bold text-navy tracking-tight">
                            {viewing
                                ? "Chi tiết biên bản sự cố"
                                : "Quản lý khiếu nại"}
                        </h1>

                        <p className="text-[10px] text-teal/80 mt-0.5">
                            {viewing
                                ? "Dữ liệu thẩm định thông tin khiếu nại và minh chứng thực tế"
                                : "Trung tâm tiếp nhận, phân loại và xử lý khiếu nại từ khách hàng"}
                        </p>
                    </div>
                </div>
            </div>

            {/* DANH SÁCH */}
            {!viewing && (
                <>
                    <div className="bg-beige/20 border border-sky/30 p-2 rounded-xl mb-4 flex flex-wrap items-center gap-1.5">
                        {TABS.map(
                            (tab) => {
                                const count =
                                    complaints.filter(
                                        (
                                            c
                                        ) =>
                                            c.status ===
                                            tab
                                    ).length;

                                const isSelected =
                                    statusTab ===
                                    tab;

                                return (
                                    <button
                                        key={
                                            tab
                                        }
                                        onClick={() =>
                                            setStatusTab(
                                                tab
                                            )
                                        }
                                        className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer ${isSelected
                                            ? "bg-[#4A677A] text-white border-[#4A677A] shadow-xs"
                                            : "bg-white text-teal/70 hover:text-navy border-sky/20"
                                            }`}
                                    >
                                        {
                                            tab
                                        }{" "}
                                        (
                                        {
                                            count
                                        }
                                        )
                                    </button>
                                );
                            }
                        )}
                    </div>

                    {loading && (
                        <div className="text-xs text-teal/70 font-semibold mb-3">
                            Đang tải
                            danh sách
                            khiếu nại...
                        </div>
                    )}

                    <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                                        <th className="py-2.5 px-4 w-[12%]">
                                            Mã
                                            đơn
                                        </th>

                                        <th className="py-2.5 px-3 w-[28%]">
                                            Người
                                            gửi
                                        </th>

                                        <th className="py-2.5 px-3 w-[32%]">
                                            Đối
                                            tác
                                            bị
                                            phản
                                            ánh
                                        </th>

                                        <th className="py-2.5 px-3 w-[16%]">
                                            Thời
                                            gian
                                            gửi
                                        </th>

                                        <th className="py-2.5 px-4 text-right w-[12%]">
                                            Hành
                                            động
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-sky/10 text-xs">
                                    {filtered.length ===
                                        0 ? (
                                        <tr>
                                            <td
                                                colSpan={
                                                    5
                                                }
                                                className="py-8 text-center text-teal/50 font-medium"
                                            >
                                                Không
                                                có
                                                đơn
                                                khiếu
                                                nại
                                                nào
                                                thuộc
                                                trạng
                                                thái
                                                này.
                                            </td>
                                        </tr>
                                    ) : (
                                        filtered.map(
                                            (
                                                item
                                            ) => (
                                                <tr
                                                    key={
                                                        item.id
                                                    }
                                                    onClick={() =>
                                                        handleViewDetail(
                                                            item.complaintId
                                                        )
                                                    }
                                                    className="hover:bg-sky/5 text-navy/80 transition-colors cursor-pointer"
                                                >
                                                    <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">
                                                        {
                                                            item.id
                                                        }
                                                    </td>

                                                    <td className="py-2.5 px-3">
                                                        <div className="flex items-center gap-2 max-w-[240px]">
                                                            <img
                                                                src={
                                                                    item.avatar
                                                                }
                                                                alt={
                                                                    item.customer
                                                                }
                                                                className="w-6 h-6 rounded-full object-cover border border-sky/20 bg-white flex-shrink-0"
                                                            />

                                                            <span className="font-bold text-navy text-[12px] truncate">
                                                                {
                                                                    item.customer
                                                                }
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="py-2.5 px-3">
                                                        <div className="font-medium text-navy/80 truncate max-w-[280px]">
                                                            {
                                                                item.provider
                                                            }
                                                        </div>
                                                    </td>

                                                    <td className="py-2.5 px-3">
                                                        <div className="flex items-center gap-1.5 font-medium text-navy/60 text-[11px]">
                                                            <Clock
                                                                size={
                                                                    11
                                                                }
                                                                className="text-teal/40"
                                                            />

                                                            {
                                                                item.date
                                                            }
                                                        </div>
                                                    </td>

                                                    <td className="py-2.5 px-4 text-right">
                                                        <button
                                                            onClick={(
                                                                e
                                                            ) => {
                                                                e.stopPropagation();

                                                                handleViewDetail(
                                                                    item.complaintId
                                                                );
                                                            }}
                                                            className="text-[10px] font-bold px-2.5 py-0.5 rounded-md border border-sky/30 bg-white text-teal/80 hover:bg-sky/10 hover:text-navy transition-all cursor-pointer"
                                                        >
                                                            Chi
                                                            tiết
                                                        </button>
                                                    </td>
                                                </tr>
                                            )
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* CHI TIẾT */}
            {viewing && (
                <ComplaintDetail
                    complaint={
                        viewing
                    }
                    onBack={() =>
                        setViewId(
                            null
                        )
                    }
                    onResolve={
                        handleResolve
                    }
                    onOpenGallery={
                        openGallery
                    }
                    renderStatusBadge={
                        renderStatusBadge
                    }
                />
            )}

            {/* POPUP QUYẾT ĐỊNH */}
            {decisionOpen && (
                <div className="fixed inset-0 z-50 bg-[#4A677A]/40 backdrop-blur-xs flex items-center justify-center p-4 transition-all animate-fadeIn">
                    <div className="w-full max-w-lg rounded-xl bg-white border border-sky/30 shadow-xl overflow-hidden transform transition-all scale-100">
                        {/* HEADER */}
                        <div className="px-5 py-4 bg-white border-b border-sky/20 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div
                                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${decision ===
                                        "APPROVED_COMPLAINT"
                                        ? "bg-emerald-50 text-emerald-600"
                                        : "bg-rose-50 text-rose-600"
                                        }`}
                                >
                                    <ShieldCheck
                                        size={
                                            18
                                        }
                                    />
                                </div>

                                <div>
                                    <h2 className="text-sm font-bold text-navy tracking-tight">
                                        {decision ===
                                            "APPROVED_COMPLAINT"
                                            ? "Chấp nhận khiếu nại"
                                            : "Từ chối khiếu nại"}
                                    </h2>

                                    <p className="text-[11px] text-teal/70 mt-0.5">
                                        Hành
                                        động
                                        này
                                        sẽ
                                        cập
                                        nhật
                                        trạng
                                        thái
                                        đơn
                                        và
                                        gửi
                                        thông
                                        báo
                                        tới
                                        các
                                        bên
                                        liên
                                        quan.
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={() =>
                                    setDecisionOpen(
                                        false
                                    )
                                }
                                className="p-1.5 rounded-md text-teal/50 hover:text-navy hover:bg-sky/10 transition-colors cursor-pointer"
                            >
                                <X
                                    size={
                                        16
                                    }
                                />
                            </button>
                        </div>

                        {/* NỘI DUNG */}
                        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
                            {decision ===
                                "APPROVED_COMPLAINT" && (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2 mb-1">
                                            <span className="text-[11px] font-bold text-navy uppercase tracking-wider">
                                                Biện
                                                pháp
                                                xử
                                                lý
                                                nhà
                                                cung
                                                cấp
                                            </span>
                                        </div>

                                        <div className="space-y-2.5">
                                            {[
                                                {
                                                    value: "RECORD_VIOLATION",

                                                    label: "Chỉ ghi nhận vi phạm",

                                                    desc: "Lưu lịch sử hệ thống phục vụ hậu kiểm, không giới hạn quyền hoạt động.",

                                                    icon: (
                                                        <AlertCircle
                                                            size={
                                                                16
                                                            }
                                                        />
                                                    ),

                                                    color: "blue",
                                                },

                                                {
                                                    value: "TEMPORARY_BAN",

                                                    label: "Tạm khóa nhà cung cấp",

                                                    desc: "Đình chỉ tạm thời các hoạt động đăng ký sân và nhận lịch đặt mới.",

                                                    icon: (
                                                        <AlertTriangle
                                                            size={
                                                                16
                                                            }
                                                        />
                                                    ),

                                                    color: "amber",
                                                },

                                                {
                                                    value: "PERMANENT_BAN",

                                                    label: "Khóa tài khoản vĩnh viễn",

                                                    desc: "Thu hồi toàn bộ quyền truy cập và gỡ bỏ cơ sở khỏi nền tảng.",

                                                    icon: (
                                                        <Ban
                                                            size={
                                                                16
                                                            }
                                                        />
                                                    ),

                                                    color: "rose",
                                                },
                                            ].map(
                                                (
                                                    item
                                                ) => {
                                                    const selected =
                                                        providerAction ===
                                                        item.value;

                                                    const borderAndBgClass =
                                                    {
                                                        blue: selected
                                                            ? "border-[#4A677A] bg-[#4A677A]/5"
                                                            : "border-sky/20 hover:border-sky/40 bg-white",

                                                        amber: selected
                                                            ? "border-amber-500 bg-amber-50/40"
                                                            : "border-sky/20 hover:border-amber-200 bg-white",

                                                        rose: selected
                                                            ? "border-rose-500 bg-rose-50/40"
                                                            : "border-sky/20 hover:border-rose-200 bg-white",
                                                    };

                                                    const iconBadgeClass =
                                                    {
                                                        blue: selected
                                                            ? "bg-[#4A677A] text-white"
                                                            : "bg-sky/10 text-teal",

                                                        amber: selected
                                                            ? "bg-amber-500 text-white"
                                                            : "bg-amber-50 text-amber-600",

                                                        rose: selected
                                                            ? "bg-rose-500 text-white"
                                                            : "bg-rose-50 text-rose-600",
                                                    };

                                                    return (
                                                        <label
                                                            key={
                                                                item.value
                                                            }
                                                            className={`flex items-start gap-3.5 rounded-xl border p-3.5 cursor-pointer transition-all duration-200 ${borderAndBgClass[
                                                                item
                                                                    .color
                                                            ]
                                                                }`}
                                                        >
                                                            <div className="mt-0.5 flex items-center justify-center">
                                                                <input
                                                                    type="radio"
                                                                    name="providerAction"
                                                                    checked={
                                                                        selected
                                                                    }
                                                                    onChange={() =>
                                                                        setProviderAction(
                                                                            item.value
                                                                        )
                                                                    }
                                                                    className="w-3.5 h-3.5 accent-[#4A677A] cursor-pointer"
                                                                />
                                                            </div>

                                                            <div
                                                                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${iconBadgeClass[
                                                                    item
                                                                        .color
                                                                ]
                                                                    }`}
                                                            >
                                                                {
                                                                    item.icon
                                                                }
                                                            </div>

                                                            <div className="space-y-0.5">
                                                                <span
                                                                    className={`text-[12px] font-bold block transition-colors ${selected
                                                                        ? "text-navy"
                                                                        : "text-navy/80"
                                                                        }`}
                                                                >
                                                                    {
                                                                        item.label
                                                                    }
                                                                </span>

                                                                <p className="text-[11px] text-teal/70 leading-relaxed">
                                                                    {
                                                                        item.desc
                                                                    }
                                                                </p>
                                                            </div>
                                                        </label>
                                                    );
                                                }
                                            )}
                                        </div>

                                        {providerAction ===
                                            "TEMPORARY_BAN" && (
                                                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/40 p-3">
                                                    <label className="block text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                                                        Thời
                                                        gian
                                                        tạm
                                                        khóa
                                                    </label>

                                                    <select
                                                        value={
                                                            suspendDays
                                                        }
                                                        onChange={(
                                                            e
                                                        ) =>
                                                            setSuspendDays(
                                                                Number(
                                                                    e
                                                                        .target
                                                                        .value
                                                                )
                                                            )
                                                        }
                                                        className="mt-2 h-9 w-full rounded-lg border border-amber-200 bg-white px-3 text-xs font-semibold text-navy outline-none"
                                                    >
                                                        <option
                                                            value={
                                                                3
                                                            }
                                                        >
                                                            3
                                                            ngày
                                                        </option>

                                                        <option
                                                            value={
                                                                7
                                                            }
                                                        >
                                                            7
                                                            ngày
                                                        </option>

                                                        <option
                                                            value={
                                                                14
                                                            }
                                                        >
                                                            14
                                                            ngày
                                                        </option>

                                                        <option
                                                            value={
                                                                30
                                                            }
                                                        >
                                                            30
                                                            ngày
                                                        </option>
                                                    </select>
                                                </div>
                                            )}
                                    </div>
                                )}

                            {/* GHI CHÚ */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-bold text-navy uppercase tracking-wider flex items-center gap-1.5">
                                        <FileText
                                            size={
                                                13
                                            }
                                            className="text-teal/70"
                                        />

                                        Ghi
                                        chú
                                        phản
                                        hồi
                                        nội
                                        bộ
                                    </label>

                                    <span
                                        className={`text-[10px] font-semibold ${decisionNote.length >=
                                            480
                                            ? "text-rose-500"
                                            : "text-teal/40"
                                            }`}
                                    >
                                        {
                                            decisionNote.length
                                        }
                                        /500
                                        ký
                                        tự
                                    </span>
                                </div>

                                <div className="relative rounded-xl overflow-hidden border border-sky/30 focus-within:border-[#4A677A] transition-all bg-white">
                                    <textarea
                                        value={
                                            decisionNote
                                        }
                                        onChange={(
                                            e
                                        ) => {
                                            if (
                                                e
                                                    .target
                                                    .value
                                                    .length <=
                                                500
                                            ) {
                                                setDecisionNote(
                                                    e
                                                        .target
                                                        .value
                                                );
                                            }
                                        }}
                                        rows={
                                            4
                                        }
                                        placeholder="Nhập lý do chi tiết hoặc biên bản ghi nhận cụ thể phục vụ công tác đối soát dữ liệu sau này..."
                                        className="w-full text-xs text-navy p-3.5 bg-transparent outline-none resize-none leading-relaxed placeholder:text-teal/40"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* FOOTER */}
                        <div className="px-5 py-3 bg-beige/10 border-t border-sky/20 flex justify-end gap-2.5">
                            <button
                                onClick={() =>
                                    setDecisionOpen(
                                        false
                                    )
                                }
                                className="h-8 px-4 rounded-lg border border-sky/30 bg-white text-teal hover:bg-sky/10 text-xs font-bold transition-all cursor-pointer"
                            >
                                Quay
                                lại
                            </button>

                            <button
                                onClick={
                                    handleConfirmDecision
                                }
                                disabled={
                                    decisionLoading
                                }
                                className={`h-8 px-5 rounded-lg text-white text-xs font-bold shadow-xs transition-all opacity-100 hover:opacity-90 cursor-pointer ${decision ===
                                    "APPROVED_COMPLAINT"
                                    ? "bg-emerald-600 shadow-emerald-600/10"
                                    : "bg-rose-600 shadow-rose-600/10"
                                    }`}
                            >
                                {decisionLoading
                                    ? "Đang xử lý..."
                                    : "Xác nhận áp dụng"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODALS */}
            <GalleryModal
                images={
                    isGalleryOpen
                        ? galleryImages
                        : []
                }
                onClose={() =>
                    setIsGalleryOpen(
                        false
                    )
                }
                onZoom={(url) => {
                    setIsGalleryOpen(
                        false
                    );

                    setActiveZoomImage(
                        url
                    );
                }}
            />

            <ZoomModal
                imageUrl={
                    activeZoomImage
                }
                onClose={() =>
                    setActiveZoomImage(
                        null
                    )
                }
            />
        </div>
    );
};

export default ComplaintManagement;
