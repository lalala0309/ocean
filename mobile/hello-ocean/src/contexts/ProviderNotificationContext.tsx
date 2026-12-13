import {
    createContext, useCallback, useContext, useEffect,
    useMemo, useRef, useState, type ReactNode,
} from "react";

import { useAuth } from "../hooks/useAuth";
import useCustomerNotificationsSource from "../hooks/useCustomerNotificationsSource";
import ProviderNotificationModal from "../components/notification/ProviderNotificationModal";
import { emitLeaveNotification, emitOrderNotification } from "../events/notificationEvents";
import { getNotiCategory, type NotiRole } from "../utils/providerNotificationUtils";

export type NotiNavigation = { navigate: (...args: any[]) => void };

type NotificationData = ReturnType<typeof useCustomerNotificationsSource>;

type ContextValue = {
    data: NotificationData;
    role: NotiRole;
    open: (navigation: NotiNavigation) => void;
    close: () => void;
};

const ProviderNotificationContext = createContext<ContextValue | null>(null);

export function useProviderNotifications() {
    const value = useContext(ProviderNotificationContext);
    if (!value) throw new Error("ProviderNotificationProvider is missing.");
    return value;
}

type Props = { role: NotiRole; children: ReactNode };

export function ProviderNotificationProvider({ role, children }: Props) {
    const data = useCustomerNotificationsSource();
    const { accessToken, user } = useAuth();
    console.log("NOTI PROVIDER", role, accessToken ? "co token" : "khong token");
    const [navigation, setNavigation] = useState<NotiNavigation | null>(null);

    const close = useCallback(() => setNavigation(null), []);
    const open = useCallback(
        (nav: NotiNavigation) => { if (accessToken) setNavigation(nav); },
        [accessToken],
    );

    useEffect(() => { close(); }, [user?.authId, accessToken, close]);

    const lastIdRef = useRef<number | null>(null);
    useEffect(() => { lastIdRef.current = null; }, [user?.authId]);

    useEffect(() => {
        if (data.loading) return;
        const list = data.notifications;
        const newest = list.reduce<(typeof list)[number] | undefined>(
            (max, item) =>
                Number(item.notificationId) > Number(max?.notificationId ?? 0) ? item : max,
            undefined,
        );
        const newestId = Number(newest?.notificationId) || 0;

        if (lastIdRef.current === null) { lastIdRef.current = newestId; return; }

        if (newest && newestId > lastIdRef.current) {
            lastIdRef.current = newestId;
            const category = getNotiCategory(newest);
            if (category === "LEAVE") emitLeaveNotification();
            else if (category === "ORDER") emitOrderNotification();
        }
    }, [data.notifications, data.loading]);

    const value = useMemo(() => ({ data, role, open, close }), [data, role, open, close]);

    return (
        <ProviderNotificationContext.Provider value={value}>
            {children}
            {navigation && accessToken && (
                <ProviderNotificationModal visible onClose={close} navigation={navigation} />
            )}
        </ProviderNotificationContext.Provider>
    );
}