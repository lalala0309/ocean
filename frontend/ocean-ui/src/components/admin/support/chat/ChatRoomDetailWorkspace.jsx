import {
    BriefcaseBusiness,
    CalendarClock,
    ChevronRight,
    Clock3,
    Flag,
    History,
    MessageSquareText,
    MessagesSquare,
    ShieldAlert,
    UserRound,
    UsersRound,
} from "lucide-react";
import ChatManagementActionTile from "./ChatManagementActionTile";
import {
    ReportStatusBadge,
    RoomStatusBadge,
    SeverityBadge,
} from "./ChatStatusBadge";

const ROOM_TYPE_LABELS = {
    STORE_CUSTOMER: "Khách hàng · Cửa hàng",
    OWNER_STAFF: "Chủ cửa hàng · Nhân viên",
    BOOKING_STAFF_CUSTOMER: "Khách hàng · Nhân viên theo booking",
    INTERNAL_STORE: "Nhóm nội bộ cửa hàng",
};

const ROLE_LABELS = {
    CUSTOMER: "Khách hàng",
    OWNER: "Chủ cửa hàng",
    STAFF: "Nhân viên",
    SYSTEM: "Hệ thống",
};

function formatId(value) {
    if (!value) return "—";
    return value.startsWith("#") ? value : `#${value}`;
}

function SectionHeading({ icon: Icon, title, trailing }) {
    return (
        <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
                <Icon className="h-[17px] w-[17px] text-[#587C8D]" />
                <h2 className="text-sm font-semibold text-[#172033]">{title}</h2>
            </div>
            {trailing}
        </div>
    );
}

function PropertyRow({ label, children }) {
    return (
        <div className="grid grid-cols-[150px_minmax(0,1fr)] gap-4 border-b border-slate-100 py-2.5 last:border-b-0">
            <span className="text-xs font-medium text-[#64748B]">{label}</span>
            <div className="min-w-0 text-[13px] font-medium text-[#172033]">{children}</div>
        </div>
    );
}

function ParticipantRow({ participant }) {
    return (
        <div className="flex items-center gap-3 border-b border-slate-100 py-2.5 last:border-b-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F3F6F8] text-[#587C8D] ring-1 ring-inset ring-[#E2E8F0]">
                <UserRound className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-[#172033]">{participant.name}</p>
                <p className="mt-0.5 text-xs text-[#64748B]">
                    {ROLE_LABELS[participant.role] ?? participant.role} · {formatId(participant.code)}
                </p>
            </div>
        </div>
    );
}

function ReportCard({ report, onOpen }) {
    return (
        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3">
            <div className="flex items-start gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100">
                    <Flag className="h-4 w-4" />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                            type="button"
                            onClick={() => onOpen?.(report.id)}
                            className="text-[13px] font-semibold text-[#2F416D] hover:underline"
                        >
                            {formatId(report.code)}
                        </button>
                        <ReportStatusBadge status={report.status} />
                    </div>
                    <p className="mt-1 text-[13px] font-semibold text-[#172033]">{report.violationLabel}</p>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                <div>
                    <p className="text-[11px] font-medium text-[#94A3B8]">Đối tượng bị báo cáo</p>
                    <p className="mt-0.5 font-medium text-[#172033]">{report.targetAuthor || "—"}</p>
                </div>
                <div>
                    <p className="text-[11px] font-medium text-[#94A3B8]">Người báo cáo</p>
                    <p className="mt-0.5 font-medium text-[#172033]">{report.reporter || "—"}</p>
                </div>
                <div>
                    <p className="text-[11px] font-medium text-[#94A3B8]">Thời gian</p>
                    <p className="mt-0.5 font-medium text-[#172033]">{report.createdAt}</p>
                </div>
                <div>
                    <p className="text-[11px] font-medium text-[#94A3B8]">Người xử lý</p>
                    <p className="mt-0.5 font-medium text-[#172033]">{report.assignedTo || "Chưa phân công"}</p>
                </div>
            </div>

            <div className="mt-3 border-l-2 border-rose-200 bg-rose-50/50 px-3 py-2.5">
                <p className="text-[11px] font-semibold text-rose-700">Nội dung bị báo cáo</p>
                <p className="mt-1 text-xs leading-5 text-[#475569]">{report.content}</p>
            </div>

            {report.decision ? (
                <div className="mt-2 rounded-md bg-emerald-50/70 px-3 py-2.5">
                    <p className="text-[11px] font-semibold text-emerald-700">Kết quả xử lý</p>
                    <p className="mt-1 text-xs font-medium text-[#172033]">{report.decision.label}</p>
                    <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
                        {report.decision.actor} · {report.decision.decidedAt}
                    </p>
                </div>
            ) : null}

            <button
                type="button"
                onClick={() => onOpen?.(report.id)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#587C8D] hover:text-[#2F416D]"
            >
                Xem chi tiết và xử lý
                <ChevronRight className="h-3.5 w-3.5" />
            </button>
        </div>
    );
}

function RecentHistory({ history = [] }) {
    if (!history.length) {
        return <p className="py-2 text-xs text-[#94A3B8]">Chưa có lịch sử xử lý.</p>;
    }

    return (
        <div className="mt-2">
            {history.slice(0, 3).map((item, index) => (
                <div key={item.id} className="relative flex gap-3 pb-3 last:pb-0">
                    {index !== Math.min(history.length, 3) - 1 ? (
                        <span className="absolute left-[6px] top-3 h-[calc(100%-2px)] w-px bg-[#E2E8F0]" />
                    ) : null}
                    <span className="relative mt-1.5 h-3 w-3 shrink-0 rounded-full border-2 border-white bg-[#587C8D] ring-1 ring-[#CBD9E6]" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#172033]">{item.actionLabel}</p>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                            {item.actor} · {item.time}
                        </p>
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function ChatRoomDetailWorkspace({
    room,
    reports = [],
    history = [],
    onOpenBooking,
    onOpenReport,
    onOpenHistory,
}) {
    const latestViolation = room.violations?.[0];

    return (
        <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
            <div className="border-t-2 border-t-[#2F416D] bg-[#F8FAFC] px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#587C8D] ring-1 ring-inset ring-[#E2E8F0]">
                            {room.type === "INTERNAL_STORE" ? (
                                <UsersRound className="h-[18px] w-[18px]" />
                            ) : (
                                <MessagesSquare className="h-[18px] w-[18px]" />
                            )}
                        </div>
                        <div>
                            <h1 className="text-xl font-semibold tracking-tight text-[#172033]">
                                {formatId(room.code)}
                            </h1>
                            <p className="mt-0.5 text-[13px] text-[#64748B]">
                                {room.groupName || ROOM_TYPE_LABELS[room.type] || room.type}
                            </p>
                        </div>
                    </div>
                    <RoomStatusBadge status={room.status} />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                            <CalendarClock className="h-3.5 w-3.5" /> Ngày tạo
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#172033]">{room.createdAt}</p>
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                            <Clock3 className="h-3.5 w-3.5" /> Hoạt động cuối
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#172033]">{room.lastActivityAt}</p>
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                            <MessageSquareText className="h-3.5 w-3.5" /> Tin nhắn
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#172033]">
                            {room.messageCount.toLocaleString("vi-VN")}
                        </p>
                    </div>
                    <div className="rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]">
                            <UsersRound className="h-3.5 w-3.5" /> Thành viên
                        </p>
                        <p className="mt-1 text-xs font-semibold text-[#172033]">{room.participants.length}</p>
                    </div>
                </div>
            </div>

            <div className="grid xl:grid-cols-[minmax(0,1fr)_390px]">
                <main className="min-w-0 px-5 py-4 xl:border-r xl:border-[#E2E8F0]">
                    <section>
                        <SectionHeading icon={MessageSquareText} title="Thông tin phòng" />
                        <div className="mt-2">
                            <PropertyRow label="Loại phòng">
                                {ROOM_TYPE_LABELS[room.type] ?? room.type}
                            </PropertyRow>
                            {room.groupName ? <PropertyRow label="Tên nhóm">{room.groupName}</PropertyRow> : null}
                            <PropertyRow label="Booking liên quan">
                                {room.booking ? (
                                    <button
                                        type="button"
                                        onClick={() => onOpenBooking?.(room.booking.id)}
                                        className="text-left text-[#2F416D] hover:underline"
                                    >
                                        {formatId(room.booking.code)} · {room.booking.serviceName}
                                        <span className="mt-0.5 block text-xs font-normal text-[#64748B]">
                                            {room.booking.scheduledAt} · {room.booking.providerName}
                                        </span>
                                    </button>
                                ) : (
                                    <span className="font-normal text-[#94A3B8]">Không có booking liên quan</span>
                                )}
                            </PropertyRow>
                            <PropertyRow label="Nhà cung cấp">
                                {room.provider
                                    ? `${room.provider.name} · ${formatId(room.provider.code)}`
                                    : room.booking?.providerName || "—"}
                            </PropertyRow>
                            {room.lockedReason ? (
                                <PropertyRow label={room.status === "BLOCKED" ? "Lý do chặn" : "Lý do khóa"}>
                                    {room.lockedReason}
                                </PropertyRow>
                            ) : null}
                        </div>
                    </section>

                    <section className="mt-5 border-t border-[#E2E8F0] pt-4">
                        <SectionHeading
                            icon={UsersRound}
                            title="Người tham gia"
                            trailing={
                                <span className="text-xs font-medium text-[#94A3B8]">{room.participants.length}</span>
                            }
                        />
                        <div className="mt-2 grid gap-2 md:grid-cols-2">
                            {room.participants.map((participant) => (
                                <ParticipantRow key={participant.id} participant={participant} />
                            ))}
                        </div>
                    </section>
                </main>

                <aside className="bg-[#FCFDFE] px-4 py-4">
                    <SectionHeading icon={BriefcaseBusiness} title="Quản lý phòng" />

                    <div className="mt-3 grid gap-2">
                        <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-semibold text-[#172033]">Vi phạm ghi nhận</p>
                                {latestViolation ? <SeverityBadge severity={latestViolation.severity} /> : null}
                            </div>

                            {latestViolation ? (
                                <div className="mt-2.5 flex items-start gap-2">
                                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                                        <ShieldAlert className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[13px] font-semibold text-[#172033]">{latestViolation.label}</p>
                                        <p className="mt-0.5 text-xs text-[#64748B]">
                                            {latestViolation.reportCount} báo cáo · {latestViolation.messageCount} tin liên quan
                                        </p>
                                        <p className="mt-1 text-[11px] text-[#94A3B8]">
                                            Ghi nhận {latestViolation.occurredAt}
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <p className="mt-2 text-xs leading-5 text-[#64748B]">
                                    Không có vi phạm được ghi nhận trong phòng chat này.
                                </p>
                            )}
                        </div>

                        <section className="rounded-lg border border-[#E2E8F0] bg-white p-3.5">
                            <SectionHeading
                                icon={Flag}
                                title="Báo cáo liên quan"
                                trailing={
                                    reports.length ? (
                                        <span className="rounded-md bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">
                                            {reports.length}
                                        </span>
                                    ) : null
                                }
                            />

                            {reports.length ? (
                                <div className="mt-3 grid gap-2">
                                    {reports.map((report) => (
                                        <ReportCard key={report.id} report={report} onOpen={onOpenReport} />
                                    ))}
                                </div>
                            ) : (
                                <p className="mt-2 text-xs leading-5 text-[#64748B]">
                                    Phòng chat này chưa có báo cáo liên quan.
                                </p>
                            )}
                        </section>

                        <ChatManagementActionTile
                            icon={History}
                            tone="teal"
                            title="Lịch sử xử lý"
                            meta={history.length ? String(history.length) : undefined}
                            description={
                                history.length
                                    ? `Cập nhật gần nhất ${history[0]?.time ?? ""}`
                                    : "Chưa có hoạt động xử lý"
                            }
                            onClick={onOpenHistory}
                        />
                    </div>

                    <section className="mt-4 border-t border-[#E2E8F0] pt-4">
                        <SectionHeading icon={History} title="Xử lý gần đây" />
                        <RecentHistory history={history} />
                    </section>
                </aside>
            </div>
        </div>
    );
}
