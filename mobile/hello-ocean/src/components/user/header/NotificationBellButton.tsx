import { Bell } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { UserStackParamList } from "../../../navigation/types";
import { useUserNotificationContext } from "../../../contexts/UserNotificationContext";
import type { FocusSection } from "../../notification/UserNotificationModal";

type Props = {
    unreadCount?: number;
    onPress?: () => void;
    color?: string;
    onOpenBooking?: (bookingId: number, focusSection?: FocusSection) => void;
};

export default function NotificationBellButton({ onOpenBooking, onPress, color = "#2F416D" }: Props) {
    const navigation = useNavigation<NativeStackNavigationProp<UserStackParamList>>();
    const { data, visible, open } = useUserNotificationContext();
    const count = Number.isFinite(data.unreadCount)
        ? Math.max(0, Math.floor(data.unreadCount))
        : 0;

    if (visible) {
        return <View style={styles.button} />;
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Thông báo, ${count} chưa đọc`}
            onPress={onPress ?? (() => open(navigation, onOpenBooking))}
            hitSlop={6}
            style={styles.button}
        >
            <Bell size={24} color={color} strokeWidth={2} />
            {count > 0 && (
                <View pointerEvents="none" style={styles.badge}>
                    <Text allowFontScaling={false} numberOfLines={1} style={styles.badgeText}>
                        {count > 99 ? "99+" : count}
                    </Text>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    button: {
        width: 40,
        height: 40,
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
        overflow: "visible",
    },
    badge: {
        position: "absolute",
        top: 0,
        right: 0,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        borderRadius: 9,
        borderWidth: 1.5,
        borderColor: "#FFFFFF",
        backgroundColor: "#EF4444",
        alignItems: "center",
        justifyContent: "center",
    },
    badgeText: {
        color: "#FFFFFF",
        fontSize: 10,
        fontWeight: "700",
        lineHeight: 12,
        includeFontPadding: false,
    },
});
