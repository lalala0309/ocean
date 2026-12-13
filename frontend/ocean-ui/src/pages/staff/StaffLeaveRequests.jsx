import { parseApiDateTime, BOOKING_SCHEDULE_OFFSET, formatApiDateTime, formatApiDate, DISPLAY_TIME_ZONE } from "../../utils/dateTime";
import {
    CalendarDays,
    ChevronRight,
    Clock3,
    FileText,
    Plus,
    RefreshCcw,
    Search,
    X,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";

import {
    cancelEmployeeLeaveRequest,
    createEmployeeLeaveRequest,
    getMyEmployeeLeaveRequests,
} from "../../api/ProviderApi";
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


const formatDateTime = (value) => {
    if (!value) return "--";

    return formatApiDateTime(value);
};


const formatDate = (value) => {
    if (!value) return "--";

    return formatApiDate(value);
};


const getLeaveDateText = (item) => {
    if (!item?.startDateTime) return "--";

    const start =
        parseApiDateTime(item.startDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!start) return "--";

    if (item.leaveType === "FULL_DAY") {
        const end =
            parseApiDateTime(item.endDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!end) return "--";

        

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
        item.leaveType === "FULL_DAY"
    ) {
        return "Cả ngày";
    }

    const start =
        parseApiDateTime(item.startDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!start) return "--";

    const end =
        parseApiDateTime(item.endDateTime, BOOKING_SCHEDULE_OFFSET);
    if (!end) return "--";

    const startTime =
        start.toLocaleTimeString(
            "vi-VN",
            { timeZone: DISPLAY_TIME_ZONE, 
                hour: "2-digit",
                minute: "2-digit",
            }
        );

    const endTime =
        end.toLocaleTimeString(
            "vi-VN",
            { timeZone: DISPLAY_TIME_ZONE, 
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


export default function StaffLeaveRequests() {
    const { user } = useAuth();

    const [
        leaveRequests,
        setLeaveRequests,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        openCreateModal,
        setOpenCreateModal,
    ] = useState(false);

    const [
        statusFilter,
        setStatusFilter,
    ] = useState("ALL");

    const [
        search,
        setSearch,
    ] = useState("");

    const [
        selectedRequest,
        setSelectedRequest,
    ] = useState(null);


    const authId =
        user?.authId ||
        localStorage.getItem("authId");


    const loadLeaveRequests = async () => {
        if (!authId) return;

        try {
            setLoading(true);

            const data =
                await getMyEmployeeLeaveRequests(
                    authId
                );

            setLeaveRequests(
                Array.isArray(data)
                    ? data
                    : []
            );

            setSelectedRequest(
                (current) => {
                    if (!current) {
                        return null;
                    }

                    const updated =
                        (
                            Array.isArray(data)
                                ? data
                                : []
                        ).find(
                            (item) =>
                                item.leaveRequestId ===
                                current.leaveRequestId
                        );

                    return (
                        updated ||
                        null
                    );
                }
            );
        } catch (error) {
            console.error(
                "LOAD LEAVE REQUESTS ERROR",
                error
            );

            setLeaveRequests([]);
            setSelectedRequest(null);
        } finally {
            setLoading(false);
        }
    };

    const handleCancelRequest = async (item) => {
        if (!item || item.status !== "PENDING") {
            return;
        }

        const confirmed = window.confirm(
            "Bạn có chắc muốn hủy yêu cầu nghỉ này không?"
        );

        if (!confirmed) {
            return;
        }

        try {
            await cancelEmployeeLeaveRequest(
                authId,
                item.leaveRequestId
            );

            setSelectedRequest(null);

            await loadLeaveRequests();
        } catch (error) {
            console.error(
                "CANCEL LEAVE REQUEST ERROR",
                error
            );

            alert(
                error.response?.data?.message ||
                "Không thể hủy yêu cầu nghỉ"
            );
        }
    };

    useEffect(() => {
        loadLeaveRequests();
    }, [authId]);

    // Có thông báo nghỉ phép mới (được duyệt/từ chối) thì tải lại danh sách
    useEffect(() => {
        const handler = () => {
            loadLeaveRequests();
        };

        window.addEventListener("ocean:leave-notification", handler);

        return () => {
            window.removeEventListener("ocean:leave-notification", handler);
        };
    }, [authId]);

    const requestCount =
        useMemo(
            () => ({
                all:
                    leaveRequests.length,

                pending:
                    leaveRequests.filter(
                        (item) =>
                            item.status ===
                            "PENDING"
                    ).length,

                approved:
                    leaveRequests.filter(
                        (item) =>
                            item.status ===
                            "APPROVED"
                    ).length,

                rejected:
                    leaveRequests.filter(
                        (item) =>
                            item.status ===
                            "REJECTED"
                    ).length,
            }),
            [leaveRequests]
        );


    const filteredLeaveRequests =
        useMemo(() => {
            const keyword =
                search
                    .trim()
                    .toLowerCase();

            return leaveRequests.filter(
                (item) => {
                    const matchStatus =
                        statusFilter ===
                            "ALL" ||
                        item.status ===
                            statusFilter;

                    const matchSearch =
                        !keyword ||
                        (
                            item.reason ||
                            ""
                        )
                            .toLowerCase()
                            .includes(
                                keyword
                            ) ||
                        String(
                            item.leaveRequestId ||
                            ""
                        ).includes(
                            keyword
                        ) ||
                        getLeaveTypeText(
                            item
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
            leaveRequests,
            statusFilter,
            search,
        ]);


    return (
        <div className="mx-auto min-h-screen max-w-7xl rounded-xl bg-[#F5EFEB] px-2 pb-3 pt-0 text-[#2F416D]">

            {/* HEADER */}
            <div className="flex flex-col gap-2 border-b border-[#D9E6F2] pb-2.5 md:flex-row md:items-center md:justify-between">

                <div>
                    <h1 className="text-base font-extrabold uppercase tracking-tight text-[#2F416D]">
                        Đơn xin nghỉ của tôi
                    </h1>

                    <p className="mt-0.5 text-[11px] text-[#587C8D]">
                        Theo dõi trạng thái và lịch sử các yêu cầu nghỉ đã gửi.
                    </p>
                </div>


                <div className="flex items-center gap-2">

                    <button
                        type="button"
                        onClick={
                            loadLeaveRequests
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] font-bold text-[#587C8D] shadow-sm transition hover:bg-[#F8FBFD]"
                    >
                        <RefreshCcw
                            size={13}
                        />

                        Làm mới
                    </button>


                    <button
                        type="button"
                        onClick={() =>
                            setOpenCreateModal(
                                true
                            )
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[11px] font-extrabold text-white shadow-sm transition hover:bg-[#44598A]"
                    >
                        <Plus
                            size={14}
                        />

                        Tạo yêu cầu nghỉ
                    </button>

                </div>
            </div>


            {/* FILTER + SEARCH */}
            <div className="mt-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">

                <div className="flex flex-wrap items-center gap-2">

                    <MiniStat
                        label="Tất cả"
                        value={
                            requestCount.all
                        }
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
                            requestCount.pending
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
                            requestCount.approved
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
                            requestCount.rejected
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
                                Lịch sử yêu cầu nghỉ
                            </h2>

                            <p className="mt-0.5 text-[10px] text-[#7895A5]">
                                Các yêu cầu nghỉ bạn đã gửi đến nhà cung cấp.
                            </p>
                        </div>


                        <span className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#587C8D]">
                            {
                                filteredLeaveRequests.length
                            }{" "}
                            yêu cầu
                        </span>

                    </div>


                    {loading ? (
                        <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-[#D9E6F2] bg-white text-[11px] text-[#587C8D]">
                            Đang tải yêu cầu nghỉ...
                        </div>
                    ) : leaveRequests.length ===
                      0 ? (
                        <EmptyLeaveRequests />
                    ) : filteredLeaveRequests.length ===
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
                                Thử thay đổi từ khóa hoặc trạng thái lọc.
                            </p>

                        </div>
                    ) : (
                        <div className="space-y-2.5">

                            {filteredLeaveRequests.map(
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
                                            setSelectedRequest(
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
                <div className="w-[370px] shrink-0">

                    {selectedRequest ? (
                        <LeaveRequestDetail
                            item={selectedRequest}
                            onClose={() =>
                                setSelectedRequest(null)
                            }
                            onCancel={() =>
                                handleCancelRequest(
                                    selectedRequest
                                )
                            }
                        />
                    ) : (
                        <LeaveRequestDetailEmpty />
                    )}

                </div>
            </div>


            {/* CREATE MODAL */}
            {openCreateModal && (
                <CreateLeaveRequestModal
                    authId={
                        authId
                    }
                    onClose={() =>
                        setOpenCreateModal(
                            false
                        )
                    }
                    onCreated={async () => {
                        setOpenCreateModal(
                            false
                        );

                        await loadLeaveRequests();
                    }}
                />
            )}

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
            <div className="grid grid-cols-[minmax(150px,1fr)_minmax(145px,1fr)_minmax(120px,0.8fr)_auto] items-center gap-4">

                {/* TYPE */}
                <div className="flex min-w-0 items-center gap-3">

                    <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                            item.leaveType ===
                            "FULL_DAY"
                                ? "bg-[#EEF5FB] text-[#587C8D]"
                                : "bg-[#F5F0FF] text-[#705C9A]"
                        }`}
                    >
                        {item.leaveType ===
                        "FULL_DAY" ? (
                            <CalendarDays
                                size={16}
                            />
                        ) : (
                            <Clock3
                                size={16}
                            />
                        )}
                    </div>


                    <div className="min-w-0">

                        <p className="truncate text-[11.5px] font-extrabold text-[#2F416D]">
                            {getLeaveTypeText(
                                item
                            )}
                        </p>

                        <p className="mt-0.5 text-[9px] font-semibold text-[#8AA0AC]">
                            #NR
                            {
                                item.leaveRequestId
                            }
                        </p>

                    </div>
                </div>


                {/* DATE */}
                <div className="min-w-0">

                    <div className="flex items-center gap-1.5">

                        <CalendarDays
                            size={13}
                            className="shrink-0 text-[#7895A5]"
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


            {item.reviewNote && (
                <div className="mt-2 border-t border-[#EDF2F6] pt-2">

                    <p className="truncate text-[9.5px] font-semibold text-[#7895A5]">
                        Phản hồi:{" "}
                        {
                            item.reviewNote
                        }
                    </p>

                </div>
            )}

        </button>
    );
}


function LeaveRequestDetail({
    item,
    onClose,
    onCancel,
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
                            Thông tin đơn nghỉ của bạn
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

                    {/* SUMMARY */}
                    <div className="flex items-center gap-3">

                        <div
                            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${
                                item.leaveType ===
                                "FULL_DAY"
                                    ? "bg-[#EEF5FB] text-[#587C8D]"
                                    : "bg-[#F5F0FF] text-[#705C9A]"
                            }`}
                        >
                            {item.leaveType ===
                            "FULL_DAY" ? (
                                <CalendarDays
                                    size={22}
                                />
                            ) : (
                                <Clock3
                                    size={22}
                                />
                            )}
                        </div>


                        <div className="min-w-0 flex-1">

                            <h3 className="text-[13px] font-extrabold text-[#2F416D]">
                                {getLeaveTypeText(
                                    item
                                )}
                            </h3>

                            <p className="mt-0.5 text-[9.5px] font-semibold text-[#8AA0AC]">
                                Yêu cầu #NR
                                {
                                    item.leaveRequestId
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


                    {/* INFO */}
                    <DetailSection
                        title="Thông tin nghỉ"
                    >
                        <DetailRow
                            icon={
                                <CalendarDays
                                    size={13}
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
                                    size={13}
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
                                    size={13}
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


                    {/* RESPONSE */}
                    <DetailSection
                        title="Phản hồi từ nhà cung cấp"
                    >
                        <div className="px-3 py-3">

                            {item.reviewNote ? (
                                <p className="text-[11px] leading-5 text-[#455D72]">
                                    {
                                        item.reviewNote
                                    }
                                </p>
                            ) : (
                                <p className="text-[10.5px] italic text-[#8AA0AC]">
                                    {item.status ===
                                    "PENDING"
                                        ? "Yêu cầu đang chờ nhà cung cấp xử lý."
                                        : "Không có ghi chú phản hồi."}
                                </p>
                            )}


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

                </div>

                {item.status === "PENDING" && (
                    <div className="shrink-0 border-t border-[#D9E6F2] bg-white p-3">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="h-9 w-full rounded-xl border border-rose-200 bg-rose-50 text-[11px] font-bold text-rose-600 transition hover:bg-rose-100"
                        >
                            Hủy yêu cầu
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}


function LeaveRequestDetailEmpty() {
    return (
        <div className="flex min-h-[500px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#C9D9E5] bg-white/70 px-6 text-center">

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


function EmptyLeaveRequests() {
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
                Bạn chưa tạo yêu cầu nghỉ nào.
            </p>


            <p className="mt-1 text-[10px] text-[#9AAEB8]">
                Nhấn “Tạo yêu cầu nghỉ” để gửi yêu cầu mới.
            </p>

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


function CreateLeaveRequestModal({
    authId,
    onClose,
    onCreated,
}) {
    const [
        leaveType,
        setLeaveType,
    ] = useState("FULL_DAY");

    const [
        startDate,
        setStartDate,
    ] = useState("");

    const [
        endDate,
        setEndDate,
    ] = useState("");

    const [
        leaveDate,
        setLeaveDate,
    ] = useState("");

    const [
        startTime,
        setStartTime,
    ] = useState("");

    const [
        endTime,
        setEndTime,
    ] = useState("");

    const [
        reason,
        setReason,
    ] = useState("");

    const [
        submitting,
        setSubmitting,
    ] = useState(false);


    const handleSubmit =
        async (event) => {
            event.preventDefault();

            if (!authId) {
                alert(
                    "Không xác định được tài khoản nhân viên"
                );

                return;
            }


            if (!reason.trim()) {
                alert(
                    "Vui lòng nhập lý do nghỉ"
                );

                return;
            }


            let payload;


            if (
                leaveType ===
                "FULL_DAY"
            ) {
                if (!startDate) {
                    alert(
                        "Vui lòng chọn ngày bắt đầu"
                    );

                    return;
                }


                payload = {
                    leaveType:
                        "FULL_DAY",

                    startDate,

                    endDate:
                        endDate ||
                        startDate,

                    reason:
                        reason.trim(),
                };
            } else {
                if (
                    !leaveDate ||
                    !startTime ||
                    !endTime
                ) {
                    alert(
                        "Vui lòng chọn đầy đủ ngày và thời gian nghỉ"
                    );

                    return;
                }


                payload = {
                    leaveType:
                        "HOURLY",

                    leaveDate,

                    startTime,

                    endTime,

                    reason:
                        reason.trim(),
                };
            }


            try {
                setSubmitting(
                    true
                );

                await createEmployeeLeaveRequest(
                    authId,
                    payload
                );

                alert(
                    "Đã gửi yêu cầu nghỉ"
                );

                await onCreated();
            } catch (error) {
                console.error(
                    "CREATE LEAVE REQUEST ERROR",
                    error
                );

                alert(
                    error.response
                        ?.data
                        ?.message ||
                        "Không thể tạo yêu cầu nghỉ"
                );
            } finally {
                setSubmitting(
                    false
                );
            }
        };


    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 px-4 backdrop-blur-[1px]">

            <div className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white shadow-2xl">

                {/* HEADER */}
                <div className="flex items-start justify-between border-b border-[#D9E6F2] bg-[#F8FBFD] px-5 py-4">

                    <div>
                        <h2 className="text-[14px] font-extrabold text-[#2F416D]">
                            Tạo yêu cầu nghỉ
                        </h2>

                        <p className="mt-0.5 text-[10.5px] text-[#587C8D]">
                            Chọn loại nghỉ và thời gian phù hợp.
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


                <form
                    onSubmit={
                        handleSubmit
                    }
                    className="space-y-4 p-5"
                >

                    {/* TYPE */}
                    <div>

                        <label className="mb-2 block text-[10.5px] font-extrabold text-[#2F416D]">
                            Loại nghỉ
                        </label>


                        <div className="grid grid-cols-2 gap-2">

                            <button
                                type="button"
                                onClick={() =>
                                    setLeaveType(
                                        "FULL_DAY"
                                    )
                                }
                                className={`flex min-h-[62px] items-center gap-3 rounded-xl border px-3 text-left transition ${
                                    leaveType ===
                                    "FULL_DAY"
                                        ? "border-[#7FA6C4] bg-[#EEF5FB] ring-1 ring-[#DCEAF4]"
                                        : "border-[#D9E6F2] bg-white hover:bg-[#F8FBFD]"
                                }`}
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#587C8D] shadow-sm">
                                    <CalendarDays
                                        size={16}
                                    />
                                </div>

                                <div>
                                    <p className="text-[11px] font-extrabold text-[#2F416D]">
                                        Cả ngày
                                    </p>

                                    <p className="mt-0.5 text-[9px] text-[#7895A5]">
                                        Nghỉ một hoặc nhiều ngày
                                    </p>
                                </div>
                            </button>


                            <button
                                type="button"
                                onClick={() =>
                                    setLeaveType(
                                        "HOURLY"
                                    )
                                }
                                className={`flex min-h-[62px] items-center gap-3 rounded-xl border px-3 text-left transition ${
                                    leaveType ===
                                    "HOURLY"
                                        ? "border-[#7FA6C4] bg-[#EEF5FB] ring-1 ring-[#DCEAF4]"
                                        : "border-[#D9E6F2] bg-white hover:bg-[#F8FBFD]"
                                }`}
                            >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[#587C8D] shadow-sm">
                                    <Clock3
                                        size={16}
                                    />
                                </div>

                                <div>
                                    <p className="text-[11px] font-extrabold text-[#2F416D]">
                                        Theo giờ
                                    </p>

                                    <p className="mt-0.5 text-[9px] text-[#7895A5]">
                                        Nghỉ trong một khoảng giờ
                                    </p>
                                </div>
                            </button>

                        </div>
                    </div>


                    {/* DATE / TIME */}
                    {leaveType ===
                    "FULL_DAY" ? (
                        <div className="grid grid-cols-2 gap-3">

                            <Field label="Từ ngày">

                                <input
                                    type="date"
                                    value={
                                        startDate
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setStartDate(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    className="h-9 w-full rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#7FA6C4]"
                                />

                            </Field>


                            <Field label="Đến ngày">

                                <input
                                    type="date"
                                    value={
                                        endDate
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setEndDate(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    className="h-9 w-full rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#7FA6C4]"
                                />

                            </Field>

                        </div>
                    ) : (
                        <div className="space-y-3">

                            <Field label="Ngày nghỉ">

                                <input
                                    type="date"
                                    value={
                                        leaveDate
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setLeaveDate(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    className="h-9 w-full rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#7FA6C4]"
                                />

                            </Field>


                            <div className="grid grid-cols-2 gap-3">

                                <Field label="Giờ bắt đầu">

                                    <input
                                        type="time"
                                        value={
                                            startTime
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setStartTime(
                                                event
                                                    .target
                                                    .value
                                            )
                                        }
                                        className="h-9 w-full rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#7FA6C4]"
                                    />

                                </Field>


                                <Field label="Giờ kết thúc">

                                    <input
                                        type="time"
                                        value={
                                            endTime
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setEndTime(
                                                event
                                                    .target
                                                    .value
                                            )
                                        }
                                        className="h-9 w-full rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] text-[#2F416D] outline-none transition focus:border-[#7FA6C4]"
                                    />

                                </Field>

                            </div>
                        </div>
                    )}


                    {/* REASON */}
                    <Field label="Lý do nghỉ">

                        <textarea
                            rows={4}
                            maxLength={
                                1000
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
                            placeholder="Nhập lý do nghỉ..."
                            className="w-full resize-none rounded-xl border border-[#D9E6F2] px-3 py-2.5 text-[11px] leading-5 text-[#2F416D] outline-none transition placeholder:text-[#9AAEB8] focus:border-[#7FA6C4]"
                        />


                        <p className="mt-1 text-right text-[9px] text-[#9AAEB8]">
                            {
                                reason.length
                            }
                            /1000
                        </p>

                    </Field>


                    {/* FOOTER */}
                    <div className="flex justify-end gap-2 border-t border-[#EDF2F6] pt-3">

                        <button
                            type="button"
                            onClick={
                                onClose
                            }
                            className="h-8 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[11px] font-semibold text-[#2F416D] transition hover:bg-[#F8FBFD]"
                        >
                            Hủy
                        </button>


                        <button
                            type="submit"
                            disabled={
                                submitting
                            }
                            className="h-8 rounded-lg bg-[#2F416D] px-4 text-[11px] font-bold text-white transition hover:bg-[#44598A] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {submitting
                                ? "Đang gửi..."
                                : "Gửi yêu cầu"}
                        </button>

                    </div>

                </form>
            </div>
        </div>
    );
}


function Field({
    label,
    children,
}) {
    return (
        <div>

            <label className="mb-1.5 block text-[10.5px] font-bold text-[#2F416D]">
                {label}
            </label>

            {children}

        </div>
    );
}