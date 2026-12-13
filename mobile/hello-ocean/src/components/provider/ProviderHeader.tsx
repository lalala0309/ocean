import {
    Bell,
    LogOut,
    UserRound,
} from "lucide-react-native";

import {
    Alert,
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    useAuth,
} from "../../hooks/useAuth";

import {
    getProviderProfile,
} from "../../api/ProviderApi";

import { useNavigation } from "@react-navigation/native";
import { useProviderNotifications } from "../../contexts/ProviderNotificationContext";

type ProviderHeaderProps = {
    avatarUrl?: string | null;
    notificationCount?: number;
    onPressNotification?: () => void;
    onPressProfile?: () => void;
};

export default function ProviderHeader({
    avatarUrl = null,
    notificationCount = 0,
    onPressNotification,
    onPressProfile,
}: ProviderHeaderProps) {
    const {
        user,
        logout,
    } = useAuth();

    const navigation = useNavigation();
    const notifications = useProviderNotifications();

    const badgeCount = notificationCount || notifications.data.unreadCount;

    const handlePressNotification =
        onPressNotification ?? (() => notifications.open(navigation as any));

    // Bấm avatar: nếu màn không truyền onPressProfile thì mở tab Hồ sơ
    const handlePressProfile =
        onPressProfile ??
        (() =>
            (navigation as any).navigate("ProviderTabs", {
                screen: "ProviderProfile",
            }));

    const [
        headerAvatarUrl,
        setHeaderAvatarUrl,
    ] = useState<string | null>(
        avatarUrl ?? null,
    );

    const [
        providerName,
        setProviderName,
    ] = useState(
        "Nhà cung cấp",
    );

    const handleLogout = () => {
        Alert.alert(
            "Đăng xuất",
            "Bạn có chắc chắn muốn đăng xuất không?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Đăng xuất",
                    style: "destructive",
                    onPress: async () => {
                        await logout();
                    },
                },
            ],
        );
    };

    useEffect(() => {
        const loadProfile =
            async () => {
                try {
                    if (!user?.authId) {
                        setHeaderAvatarUrl(
                            avatarUrl ?? null,
                        );

                        setProviderName(
                            "Nhà cung cấp",
                        );

                        return;
                    }

                    const profile =
                        await getProviderProfile(
                            user.authId,
                        );

                    /*
                     * TÊN PROVIDER
                     *
                     * Tùy response backend của bạn đang dùng field nào,
                     * giữ các fallback bên dưới để tránh bị undefined.
                     */
                   const resolvedName =
                        profile.shopName ??
                        profile.ownerFullName ??
                        "Nhà cung cấp";

                    setProviderName(
                        resolvedName,
                    );

                    /*
                     * AVATAR
                     */
                    const rawAvatar =
                        avatarUrl ??
                        profile.avatarUrl;

                    if (!rawAvatar) {
                        setHeaderAvatarUrl(
                            null,
                        );

                        return;
                    }

                    if (
                        rawAvatar.startsWith(
                            "http://",
                        ) ||
                        rawAvatar.startsWith(
                            "https://",
                        )
                    ) {
                        setHeaderAvatarUrl(
                            rawAvatar,
                        );

                        return;
                    }

                    const apiOrigin = (
                        process.env
                            .EXPO_PUBLIC_API_URL ??
                        "http://192.168.1.7:8080"
                    ).replace(
                        /\/$/,
                        "",
                    );

                    const resolvedAvatar =
                        `${apiOrigin}${
                            rawAvatar.startsWith(
                                "/",
                            )
                                ? ""
                                : "/"
                        }${rawAvatar}`;

                    setHeaderAvatarUrl(
                        resolvedAvatar,
                    );
                } catch (error) {
                    console.error(
                        "LOAD PROVIDER HEADER PROFILE ERROR:",
                        error,
                    );
                }
            };

        void loadProfile();
    }, [
        avatarUrl,
        user?.authId,
    ]);

    return (
        <View
            className="
                flex-row
                items-center
                justify-between
                bg-primary
                px-5
                py-3
            "
        >
            {/* LEFT: AVATAR + PROVIDER NAME */}
            <View className="flex-1 flex-row items-center pr-3">
                <Pressable
                    onPress={handlePressProfile}
                    className="
                        h-10
                        w-10
                        items-center
                        justify-center
                        overflow-hidden
                        rounded-full
                        bg-white/15
                    "
                >
                    {headerAvatarUrl ? (
                        <Image
                            source={{
                                uri: headerAvatarUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <UserRound
                            size={20}
                            color="#FFFFFF"
                        />
                    )}
                </Pressable>

                <Text
                    numberOfLines={1}
                    className="
                        ml-3
                        flex-1
                        text-[17px]
                        font-bold
                        text-white
                    "
                >
                    {providerName}
                </Text>
            </View>

            {/* RIGHT */}
            <View className="flex-row items-center gap-2">
                <Pressable
                    onPress={
                        handlePressNotification
                    }
                    className="
                        relative
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                    "
                >
                    <Bell
                        size={20}
                        color="#FFFFFF"
                    />

                    {badgeCount > 0 && (
                        <View
                            className="
                                absolute
                                -right-1
                                -top-1
                                h-[18px]
                                min-w-[18px]
                                items-center
                                justify-center
                                rounded-full
                                bg-danger
                                px-1
                            "
                        >
                            <Text className="text-[9px] font-bold text-white">
                                {badgeCount > 99 ? "99+" : badgeCount}
                            </Text>
                        </View>
                    )}
                </Pressable>

                <Pressable
                    onPress={
                        handleLogout
                    }
                    className="
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                        active:opacity-80
                    "
                >
                    <LogOut
                        size={19}
                        color="#FFFFFF"
                    />
                </Pressable>
            </View>
        </View>
    );
}