// API boundary cho Admin Chat.
// Hiện tại các hàm bên dưới lấy dữ liệu từ mocks để frontend chạy độc lập.
// Khi backend Chat Admin sẵn sàng, chỉ thay phần triển khai trong file này
// bằng apiClient/axios và giữ nguyên tên hàm cùng cấu trúc dữ liệu trả về.

import {
    chatReportDecisionActions,
    chatReportStatusOptions,
    chatReports,
    chatResolutionActionOptions,
    chatResolutionHistory,
    chatRoomStatusOptions,
    chatRoomTypeOptions,
    chatRooms,
    chatSeverityOptions,
} from "../../../mocks/admin/chatAdminData";

function delay(value, ms = 120) {
    return new Promise((resolve) => {
        window.setTimeout(() => resolve(value), ms);
    });
}

function normalizeText(value) {
    return String(value ?? "").trim().toLowerCase();
}

function roomMatchesKeyword(room, keyword) {
    const normalized = normalizeText(keyword);
    if (!normalized) return true;

    const haystack = [
        room.code,
        room.roomKey,
        room.groupName,
        room.provider?.name,
        room.provider?.code,
        room.booking?.code,
        room.booking?.serviceName,
        ...(room.participants ?? []).flatMap((participant) => [
            participant.code,
            participant.name,
        ]),
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    return haystack.includes(normalized);
}

function reportMatchesKeyword(report, keyword) {
    const normalized = normalizeText(keyword);
    if (!normalized) return true;

    const haystack = [
        report.code,
        report.roomCode,
        report.reporter,
        report.reporterCode,
        report.targetAuthor,
        report.targetId,
        report.violationLabel,
        report.violationCategory,
        report.assignedTo,
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    return haystack.includes(normalized);
}

function historyMatchesKeyword(item, keyword) {
    const normalized = normalizeText(keyword);
    if (!normalized) return true;

    const haystack = [
        item.roomCode,
        item.reportCode,
        item.action,
        item.actionLabel,
        item.actor,
        item.result,
        item.note,
    ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

    return haystack.includes(normalized);
}

function getRoomSummary() {
    return {
        total: chatRooms.length,
        active: chatRooms.filter((room) => room.status === "ACTIVE").length,
        locked: chatRooms.filter((room) => room.status === "LOCKED").length,
        blocked: chatRooms.filter((room) => room.status === "BLOCKED").length,
        closed: chatRooms.filter((room) => room.status === "CLOSED").length,
    };
}

function getReportSummary() {
    return {
        total: chatReports.length,
        open: chatReports.filter((report) => report.status === "OPEN").length,
        inProgress: chatReports.filter((report) => report.status === "IN_PROGRESS").length,
        resolved: chatReports.filter((report) => report.status === "RESOLVED").length,
        high: chatReports.filter((report) => report.severity === "HIGH").length,
    };
}

export async function getChatRoomList({
    keyword = "",
    roomType = "ALL",
    status = "ALL",
    cursor = 0,
    size = 8,
} = {}) {
    const filtered = [...chatRooms]
        .sort(
            (a, b) =>
                new Date(b.lastActivityAtIso).getTime() -
                new Date(a.lastActivityAtIso).getTime(),
        )
        .filter((room) => roomMatchesKeyword(room, keyword))
        .filter((room) => roomType === "ALL" || room.type === roomType)
        .filter((room) => status === "ALL" || room.status === status);

    const start = Number(cursor) || 0;
    const items = filtered.slice(start, start + size);
    const nextCursor = start + items.length < filtered.length ? start + items.length : null;

    return delay({
        items,
        total: filtered.length,
        nextCursor,
        summary: getRoomSummary(),
        options: {
            roomTypes: chatRoomTypeOptions,
            roomStatuses: chatRoomStatusOptions,
        },
    });
}

export async function getChatRoomDetail(roomId) {
    const room = chatRooms.find((item) => String(item.id) === String(roomId)) ?? null;

    if (!room) {
        return delay(null);
    }

    const reports = chatReports
        .filter((report) => room.reportIds?.includes(report.id))
        .sort(
            (a, b) =>
                new Date(b.createdAtIso).getTime() -
                new Date(a.createdAtIso).getTime(),
        );

    const history = chatResolutionHistory
        .filter((item) => room.resolutionHistoryIds?.includes(item.id))
        .sort(
            (a, b) =>
                new Date(b.timeIso).getTime() -
                new Date(a.timeIso).getTime(),
        );

    return delay({ room, reports, history });
}

export async function getChatReportList({
    keyword = "",
    status = "ALL",
    severity = "ALL",
    roomId = null,
} = {}) {
    const items = [...chatReports]
        .sort(
            (a, b) =>
                new Date(b.createdAtIso).getTime() -
                new Date(a.createdAtIso).getTime(),
        )
        .filter((report) => reportMatchesKeyword(report, keyword))
        .filter((report) => status === "ALL" || report.status === status)
        .filter((report) => severity === "ALL" || report.severity === severity)
        .filter((report) => !roomId || String(report.roomId) === String(roomId));

    return delay({
        items,
        total: items.length,
        summary: getReportSummary(),
        options: {
            statuses: chatReportStatusOptions,
            severities: chatSeverityOptions,
        },
    });
}

export async function getChatReportDetail(reportId) {
    const report = chatReports.find((item) => String(item.id) === String(reportId)) ?? null;

    if (!report) {
        return delay(null);
    }

    const history = chatResolutionHistory
        .filter((item) => String(item.reportId) === String(reportId))
        .sort(
            (a, b) =>
                new Date(b.timeIso).getTime() -
                new Date(a.timeIso).getTime(),
        );

    return delay({
        report,
        history,
        decisionActions: chatReportDecisionActions,
    });
}

export async function getChatResolutionHistory({
    keyword = "",
    action = "ALL",
    actor = "ALL",
    roomId = null,
} = {}) {
    const actorOptions = [
        ...new Set(chatResolutionHistory.map((item) => item.actor).filter(Boolean)),
    ];

    const items = [...chatResolutionHistory]
        .sort(
            (a, b) =>
                new Date(b.timeIso).getTime() -
                new Date(a.timeIso).getTime(),
        )
        .filter((item) => historyMatchesKeyword(item, keyword))
        .filter((item) => action === "ALL" || item.action === action)
        .filter((item) => actor === "ALL" || item.actor === actor)
        .filter((item) => !roomId || String(item.roomId) === String(roomId));

    return delay({
        items,
        total: items.length,
        summary: {
            total: chatResolutionHistory.length,
            confirmed: chatResolutionHistory.filter((item) => item.action === "CONFIRMED").length,
            locked: chatResolutionHistory.filter((item) => item.action === "LOCK_ROOM").length,
            blocked: chatResolutionHistory.filter((item) => item.action === "BLOCK_ROOM").length,
            actors: actorOptions.length,
        },
        options: {
            actions: chatResolutionActionOptions,
            actors: [
                { value: "ALL", label: "Tất cả người xử lý" },
                ...actorOptions.map((item) => ({ value: item, label: item })),
            ],
        },
    });
}

export async function submitChatReportDecision(reportId, payload) {
    return delay({
        success: true,
        reportId,
        payload,
    }, 180);
}
