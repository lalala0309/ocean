import {
    Bell,
    LogOut,
    UserRound,
} from "lucide-react-native";

import {
    Image,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    useCallback,
    useState,
} from "react";

import {
    useFocusEffect,
} from "@react-navigation/native";

import {
    getMyEmployeeProfile,
} from "../../api/ProviderApi";

import {
    useAuth,
} from "../../hooks/useAuth";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

function resolveImageUrl(
    path?: string | null,
) {
    if (!path) {
        return "";
    }

    if (
        path.startsWith("http://") ||
        path.startsWith("https://")
    ) {
        return path;
    }

    return `${API_BASE_URL}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
}

type Props = {
    onMessagesPress?: () => void;
    onNotificationsPress?: () => void;
    onProfilePress?: () => void;
    unreadCount?: number;
};

export default function StaffHeader({
    onMessagesPress,
    onNotificationsPress,
    onProfilePress,
    unreadCount = 0,
}: Props) {
    const {
        user,
        logout,
    } = useAuth();

    const [
        staffProfile,
        setStaffProfile,
    ] = useState<any>(null);

    const loadStaffProfile =
        useCallback(async () => {
            if (!user?.authId) {
                return;
            }

            try {
                const data =
                    await getMyEmployeeProfile(
                        Number(user.authId),
                    );

                setStaffProfile(data);
            } catch (error) {
                console.error(
                    "LOAD STAFF HEADER PROFILE ERROR:",
                    error,
                );
            }
        }, [user?.authId]);

    useFocusEffect(
        useCallback(() => {
            void loadStaffProfile();
        }, [loadStaffProfile]),
    );

    const avatarUrl =
        resolveImageUrl(
            staffProfile?.avatarUrl ??
            user?.avatarUrl,
        );

    return (
        <View className="flex-row items-center bg-[#2F416D] px-5 py-3">
            {/* PROFILE */}
            <Pressable
                onPress={
                    onProfilePress
                }
                className="flex-1 flex-row items-center active:opacity-70"
            >
                <View className="h-11 w-11 items-center justify-center overflow-hidden rounded-full bg-[#CBD9E6]">
                    {avatarUrl ? (
                        <Image
                            source={{
                                uri: avatarUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="cover"
                        />
                    ) : (
                        <UserRound
                            size={21}
                            color="#2F416D"
                        />
                    )}
                </View>

                <View className="ml-3 flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-[14px] font-semibold text-white"
                    >
                        {staffProfile?.fullName ??
                            user?.fullName ??
                            "Nhân viên"}
                    </Text>

                    <Text className="mt-0.5 text-[10px] text-[#CBD9E6]">
                        Nhân viên
                    </Text>
                </View>
            </Pressable>

            {/* NOTIFICATION */}
            <Pressable
                onPress={
                    onNotificationsPress
                }
                className="relative ml-1 h-10 w-10 items-center justify-center rounded-xl active:bg-white"
            >
                <Bell
                    size={20}
                    color="#FFFFFF"
                />

                <View className="absolute right-[8px] top-[8px] h-2 w-2 rounded-full bg-red-500" />
            </Pressable>
            
            {/* LOGOUT */}
            <Pressable
                onPress={logout}
                className="ml-1 h-10 w-10 items-center justify-center rounded-xl active:bg-white/10"
            >
                <LogOut
                    size={20}
                    color="#FFFFFF"
                />
            </Pressable>
        </View>
    );
}