import {
    ArrowLeft,
    Bell,
    Heart,
} from "lucide-react-native";

import {
    Pressable,
    View,
} from "react-native";

import UserHeaderTitle from "./UserHeaderTitle";

type Props = {
    title: string;

    subtitle?: string;

    onBack?: () => void;

    onFavoritePress?: () => void;

    onNotificationPress?: () => void;

    showBack?: boolean;

    showFavorite?: boolean;

    showNotification?: boolean;

    favoriteActive?: boolean;

    notificationUnread?: boolean;
};

export default function UserScreenHeader({
    title,
    subtitle,

    onBack,
    onFavoritePress,
    onNotificationPress,

    showBack = true,

    showFavorite = true,

    showNotification = true,

    favoriteActive = false,

    notificationUnread = false,
}: Props) {
    return (
        <View className="h-14 flex-row items-center border-b border-slate-200 bg-white px-3">
            {/* ================================= */}
            {/* LEFT */}
            {/* ================================= */}

            {showBack && (
                <Pressable
                    onPress={
                        onBack
                    }
                    hitSlop={
                        10
                    }
                    className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB] active:opacity-60"
                >
                    <ArrowLeft
                        size={
                            20
                        }
                        color="#2F416D"
                        strokeWidth={
                            2
                        }
                    />
                </Pressable>
            )}

            {/* ================================= */}
            {/* TITLE */}
            {/* ================================= */}

            <View
                className={`flex-1 ${
                    showBack
                        ? "ml-3"
                        : ""
                }`}
            >
                <UserHeaderTitle
                    title={
                        title
                    }
                    subtitle={
                        subtitle
                    }
                />
            </View>

            {/* ================================= */}
            {/* ACTIONS */}
            {/* ================================= */}

            <View className="ml-3 flex-row items-center">
                {showFavorite && (
                    <Pressable
                        onPress={
                            onFavoritePress
                        }
                        hitSlop={10}
                        className="h-10 w-10 items-center justify-center active:opacity-60"
                    >
                        <Heart
                            size={24}
                            color="#2F416D"
                            fill={
                                favoriteActive
                                    ? "#2F416D"
                                    : "transparent"
                            }
                            strokeWidth={2}
                        />
                    </Pressable>
                )}

                {showNotification && (
                    <Pressable
                        onPress={
                            onNotificationPress
                        }
                        hitSlop={10}
                        className="relative ml-2 h-10 w-10 items-center justify-center active:opacity-60"
                    >
                        <Bell
                            size={24}
                            color="#2F416D"
                            strokeWidth={2}
                        />

                        {notificationUnread && (
                            <View className="absolute right-[6px] top-[5px] h-[7px] w-[7px] rounded-full border border-white bg-red-500" />
                        )}
                    </Pressable>
                )}
            </View>
        </View>
    );
}