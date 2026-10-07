import {
    CalendarDays,
    Check,
    ChevronRight,
    Clock3,
    FileText,
    RefreshCcw,
    Search,
    X,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";

import {
    getProviderEmployeeLeaveRequests,
    reviewEmployeeLeaveRequest,
} from "../../api/ProviderApi";

import { API_BASE_URL } from "../../api/apiClient";

import { useAuth } from "../../context/AuthContext";


const STATUS_CONFIG = {
    PENDING: {
        label: "Chờ duyệt",
        className:
            "bg-amber-50 text-amber-700 border-amber-200",
        dotClass:
            "bg-amber-500",
    },

    APPROVED: {
        label: "Đã duyệt",
        className:
            "bg-emerald-50 text-emerald-700 border-emerald-200",
        dotClass:
            "bg-emerald-500",
    },

    REJECTED: {
        label: "Từ chối",
        className:
            "bg-rose-50 text-rose-600 border-rose-200",
        dotClass:
            "bg-rose-500",
    },

    CANCELLED: {
        label: "Đã hủy",
        className:
            "bg-slate-50 text-slate-500 border-slate-200",
        dotClass:
            "bg-slate-400",
    },
};


const formatDate = (value) => {
    if (!value) return "--";

    return new Date(value).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};


const formatDateTime = (value) => {
    if (!value) return "--";

    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};


const getLeaveDateText = (item) => {
    if (!item?.startDateTime) {
        return "--";
    }

    const start =
        new Date(item.startDateTime);

    if (item.leaveType === "FULL_DAY") {
        const end =
            new Date(item.endDateTime);

        end.setMilliseconds(
            end.getMilliseconds() - 1
        );

        const startText =
            formatDate(start);

        const endText =
            formatDate(end);

        return startText === endText
            ? startText
            : `${startText} - ${endText}`;
    }

    return formatDate(start);
};


const getLeaveTimeText = (item) => {
    if (
        item.leaveType ===
        "FULL_DAY"
    ) {
        return "Cả ngày";
    }

    const start =
        new Date(item.startDateTime);

    const end =
        new Date(item.endDateTime);

    const startTime =
        start.toLocaleTimeString(
            "vi-VN",
            {
                hour: "2-digit",
                minute: "2-digit",
            }
        );

    const endTime =
        end.toLocaleTimeString(
            "vi-VN",
            {
                hour: "2-digit",
                minute: "2-digit",
            }
        );

    return `${startTime} - ${endTime}`;
};


const getLeaveTypeText = (item) => {
    return item.leaveType === "FULL_DAY"
        ? "Nghỉ cả ngày"
        : "Nghỉ theo giờ";
};


const getEmployeeAvatarSrc = (item) => {
    const avatar =
        item?.employeeAvatarUrl ||
        item?.avatarUrl;

    if (!avatar) {
        return "";
    }

    if (
        avatar.startsWith("http://") ||
        avatar.startsWith("https://")
    ) {
        return avatar;
    }

    return `${API_BASE_URL}${avatar}`;
};


export default function ProviderLeaveRequests() {
    const { user } = useAuth();

    const [
        requests,
        setRequests,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        selectedRequest,
        setSelectedRequest,
    ] = useState(null);

    const [
        reviewNote,
        setReviewNote,
    ] = useState("");

    const [
        submitting,
        setSubmitting,
    ] = useState(false);

    const [
        statusFilter,
        setStatusFilter,
    ] = useState("ALL");

    const [
        search,
        setSearch,
    ] = useState("");


    const providerUserId =
        user?.authId ||
        localStorage.getItem("authId");


    const loadRequests = async () => {
        if (!providerUserId) {
            return;
        }

        try {
            setLoading(true);

            const data =
                await getProviderEmployeeLeaveRequests(
                    providerUserId
                );

            setRequests(
                Array.isArray(data)
                    ? data
                    : []
            );
        } catch (error) {
            console.error(
                "LOAD PROVIDER LEAVE REQUESTS ERROR",
                error
            );

            setRequests([]);
        } finally {
            setLoading(false);
        }
    };


    useEffect(() => {
        loadRequests();
    }, [providerUserId]);


    const count = useMemo(
        () => ({
            all:
                requests.length,

            pending:
                requests.filter(
                    (item) =>
                        item.status ===
                        "PENDING"
                ).length,

            approved:
                requests.filter(
                    (item) =>
                        item.status ===
                        "APPROVED"
                ).length,

            rejected:
                requests.filter(
                    (item) =>
                        item.status ===
                        "REJECTED"
                ).length,
        }),
        [requests]
    );


    const filteredRequests =
        useMemo(() => {
            const keyword =
                search
                    .trim()
                    .toLowerCase();

            return requests.filter(
                (item) => {
                    const matchStatus =
                        statusFilter ===
                            "ALL" ||
                        item.status ===
                            statusFilter;

                    const matchSearch =
                        !keyword ||
                        (
                            item.employeeName ||
                            ""
                        )
                            .toLowerCase()
                            .includes(
                                keyword
                            ) ||
                        String(
                            item.employeeId ||
                            ""
                        )
                            .toLowerCase()
                            .includes(
                                keyword
                            ) ||
                        (
                            item.reason ||
                            ""
                        )
                            .toLowerCase()
                            .includes(
                                keyword
                            );

                    return (
                        matchStatus &&
                        matchSearch
                    );
                }
            );
        }, [
            requests,
            statusFilter,
            search,
        ]);


    const handleSelectRequest =
        (item) => {
            setSelectedRequest(item);
            setReviewNote("");
        };


    const handleCloseDetail =
        () => {
            setSelectedRequest(null);
            setReviewNote("");
        };


    const handleReview =
        async (status) => {
            if (
                !selectedRequest ||
                !status
            ) {
                return;
            }

            const confirmMessage =
                status === "APPROVED"
                    ? "Bạn có chắc muốn duyệt yêu cầu nghỉ này không?"
                    : "Bạn có chắc muốn từ chối yêu cầu nghỉ này không?";

            if (
                !window.confirm(
                    confirmMessage
                )
            ) {
                return;
            }

            try {
                setSubmitting(true);

                await reviewEmployeeLeaveRequest(
                    providerUserId,
                    selectedRequest
                        .leaveRequestId,
                    {
                        status,
                        reviewNote:
                            reviewNote.trim() ||
                            null,
                    }
                );

                setSelectedRequest(null);
                setReviewNote("");

                await loadRequests();
            } catch (error) {
                console.error(
                    "REVIEW LEAVE REQUEST ERROR",
                    error
                );

                alert(
                    error.response
                        ?.data
                        ?.message ||
                        "Không thể xử lý yêu cầu nghỉ"
                );
            } finally {
                setSubmitting(false);
            }
        };


    return (
        <div className="mx-auto min-h-screen max-w-7xl rounded-xl bg-[#F5EFEB] px-2 pb-3 pt-0 text-[#2F416D]">

            {/* HEADER */}
            <div className="flex flex-col gap-2 border-b border-[#D9E6F2] pb-2.5 md:flex-row md:items-center md:justify-between">

                <div>
                    <h1 className="text-base font-extrabold uppercase tracking-tight text-[#2F416D]">
                        Yêu cầu nghỉ nhân viên
                    </h1>

                    <p className="mt-0.5 text-[11px] text-[#587C8D]">
                        Xem và xử lý các yêu cầu nghỉ của nhân viên.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadRequests}
                    className="inline-flex h-8 items-center gap-1.5 self-start rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] font-bold text-[#587C8D] shadow-sm transition hover:bg-[#F8FBFD] md:self-auto"
                >
                    <RefreshCcw
                        size={13}
                    />

                    Làm mới
                </button>
            </div>


            {/* FILTER + SEARCH */}
            <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">

                <div className="flex flex-wrap items-center gap-2">

                    <MiniStat
                        label="Tất cả"
                        value={count.all}
                        active={
                            statusFilter ===
                            "ALL"
                        }
                        onClick={() =>
                            setStatusFilter(
                                "ALL"
                            )
                        }
                    />

                    <MiniStat
                        label="Chờ duyệt"
                        value={
                            count.pending
                        }
                        active={
                            statusFilter ===
                            "PENDING"
                        }
                        dotClass="bg-amber-500"
                        onClick={() =>
                            setStatusFilter(
                                "PENDING"
                            )
                        }
                    />

                    <MiniStat
                        label="Đã duyệt"
                        value={
                            count.approved
                        }
                        active={
                            statusFilter ===
                            "APPROVED"
                        }
                        dotClass="bg-emerald-500"
                        onClick={() =>
                            setStatusFilter(
                                "APPROVED"
                            )
                        }
                    />

                    <MiniStat
                        label="Từ chối"
                        value={
                            count.rejected
                        }
                        active={
                            statusFilter ===
                            "REJECTED"
                        }
                        dotClass="bg-rose-500"
                        onClick={() =>
                            setStatusFilter(
                                "REJECTED"
                            )
                        }
                    />

                </div>


                <div className="flex h-8 w-full items-center gap-2 rounded-lg border border-[#D9E6F2] bg-white px-3 md:w-[330px]">

                    <Search
                        size={14}
                        className="shrink-0 text-[#7895A5]"
                    />

                    <input
                        value={search}
                        onChange={(
                            event
                        ) =>
                            setSearch(
                                event.target
                                    .value
                            )
                        }
                        placeholder="Tìm yêu cầu nghỉ..."
                        className="h-full min-w-0 flex-1 bg-transparent text-[11px] text-[#2F416D] outline-none placeholder:text-[#9AAEB8]"
                    />
                </div>
            </div>


            {/* MAIN */}
            <div className="mt-4 flex items-start gap-4">

                {/* LEFT */}
                <div className="min-w-0 flex-1">

                    <div className="mb-2 flex items-center justify-between">

                        <div>
                            <h2 className="text-[12px] font-extrabold text-[#2F416D]">
                                Danh sách yêu cầu nghỉ
                            </h2>

                            <p className="mt-0.5 text-[10px] text-[#7895A5]">
                                Các yêu cầu mới nhất của nhân viên trong cửa hàng.
                            </p>
                        </div>

                        <span className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#587C8D]">
                            {
                                filteredRequests.length
                            }{" "}
                            yêu cầu
                        </span>
                    </div>


                    {loading ? (
                        <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-[#D9E6F2] bg-white text-[11px] text-[#587C8D]">
                            Đang tải yêu cầu nghỉ...
                        </div>
                    ) : requests.length ===
                      0 ? (
                        <EmptyRequests />
                    ) : filteredRequests.length ===
                      0 ? (
                        <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D9E5] bg-white/70 px-5 text-center">

                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                                <Search
                                    size={20}
                                />
                            </div>

                            <p className="mt-3 text-[12px] font-extrabold text-[#2F416D]">
                                Không tìm thấy yêu cầu
                            </p>

                            <p className="mt-1 text-[10px] text-[#7895A5]">
                                Thử thay đổi từ khóa tìm kiếm hoặc trạng thái lọc.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-2.5">
                            {filteredRequests.map(
                                (item) => (
                                    <LeaveRequestCard
                                        key={
                                            item.leaveRequestId
                                        }
                                        item={
                                            item
                                        }
                                        selected={
                                            selectedRequest
                                                ?.leaveRequestId ===
                                            item.leaveRequestId
                                        }
                                        onClick={() =>
                                            handleSelectRequest(
                                                item
                                            )
                                        }
                                    />
                                )
                            )}
                        </div>
                    )}
                </div>


                {/* RIGHT */}
                <div className="w-[390px] shrink-0">

                    {selectedRequest ? (
                        <LeaveRequestDetail
                            item={
                                selectedRequest
                            }
                            reviewNote={
                                reviewNote
                            }
                            setReviewNote={
                                setReviewNote
                            }
                            submitting={
                                submitting
                            }
                            onClose={
                                handleCloseDetail
                            }
                            onApprove={() =>
                                handleReview(
                                    "APPROVED"
                                )
                            }
                            onReject={() =>
                                handleReview(
                                    "REJECTED"
                                )
                            }
                        />
                    ) : (
                        <LeaveRequestEmpty />
                    )}

                </div>
            </div>
        </div>
    );
}


function MiniStat({
    label,
    value,
    active = false,
    dotClass = "",
    onClick,
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={`inline-flex h-8 items-center gap-2 rounded-lg border px-3 text-[10px] font-bold transition ${
                active
                    ? "border-[#2F416D] bg-[#2F416D] text-white shadow-sm"
                    : "border-[#D9E6F2] bg-white text-[#587C8D] hover:bg-[#F8FBFD]"
            }`}
        >
            {dotClass && (
                <span
                    className={`h-2 w-2 rounded-full ${dotClass}`}
                />
            )}

            <span>
                {label}
            </span>

            <span
                className={`font-extrabold ${
                    active
                        ? "text-white"
                        : "text-[#2F416D]"
                }`}
            >
                {value}
            </span>
        </button>
    );
}


function LeaveRequestCard({
    item,
    selected,
    onClick,
}) {
    const status =
        STATUS_CONFIG[
            item.status
        ] || {
            label:
                item.status ||
                "--",

            className:
                "border-slate-200 bg-slate-50 text-slate-500",

            dotClass:
                "bg-slate-400",
        };

    const avatarSrc =
        getEmployeeAvatarSrc(
            item
        );

    return (
        <button
            type="button"
            onClick={onClick}
            className={`group w-full rounded-2xl border bg-white px-4 py-3 text-left transition duration-200 hover:-translate-y-[1px] hover:shadow-[0_7px_20px_rgba(47,65,109,0.07)] ${
                selected
                    ? "border-[#7FA6C4] ring-2 ring-[#DCEAF4]"
                    : "border-[#D9E6F2] hover:border-[#BCD0E0]"
            }`}
        >
            <div className="grid grid-cols-[minmax(170px,1.25fr)_minmax(150px,1fr)_minmax(130px,0.9fr)_auto] items-center gap-4">

                {/* EMPLOYEE */}
                <div className="flex min-w-0 items-center gap-3">

                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#D9E6F2] bg-[#EEF5FB]">

                        {avatarSrc ? (
                            <img
                                src={
                                    avatarSrc
                                }
                                alt={
                                    item.employeeName ||
                                    "Nhân viên"
                                }
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-[12px] font-extrabold text-[#2F416D]">
                                {(
                                    item.employeeName ||
                                    "N"
                                )
                                    .charAt(
                                        0
                                    )
                                    .toUpperCase()}
                            </div>
                        )}

                    </div>

                    <div className="min-w-0">

                        <p className="truncate text-[12px] font-extrabold text-[#2F416D]">
                            {item.employeeName ||
                                "--"}
                        </p>

                        <p className="mt-0.5 text-[9px] font-semibold text-[#8AA0AC]">
                            #
                            {
                                item.employeeId
                            }
                        </p>

                    </div>
                </div>


                {/* DATE / TIME */}
                <div className="min-w-0">

                    <div className="flex items-center gap-1.5 text-[#587C8D]">

                        <CalendarDays
                            size={13}
                            className="shrink-0"
                        />

                        <span className="truncate text-[10.5px] font-bold text-[#344B63]">
                            {getLeaveDateText(
                                item
                            )}
                        </span>

                    </div>

                    <div className="mt-1 flex items-center gap-1.5">

                        <Clock3
                            size={13}
                            className="shrink-0 text-[#7895A5]"
                        />

                        <span className="text-[10px] font-semibold text-[#587C8D]">
                            {getLeaveTimeText(
                                item
                            )}
                        </span>

                    </div>
                </div>


                {/* REASON */}
                <div className="flex min-w-0 items-center gap-1.5">

                    <FileText
                        size={13}
                        className="shrink-0 text-[#7895A5]"
                    />

                    <span
                        className="truncate text-[10.5px] text-[#587C8D]"
                        title={
                            item.reason
                        }
                    >
                        {item.reason ||
                            "Không có lý do"}
                    </span>

                </div>


                {/* STATUS */}
                <div className="flex items-center gap-2">

                    <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold ${status.className}`}
                    >
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`}
                        />

                        {
                            status.label
                        }
                    </span>

                    <ChevronRight
                        size={15}
                        className="text-[#8AA0AC] transition group-hover:translate-x-0.5"
                    />

                </div>
            </div>
        </button>
    );
}


function LeaveRequestEmpty() {
    return (
        <div className="flex min-h-[520px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D9E5] bg-white/70 px-6 text-center">

            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                <FileText
                    size={22}
                />
            </div>

            <h3 className="mt-4 text-[13px] font-extrabold text-[#2F416D]">
                Chọn một yêu cầu
            </h3>

            <p className="mt-1.5 max-w-[220px] text-[11px] leading-5 text-[#7895A5]">
                Chọn một yêu cầu nghỉ trong danh sách để xem thông tin chi tiết.
            </p>
        </div>
    );
}


function EmptyRequests() {
    return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D9E5] bg-white/70 px-6 text-center">

            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                <FileText
                    size={22}
                />
            </div>

            <h3 className="mt-4 text-[13px] font-extrabold text-[#2F416D]">
                Chưa có yêu cầu nghỉ
            </h3>

            <p className="mt-1.5 text-[11px] text-[#7895A5]">
                Hiện chưa có yêu cầu nghỉ nào từ nhân viên.
            </p>
        </div>
    );
}


function LeaveRequestDetail({
    item,
    reviewNote,
    setReviewNote,
    submitting,
    onClose,
    onApprove,
    onReject,
}) {
    const status =
        STATUS_CONFIG[
            item.status
        ] || {
            label:
                item.status ||
                "--",

            className:
                "border-slate-200 bg-slate-50 text-slate-500",

            dotClass:
                "bg-slate-400",
        };

    const avatarSrc =
        getEmployeeAvatarSrc(
            item
        );

    const isPending =
        item.status ===
        "PENDING";

    return (
        <div className="sticky top-4 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-[#FAFCFE] shadow-[0_8px_24px_rgba(47,65,109,0.06)]">

            <div className="flex max-h-[calc(100vh-120px)] flex-col">

                {/* HEADER */}
                <div className="flex h-[58px] shrink-0 items-center justify-between border-b border-[#D9E6F2] bg-white px-4">

                    <div>
                        <h2 className="text-[13px] font-extrabold text-[#2F416D]">
                            Chi tiết yêu cầu nghỉ
                        </h2>

                        <p className="mt-0.5 text-[9.5px] text-[#7895A5]">
                            Thông tin và trạng thái xử lý
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={
                            onClose
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#587C8D] transition hover:bg-[#EEF4F8]"
                    >
                        <X
                            size={16}
                        />
                    </button>

                </div>


                {/* CONTENT */}
                <div className="flex-1 overflow-y-auto px-4 py-4">

                    {/* EMPLOYEE */}
                    <div className="flex items-center gap-3">

                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border-[3px] border-white bg-[#EEF5FB] shadow-sm">

                            {avatarSrc ? (
                                <img
                                    src={
                                        avatarSrc
                                    }
                                    alt={
                                        item.employeeName ||
                                        "Nhân viên"
                                    }
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center text-[16px] font-extrabold text-[#2F416D]">
                                    {(
                                        item.employeeName ||
                                        "N"
                                    )
                                        .charAt(
                                            0
                                        )
                                        .toUpperCase()}
                                </div>
                            )}

                        </div>


                        <div className="min-w-0 flex-1">

                            <h3 className="truncate text-[14px] font-extrabold text-[#2F416D]">
                                {item.employeeName ||
                                    "--"}
                            </h3>

                            <p className="mt-0.5 text-[10px] font-semibold text-[#8AA0AC]">
                                #
                                {
                                    item.employeeId
                                }
                            </p>

                        </div>


                        <span
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[9px] font-extrabold ${status.className}`}
                        >
                            <span
                                className={`h-1.5 w-1.5 rounded-full ${status.dotClass}`}
                            />

                            {
                                status.label
                            }
                        </span>

                    </div>


                    {/* REQUEST INFO */}
                    <DetailSection
                        title="Thông tin yêu cầu"
                    >
                        <DetailRow
                            icon={
                                <FileText
                                    size={
                                        13
                                    }
                                />
                            }
                            label="Loại nghỉ"
                            value={getLeaveTypeText(
                                item
                            )}
                        />

                        <DetailRow
                            icon={
                                <CalendarDays
                                    size={
                                        13
                                    }
                                />
                            }
                            label="Ngày nghỉ"
                            value={getLeaveDateText(
                                item
                            )}
                        />

                        <DetailRow
                            icon={
                                <Clock3
                                    size={
                                        13
                                    }
                                />
                            }
                            label="Thời gian"
                            value={getLeaveTimeText(
                                item
                            )}
                        />

                        <DetailRow
                            icon={
                                <FileText
                                    size={
                                        13
                                    }
                                />
                            }
                            label="Ngày tạo"
                            value={formatDateTime(
                                item.createdAt
                            )}
                        />
                    </DetailSection>


                    {/* REASON */}
                    <DetailSection
                        title="Lý do nghỉ"
                    >
                        <p className="px-3 py-3 text-[11px] leading-5 text-[#455D72]">
                            {item.reason ||
                                "Không có lý do"}
                        </p>
                    </DetailSection>


                    {/* EXISTING RESPONSE */}
                    {!isPending && (
                        <DetailSection
                            title="Phản hồi"
                        >
                            <div className="px-3 py-3">

                                <p className="text-[11px] leading-5 text-[#455D72]">
                                    {item.reviewNote ||
                                        "Không có ghi chú phản hồi."}
                                </p>

                                {item.reviewedAt && (
                                    <p className="mt-2 text-[9.5px] text-[#8AA0AC]">
                                        Xử lý lúc:{" "}
                                        {formatDateTime(
                                            item.reviewedAt
                                        )}
                                    </p>
                                )}

                            </div>
                        </DetailSection>
                    )}


                    {/* REVIEW */}
                    {isPending && (
                        <DetailSection
                            title="Phản hồi"
                        >
                            <div className="p-3">

                                <textarea
                                    rows={
                                        4
                                    }
                                    maxLength={
                                        1000
                                    }
                                    value={
                                        reviewNote
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setReviewNote(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    placeholder="Nhập ghi chú phản hồi..."
                                    className="w-full resize-none rounded-xl border border-[#D9E6F2] bg-white px-3 py-2.5 text-[11px] leading-5 text-[#2F416D] outline-none transition placeholder:text-[#9AAEB8] focus:border-[#7FA6C4]"
                                />

                                <p className="mt-1 text-right text-[9px] text-[#9AAEB8]">
                                    {
                                        reviewNote.length
                                    }
                                    /1000
                                </p>

                            </div>
                        </DetailSection>
                    )}

                </div>


                {/* ACTION */}
                {isPending && (
                    <div className="shrink-0 border-t border-[#D9E6F2] bg-white p-3">

                        <div className="grid grid-cols-2 gap-2">

                            <button
                                type="button"
                                onClick={
                                    onApprove
                                }
                                disabled={
                                    submitting
                                }
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#3F8E67] text-[11px] font-bold text-white transition hover:bg-[#347957] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <Check
                                    size={
                                        14
                                    }
                                />

                                {submitting
                                    ? "Đang xử lý..."
                                    : "Duyệt"}
                            </button>


                            <button
                                type="button"
                                onClick={
                                    onReject
                                }
                                disabled={
                                    submitting
                                }
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[#D95C64] text-[11px] font-bold text-white transition hover:bg-[#C84E57] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                <X
                                    size={
                                        14
                                    }
                                />

                                Từ chối
                            </button>

                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}


function DetailSection({
    title,
    children,
}) {
    return (
        <div className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">

            <div className="border-b border-[#E6EEF4] px-3 py-2.5">

                <h4 className="text-[11px] font-extrabold text-[#2F416D]">
                    {title}
                </h4>

            </div>

            {children}
        </div>
    );
}


function DetailRow({
    icon,
    label,
    value,
}) {
    return (
        <div className="grid grid-cols-[105px_1fr] items-center gap-3 border-b border-[#EDF2F6] px-3 py-2.5 last:border-b-0">

            <div className="flex items-center gap-1.5 text-[#7895A5]">

                {icon}

                <span className="text-[9.5px] font-semibold">
                    {label}
                </span>

            </div>

            <span className="break-words text-[10.5px] font-bold text-[#344B63]">
                {value ||
                    "--"}
            </span>

        </div>
    );
}