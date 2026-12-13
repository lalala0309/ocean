import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";

import { useChatSocket, type ChatToast } from "../../contexts/ChatSocketProvider";
import ChatAvatar from "./ChatAvatar";

// =====================================================
// TOAST TIN NHẮN MỚI CHO PROVIDER VÀ NHÂN VIÊN
// Giống ChatToastContainer của web: hiện 4 giây, bấm vào mở phòng.
// Dữ liệu toast lấy từ ChatSocketProvider (đã có sẵn, dùng chung với khách).
// =====================================================

export type WorkChatOpenRoom = (toast: ChatToast) => void;

let registeredOpener: WorkChatOpenRoom | null = null;

// Gọi trong ProviderBottomTabs / StaffBottomTabs để toast biết cách mở màn chi tiết chat.
export function useRegisterWorkChatOpener(open: WorkChatOpenRoom) {
    useEffect(() => {
        registeredOpener = open;
        return () => {
            if (registeredOpener === open) registeredOpener = null;
        };
    }, [open]);
}

export default function WorkChatToast() {
    const { toast, dismissToast } = useChatSocket();
    const insets = useSafeAreaInsets();
    if (!toast) return null;

    const isInternal = toast.roomType === "INTERNAL_STORE";
    const roomTitle = isInternal
        ? `${toast.providerName || toast.roomName || "Cửa hàng"} - Nội bộ`
        : toast.targetDisplayName || toast.roomName || "Tin nhắn mới";
    const name = isInternal ? roomTitle : toast.senderName || roomTitle;
    const avatar = toast.senderAvatar || toast.targetAvatarUrl || toast.avatarUrl;
    const preview =
        toast.messageType === "IMAGE"
            ? "Đã gửi hình ảnh"
            : `${isInternal && toast.senderName ? `${toast.senderName}: ` : ""}${toast.lastMessage || "Bạn có tin nhắn mới"}`;

    const openRoom = () => {
        const open = registeredOpener;
        dismissToast();
        if (open) open(toast);
    };

    return (
        <View pointerEvents="box-none" style={[styles.layer, { top: insets.top + 8 }]}>
            <View style={styles.card}>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Mở tin nhắn từ ${name}`}
                    onPress={openRoom}
                    style={styles.content}
                >
                    <ChatAvatar src={avatar} name={name} roomType={toast.roomType} size="lg" />
                    <View style={styles.text}>
                        <Text numberOfLines={1} style={styles.name}>{name}</Text>
                        <Text numberOfLines={2} style={styles.preview}>{preview}</Text>
                    </View>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Đóng thông báo tin nhắn"
                    hitSlop={8}
                    onPress={dismissToast}
                    style={styles.close}
                >
                    <X size={18} color="#64748B" />
                </Pressable>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    layer: { position: "absolute", left: 10, right: 10, zIndex: 10000, elevation: 30 },
    card: {
        flexDirection: "row",
        alignItems: "center",
        padding: 12,
        borderRadius: 14,
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderColor: "#CBD9E6",
        shadowColor: "#2F416D",
        shadowOpacity: 0.18,
        shadowRadius: 9,
        shadowOffset: { width: 0, height: 4 },
        elevation: 8,
    },
    content: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center" },
    text: { flex: 1, marginLeft: 10 },
    name: { fontSize: 13, fontWeight: "700", color: "#2F416D" },
    preview: { marginTop: 3, fontSize: 12, lineHeight: 17, color: "#64748B" },
    close: { width: 32, height: 36, alignItems: "center", justifyContent: "center" },
});
