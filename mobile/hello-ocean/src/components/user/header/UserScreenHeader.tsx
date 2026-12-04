import { ArrowLeft, Heart } from "lucide-react-native";
import { Pressable, View } from "react-native";
import UserHeaderTitle from "./UserHeaderTitle";
import NotificationBellButton from "./NotificationBellButton";
import type { FocusSection } from "../../notification/UserNotificationModal";

type Props = {
    title: string;
    subtitle?: string;
    onBack?: () => void;
    onFavoritePress?: () => void;
    showBack?: boolean;
    showFavorite?: boolean;
    showNotification?: boolean;
    favoriteActive?: boolean;
    onOpenNotificationBooking?: (bookingId: number, focusSection?: FocusSection) => void;
    // Temporary compatibility with screens not migrated yet.
    onNotificationPress?: () => void;
    notificationUnread?: boolean;
    notificationUnreadCount?: number;
};

export default function UserScreenHeader({
    title,
    subtitle,
    onBack,
    onFavoritePress,
    showBack = true,
    showFavorite = true,
    showNotification = true,
    favoriteActive = false,
    onOpenNotificationBooking,
    onNotificationPress,
}: Props) {
    return (
        <View className="h-14 flex-row items-center border-b border-slate-200 bg-white px-3">
            {showBack && (
                <Pressable
                    onPress={onBack}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Quay lại"
                    className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB] active:opacity-60"
                >
                    <ArrowLeft size={20} color="#2F416D" strokeWidth={2} />
                </Pressable>
            )}
            <View className={`min-w-0 flex-1 ${showBack ? "ml-3" : ""}`}>
                <UserHeaderTitle title={title} subtitle={subtitle} />
            </View>
            <View className="ml-3 shrink-0 flex-row items-center">
                {showFavorite && (
                    <Pressable
                        onPress={onFavoritePress}
                        hitSlop={10}
                        accessibilityRole="button"
                        accessibilityLabel="Yêu thích"
                        className="h-10 w-10 items-center justify-center active:opacity-60"
                    >
                        <Heart
                            size={24}
                            color="#2F416D"
                            fill={favoriteActive ? "#2F416D" : "transparent"}
                            strokeWidth={2}
                        />
                    </Pressable>
                )}
                {showNotification && (
                    <View className="ml-2">
                        <NotificationBellButton
                            onOpenBooking={onOpenNotificationBooking}
                            onPress={onNotificationPress}
                        />
                    </View>
                )}
            </View>
        </View>
    );
}
