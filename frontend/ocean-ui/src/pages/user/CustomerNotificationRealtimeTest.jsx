import { parseApiDateTime, DISPLAY_TIME_ZONE } from "../../utils/dateTime";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    Bell,
    CheckCircle2,
    CircleAlert,
    Link2,
    Link2Off,
    RefreshCw,
    Trash2,
    Wifi,
    WifiOff,
} from "lucide-react";

import {
    connectCustomerNotificationSocket,
} from "../../websocket/CustomerNotificationSocket";

/*
 * =========================================================
 * CUSTOMER NOTIFICATION REALTIME TEST
 * =========================================================
 *
 * Chức năng:
 *
 * 1. Kết nối STOMP bằng JWT Customer.
 * 2. Subscribe /user/queue/notifications.
 * 3. Hiển thị thông báo mới ngay khi nhận.
 * 4. Cập nhật actionStatus theo notificationId.
 * 5. Không tạo notification trùng.
 * 6. Hiển thị connection logs.
 *
 * Chỉ dùng để kiểm thử.
 * Không thay thế giao diện chuông thông báo thật.
 */

const MAX_LOGS = 100;

const STATUS_CONFIG = {
    CONNECTED: {
        label: "Đã kết nối",
        color: "text-green-700",
        background: "bg-green-50",
    },
    CONNECTING: {
        label: "Đang kết nối",
        color: "text-blue-700",
        background: "bg-blue-50",
    },
    RECONNECTING: {
        label: "Đang kết nối lại",
        color: "text-orange-700",
        background: "bg-orange-50",
    },
    DISCONNECTED: {
        label: "Chưa kết nối",
        color: "text-slate-600",
        background: "bg-slate-100",
    },
    ERROR: {
        label: "Lỗi kết nối",
        color: "text-red-700",
        background: "bg-red-50",
    },
};

function createLog(message, type = "INFO") {
    return {
        id: crypto.randomUUID(),
        time: new Date().toLocaleTimeString("vi-VN"),
        message,
        type,
    };
}

function formatDate(value) {
    if (!value) return "—";

    const date = (parseApiDateTime(value) ?? new Date(NaN));

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE });
}

export default function CustomerNotificationRealtimeTest() {
    /*
     * =========================================================
     * STATE
     * =========================================================
     */
    const [token, setToken] = useState("");

    const [connectionStatus, setConnectionStatus] =
        useState("DISCONNECTED");

    const [notifications, setNotifications] =
        useState([]);

    const [logs, setLogs] = useState([]);

    const [receivedCount, setReceivedCount] =
        useState(0);

    /*
     * =========================================================
     * REFS
     * =========================================================
     */
    const disconnectRef = useRef(null);

    const connectionIdRef = useRef(0);

    const notificationMapRef = useRef(
        new Map()
    );

    /*
     * =========================================================
     * ADD LOG
     * =========================================================
     */
    const addLog = useCallback(
        (message, type = "INFO") => {
            setLogs((previous) =>
                [
                    createLog(message, type),
                    ...previous,
                ].slice(0, MAX_LOGS)
            );
        },
        []
    );

    /*
     * =========================================================
     * HANDLE NOTIFICATION
     * =========================================================
     */
    const handleNotification = useCallback(
        (incoming) => {
            if (
                !incoming ||
                incoming.notificationId == null
            ) {
                addLog(
                    "Nhận payload không hợp lệ.",
                    "ERROR"
                );
                return;
            }

            const id = String(
                incoming.notificationId
            );

            const existing =
                notificationMapRef.current.get(id);

            const merged = {
                ...existing,
                ...incoming,
            };

            /*
             * Upsert theo notificationId.
             *
             * CREATED:
             * thêm bản ghi mới.
             *
             * ACTION UPDATED:
             * cập nhật bản ghi hiện tại.
             *
             * Không tạo dòng trùng.
             */
            notificationMapRef.current.set(
                id,
                merged
            );

            const items = Array.from(
                notificationMapRef.current.values()
            ).sort(
                (a, b) =>
                    Number(b.notificationId) -
                    Number(a.notificationId)
            );

            setNotifications(items);

            setReceivedCount(
                (previous) => previous + 1
            );

            if (existing) {
                addLog(
                    `UPDATED #${id}: ` +
                    `${existing.actionStatus ?? "N/A"} → ` +
                    `${incoming.actionStatus ?? "N/A"}`,
                    "UPDATED"
                );
            } else {
                addLog(
                    `CREATED #${id}: ${incoming.type}`,
                    "CREATED"
                );
            }
        },
        [addLog]
    );

    /*
     * =========================================================
     * DISCONNECT
     * =========================================================
     */
    const disconnect = useCallback(() => {
        connectionIdRef.current += 1;

        const cleanup = disconnectRef.current;

        disconnectRef.current = null;

        if (cleanup) {
            cleanup();
        }

        setConnectionStatus(
            "DISCONNECTED"
        );

        addLog(
            "Đã ngắt kết nối Notification.",
            "INFO"
        );
    }, [addLog]);

    /*
     * =========================================================
     * CONNECT
     * =========================================================
     */
    const connect = () => {
        if (disconnectRef.current) {
            return;
        }

        const cleanToken = token
            .trim()
            .replace(/^Bearer\s+/i, "");

        if (!cleanToken) {
            addLog(
                "Vui lòng nhập JWT Customer.",
                "ERROR"
            );
            return;
        }

        const connectionId =
            ++connectionIdRef.current;

        try {
            setConnectionStatus(
                "CONNECTING"
            );

            addLog(
                "Đang kết nối tới Notification Service..."
            );

            const cleanup =
                connectCustomerNotificationSocket({
                    token: cleanToken,

                    onConnect: () => {
                        if (
                            connectionId !==
                            connectionIdRef.current
                        ) {
                            return;
                        }

                        setConnectionStatus(
                            "CONNECTED"
                        );

                        addLog(
                            "STOMP CONNECTED. " +
                            "Đã subscribe /user/queue/notifications",
                            "SUCCESS"
                        );
                    },

                    onNotification: (notification) => {
                        if (
                            connectionId !==
                            connectionIdRef.current
                        ) {
                            return;
                        }

                        handleNotification(
                            notification
                        );
                    },

                    onError: (error) => {
                        if (
                            connectionId !==
                            connectionIdRef.current
                        ) {
                            return;
                        }

                        setConnectionStatus(
                            "ERROR"
                        );

                        addLog(
                            error?.message ||
                            "Lỗi WebSocket không xác định.",
                            "ERROR"
                        );
                    },

                    onDisconnect: () => {
                        if (
                            connectionId !==
                            connectionIdRef.current
                        ) {
                            return;
                        }

                        setConnectionStatus(
                            "DISCONNECTED"
                        );

                        addLog(
                            "Kết nối WebSocket đã đóng."
                        );
                    },

                    onReconnecting: () => {
                        if (
                            connectionId !==
                            connectionIdRef.current
                        ) {
                            return;
                        }

                        setConnectionStatus(
                            "RECONNECTING"
                        );

                        addLog(
                            "Đang chờ kết nối lại..."
                        );
                    },
                });

            disconnectRef.current =
                cleanup;

        } catch (error) {
            setConnectionStatus("ERROR");

            addLog(
                error?.message ||
                "Không thể khởi tạo WebSocket.",
                "ERROR"
            );
        }
    };

    /*
     * =========================================================
     * CLEAR NOTIFICATIONS
     * =========================================================
     */
    const clearNotifications = () => {
        notificationMapRef.current.clear();

        setNotifications([]);

        setReceivedCount(0);

        addLog(
            "Đã xóa dữ liệu realtime đang hiển thị."
        );
    };

    /*
     * =========================================================
     * CLEAR LOGS
     * =========================================================
     */
    const clearLogs = () => {
        setLogs([]);
    };

    /*
     * =========================================================
     * CLEANUP
     * =========================================================
     */
    useEffect(() => {
        return () => {
            connectionIdRef.current += 1;

            disconnectRef.current?.();

            disconnectRef.current = null;
        };
    }, []);

    const currentStatus =
        STATUS_CONFIG[connectionStatus] ||
        STATUS_CONFIG.DISCONNECTED;

    const isConnected =
        connectionStatus === "CONNECTED";

    const isConnecting =
        connectionStatus === "CONNECTING" ||
        connectionStatus === "RECONNECTING";

    /*
     * =========================================================
     * RENDER
     * =========================================================
     */
    return (
        <div className="min-h-screen bg-[#F8FAFC] px-4 py-6 text-[#2F416D]">
            <div className="mx-auto max-w-5xl space-y-5">

                {/* HEADER */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="flex items-center gap-2 text-xl font-bold">
                            <Bell
                                size={22}
                                className="text-[#2F416D]"
                            />

                            Customer Notification Realtime Test
                        </h1>

                        <p className="mt-1 text-xs text-[#587C8D]">
                            Kiểm thử STOMP WebSocket Notification
                            dành riêng cho khách hàng Ocean.
                        </p>
                    </div>

                    <span
                        className={[
                            "inline-flex items-center gap-2",
                            "rounded-full px-3 py-1.5",
                            "text-xs font-semibold",
                            currentStatus.background,
                            currentStatus.color,
                        ].join(" ")}
                    >
                        {isConnected ? (
                            <Wifi size={14} />
                        ) : (
                            <WifiOff size={14} />
                        )}

                        {currentStatus.label}
                    </span>
                </div>

                {/* CONNECTION PANEL */}
                <div className="rounded-2xl border border-[#D9E6F2] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                        <Link2 size={17} />

                        <h2 className="text-sm font-bold">
                            Kết nối Customer WebSocket
                        </h2>
                    </div>

                    <label className="mb-1 block text-xs font-semibold">
                        JWT Customer
                    </label>

                    <input
                        type="password"
                        value={token}
                        disabled={
                            isConnected ||
                            isConnecting
                        }
                        onChange={(event) =>
                            setToken(
                                event.target.value
                            )
                        }
                        placeholder="Dán JWT Customer vào đây"
                        autoComplete="off"
                        className={[
                            "w-full rounded-xl",
                            "border border-[#D9E6F2]",
                            "px-3 py-2.5 text-sm",
                            "outline-none",
                            "focus:border-[#587C8D]",
                        ].join(" ")}
                    />

                    <p className="mt-2 text-[11px] text-[#587C8D]">
                        JWT được gửi qua STOMP CONNECT header.
                        Không đưa token vào URL.
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                        <button
                            type="button"
                            onClick={connect}
                            disabled={
                                isConnected ||
                                isConnecting
                            }
                            className={[
                                "inline-flex items-center gap-2",
                                "rounded-xl bg-[#2F416D]",
                                "px-4 py-2.5",
                                "text-xs font-semibold text-white",
                                "disabled:opacity-50",
                            ].join(" ")}
                        >
                            {isConnecting ? (
                                <RefreshCw
                                    size={15}
                                    className="animate-spin"
                                />
                            ) : (
                                <Link2 size={15} />
                            )}

                            Kết nối
                        </button>

                        <button
                            type="button"
                            onClick={disconnect}
                            disabled={
                                !disconnectRef.current
                            }
                            className={[
                                "inline-flex items-center gap-2",
                                "rounded-xl border",
                                "border-[#D9E6F2]",
                                "px-4 py-2.5",
                                "text-xs font-semibold",
                                "disabled:opacity-50",
                            ].join(" ")}
                        >
                            <Link2Off size={15} />
                            Ngắt kết nối
                        </button>

                        <button
                            type="button"
                            onClick={clearNotifications}
                            className={[
                                "inline-flex items-center gap-2",
                                "rounded-xl border",
                                "border-[#D9E6F2]",
                                "px-4 py-2.5",
                                "text-xs font-semibold",
                            ].join(" ")}
                        >
                            <Trash2 size={15} />
                            Xóa danh sách test
                        </button>
                    </div>
                </div>

                {/* STATS */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <StatCard
                        label="Trạng thái"
                        value={
                            isConnected
                                ? "Online"
                                : "Offline"
                        }
                    />

                    <StatCard
                        label="Thông báo duy nhất"
                        value={
                            notifications.length
                        }
                    />

                    <StatCard
                        label="Tổng message đã nhận"
                        value={
                            receivedCount
                        }
                    />
                </div>

                {/* NOTIFICATIONS */}
                <div className="rounded-2xl border border-[#D9E6F2] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="flex items-center gap-2 text-sm font-bold">
                            <Bell size={17} />
                            Thông báo realtime
                        </h2>

                        <span className="text-xs text-[#587C8D]">
                            {notifications.length} thông báo
                        </span>
                    </div>

                    {notifications.length === 0 ? (
                        <div className="py-12 text-center">
                            <Bell
                                size={28}
                                className="mx-auto mb-3 text-[#A8BAC8]"
                            />

                            <p className="text-sm font-medium">
                                Chưa nhận được thông báo realtime
                            </p>

                            <p className="mt-1 text-xs text-[#587C8D]">
                                Hãy giữ kết nối và tạo
                                một sự kiện Booking mới.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {notifications.map(
                                (notification) => (
                                    <NotificationCard
                                        key={
                                            notification.notificationId
                                        }
                                        notification={
                                            notification
                                        }
                                    />
                                )
                            )}
                        </div>
                    )}
                </div>

                {/* LOGS */}
                <div className="rounded-2xl border border-[#D9E6F2] bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-sm font-bold">
                            Nhật ký WebSocket
                        </h2>

                        <button
                            type="button"
                            onClick={clearLogs}
                            className="text-xs font-medium text-[#587C8D] hover:underline"
                        >
                            Xóa log
                        </button>
                    </div>

                    {logs.length === 0 ? (
                        <p className="py-6 text-center text-xs text-[#587C8D]">
                            Chưa có nhật ký kết nối.
                        </p>
                    ) : (
                        <div className="max-h-72 space-y-1 overflow-y-auto rounded-xl bg-[#F8FAFC] p-3">
                            {logs.map((log) => (
                                <div
                                    key={log.id}
                                    className="flex items-start gap-2 py-1 text-[11px]"
                                >
                                    {log.type === "ERROR" ? (
                                        <CircleAlert
                                            size={13}
                                            className="mt-0.5 shrink-0 text-red-500"
                                        />
                                    ) : log.type === "SUCCESS" ? (
                                        <CheckCircle2
                                            size={13}
                                            className="mt-0.5 shrink-0 text-green-600"
                                        />
                                    ) : (
                                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#A8BAC8]" />
                                    )}

                                    <span className="shrink-0 text-[#8FA5B5]">
                                        [{log.time}]
                                    </span>

                                    <span className="break-all text-[#2F416D]">
                                        {log.message}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </div>
    );
}

/*
 * =========================================================
 * STAT CARD
 * =========================================================
 */
function StatCard({ label, value }) {
    return (
        <div className="rounded-xl border border-[#D9E6F2] bg-white p-4">
            <p className="text-[11px] text-[#587C8D]">
                {label}
            </p>

            <p className="mt-1 text-lg font-bold text-[#2F416D]">
                {value}
            </p>
        </div>
    );
}

/*
 * =========================================================
 * NOTIFICATION CARD
 * =========================================================
 */
function NotificationCard({ notification }) {
    const actionStatus =
        notification.actionStatus;

    return (
        <div className="rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#2F416D]">
                    #{notification.notificationId} - {notification.title}
                </p>

                {actionStatus && (
                    <span
                        className={[
                            "rounded-full px-2.5 py-1",
                            "text-[10px] font-semibold",
                            actionStatus === "COMPLETED"
                                ? "bg-green-50 text-green-700"
                                : "bg-orange-50 text-orange-700",
                        ].join(" ")}
                    >
                        {actionStatus}
                    </span>
                )}
            </div>

            <p className="mt-2 text-xs leading-5 text-[#587C8D]">
                {notification.content}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-1 text-[11px] text-[#587C8D] sm:grid-cols-2">
                <p>
                    <strong>Loại:</strong>{" "}
                    {notification.type}
                </p>

                <p>
                    <strong>Booking:</strong>{" "}
                    {notification.referenceId ?? "—"}
                </p>

                <p>
                    <strong>Action:</strong>{" "}
                    {notification.actionType ?? "—"}
                </p>

                <p>
                    <strong>Đã đọc:</strong>{" "}
                    {notification.isRead
                        ? "Có"
                        : "Chưa"}
                </p>

                <p>
                    <strong>Thời gian:</strong>{" "}
                    {formatDate(
                        notification.createdAt
                    )}
                </p>
            </div>
        </div>
    );
}
