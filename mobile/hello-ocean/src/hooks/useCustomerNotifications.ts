import { useUserNotificationContext } from "../contexts/UserNotificationContext";

import type useCustomerNotificationsSource from "./useCustomerNotificationsSource";

// All customer screens now read the same notification state.
export default function useCustomerNotifications(): ReturnType<typeof useCustomerNotificationsSource> {
    return useUserNotificationContext().data;
}
