import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { UserStackParamList } from "../navigation/types";
import { useAuth } from "../hooks/useAuth";
import useCustomerNotificationsSource from "../hooks/useCustomerNotificationsSource";
import UserNotificationModal from "../components/notification/UserNotificationModal";
import type { FocusSection } from "../components/notification/UserNotificationModal";

type Navigation = NativeStackNavigationProp<UserStackParamList>;
type BookingHandler = (bookingId: number, focusSection?: FocusSection) => void;
type NotificationData = ReturnType<typeof useCustomerNotificationsSource>;
type ContextValue = {
    data: NotificationData;
    visible: boolean;
    open: (navigation: Navigation, onOpenBooking?: BookingHandler) => void;
    close: () => void;
};

const UserNotificationContext = createContext<ContextValue | null>(null);

export function useUserNotificationContext() {
    const value = useContext(UserNotificationContext);
    if (!value) {
        throw new Error("UserNotificationProvider is missing.");
    }
    return value;
}

export function UserNotificationProvider({ children }: { children: ReactNode }) {
    const data = useCustomerNotificationsSource();
    const { accessToken, user } = useAuth();
    const [target, setTarget] = useState<{
        navigation: Navigation;
        onOpenBooking?: BookingHandler;
    } | null>(null);

    const close = useCallback(() => setTarget(null), []);
    const open = useCallback((navigation: Navigation, onOpenBooking?: BookingHandler) => {
        if (accessToken) {
            setTarget({ navigation, onOpenBooking });
        }
    }, [accessToken]);

    useEffect(() => {
        close();
    }, [user?.authId, accessToken, close]);

    const visible = Boolean(target && accessToken);
    const value = useMemo(() => ({ data, visible, open, close }), [data, visible, open, close]);

    return (
        <UserNotificationContext.Provider value={value}>
            {children}
            {target && accessToken && (
                <UserNotificationModal
                    visible={visible}
                    onClose={close}
                    data={data}
                    navigationOverride={target.navigation}
                    onOpenBooking={target.onOpenBooking}
                />
            )}
        </UserNotificationContext.Provider>
    );
}
