import {
    BriefcaseBusiness,
    Flag,
    History,
    MessagesSquare,
    ShieldAlert,
    UserRound,
    UsersRound,
} from "lucide-react";
import { SeverityBadge } from "./ChatStatusBadge";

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

function SectionCard({ icon: Icon, title, description, children }) {
    return (
        <section className="rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-start gap-2 border-b border-[#E2E8F0] px-4 py-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#F8FAFC] text-[#587C8D]">
                    <Icon className="h-4 w-4" />
                </div>
                <div>
                    <h2 className="text-sm font-semibold text-[#172033]">{title}</h2>
                    {description ? <p className="mt-0.5 text-xs text-[#64748B]">{description}</p> : null}
                </div>
            </div>
            <div className="p-4">{children}</div>
        </section>
    );
}

function InfoRow({ label, value }) {
    return (
        <div className="grid grid-cols-[132px_1fr] gap-3 py-1.5 text-sm">
            <span className="text-[#64748B]">{label}</span>
            <span className="font-medium text-[#172033]">{value}</span>
        </div>
    );
}

export function RoomInformationSection({ room }) {
    return (
        <SectionCard
            icon={MessagesSquare}
            title="Thông tin phòng"
            description="Thông tin quản lý và vòng đời của phòng chat."
        >
            <div className="divide-y divide-slate-100">
                <InfoRow label="Mã phòng" value={formatId(room.code)} />
                <InfoRow label="Loại phòng" value={ROOM_TYPE_LABELS[room.type] ?? room.type} />
                {room.groupName ? <InfoRow label="Tên nhóm" value={room.groupName} /> : null}
                <InfoRow label="Ngày tạo" value={room.createdAt} />
                <InfoRow label="Gần nhất" value={room.lastActivityAt} />
                <InfoRow label="Số tin nhắn" value={room.messageCount.toLocaleString("vi-VN")} />
            </div>
        </SectionCard>
    );
}

export function BookingSection({ room, onOpenBooking }) {
    return (
        <SectionCard
            icon={BriefcaseBusiness}
            title="Nghiệp vụ liên quan"
            description="Booking hoặc nhà cung cấp gắn với phòng chat."
        >
            {room.booking ? (
                <button
                    type="button"
                    onClick={() => onOpenBooking?.(room.booking.id)}
                    className="block w-full rounded-md border border-[#E2E8F0] p-3 text-left transition-colors hover:bg-[#F8FAFC]"
                >
                    <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold text-[#2F416D]">
                            {formatId(room.booking.code)}
                        </span>
                        <span className="text-xs text-[#64748B]">{room.booking.status}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#172033]">{room.booking.serviceName}</p>
                    <p className="mt-1 text-xs text-[#64748B]">
                        {room.booking.scheduledAt} · {room.booking.providerName}
                    </p>
                </button>
            ) : room.provider ? (
                <div className="rounded-md border border-[#E2E8F0] p-3">
                    <p className="text-sm font-semibold text-[#172033]">{room.provider.name}</p>
                    <p className="mt-1 text-xs text-[#64748B]">{formatId(room.provider.code)}</p>
                </div>
            ) : (
                <p className="text-sm text-[#64748B]">Không có nghiệp vụ liên quan.</p>
            )}
        </SectionCard>
    );
}

export function ParticipantsSection({ participants = [] }) {
    return (
        <SectionCard
            icon={UsersRound}
            title="Người tham gia"
            description={`${participants.length} tài khoản trong phòng chat.`}
        >
            <div className="divide-y divide-slate-100">
                {participants.map((participant) => (
                    <div key={participant.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F8FAFC] text-[#587C8D]">
                            <UserRound className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-[#172033]">{participant.name}</p>
                            <p className="mt-0.5 text-xs text-[#64748B]">
                                {ROLE_LABELS[participant.role] ?? participant.role} · {formatId(participant.code)}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </SectionCard>
    );
}

export function ViolationsSection({ violations = [] }) {
    return (
        <SectionCard
            icon={ShieldAlert}
            title="Vi phạm ghi nhận"
            description="Chỉ hiển thị thông tin vi phạm đã phát sinh từ báo cáo hoặc quyết định xử lý."
        >
            {violations.length ? (
                <div className="grid gap-2">
                    {violations.map((violation) => (
                        <div key={violation.id} className="rounded-md border border-[#E2E8F0] p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <Flag className="h-4 w-4 text-[#587C8D]" />
                                    <span className="text-sm font-semibold text-[#172033]">{violation.label}</span>
                                </div>
                                <SeverityBadge severity={violation.severity} />
                            </div>
                            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-[#64748B]">
                                <span>{violation.reportCount} báo cáo</span>
                                <span>{violation.messageCount} tin nhắn liên quan</span>
                                <span>{violation.occurredAt}</span>
                                <span>{violation.status === "RESOLVED" ? "Đã xử lý" : "Chưa kết thúc"}</span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-[#64748B]">Chưa ghi nhận vi phạm trong phòng chat này.</p>
            )}
        </SectionCard>
    );
}

export function ReportsSection({ reports = [], onOpenReport }) {
    return (
        <SectionCard
            icon={Flag}
            title="Báo cáo liên quan"
            description={`${reports.length} báo cáo gắn với phòng chat.`}
        >
            {reports.length ? (
                <div className="grid gap-2">
                    {reports.map((report) => (
                        <button
                            key={report.id}
                            type="button"
                            onClick={() => onOpenReport?.(report.id)}
                            className="block w-full rounded-md border border-[#E2E8F0] p-3 text-left hover:bg-[#F8FAFC]"
                        >
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-sm font-semibold text-[#2F416D]">
                                    {formatId(report.code)}
                                </span>
                                <span className="text-xs text-[#64748B]">{report.statusLabel}</span>
                            </div>
                            <p className="mt-1 text-sm text-[#172033]">{report.violationLabel}</p>
                            <p className="mt-1 text-xs text-[#64748B]">{report.createdAt}</p>
                        </button>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-[#64748B]">Không có báo cáo liên quan.</p>
            )}
        </SectionCard>
    );
}

export function ResolutionHistorySection({ history = [] }) {
    return (
        <SectionCard
            icon={History}
            title="Lịch sử xử lý"
            description="Các thao tác đã được ghi nhận cho cuộc hội thoại này."
        >
            {history.length ? (
                <div>
                    {history.map((item, index) => (
                        <div key={item.id} className="relative flex gap-3 pb-4 last:pb-0">
                            {index !== history.length - 1 ? (
                                <span className="absolute left-[7px] top-4 h-[calc(100%-4px)] w-px bg-[#E2E8F0]" />
                            ) : null}
                            <div className="relative mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#CBD9E6] bg-white">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#587C8D]" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-medium text-[#172033]">{item.actionLabel}</p>
                                    <span className="text-xs text-[#94A3B8]">{item.time}</span>
                                </div>
                                <p className="mt-1 text-xs leading-5 text-[#64748B]">{item.note}</p>
                                <p className="mt-1 text-xs font-medium text-[#475569]">Xử lý bởi {item.actor}</p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-sm text-[#64748B]">Chưa có lịch sử xử lý.</p>
            )}
        </SectionCard>
    );
}
