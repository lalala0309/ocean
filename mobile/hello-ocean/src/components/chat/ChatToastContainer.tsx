import { MessageCircleMore, UsersRound, X } from "lucide-react-native";
import {
  DeviceEventEmitter,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useEffect, useRef, useState } from "react";
import { CHAT_TOAST_EVENT } from "../../events/chatEvents";
import { getChatImageUrl } from "./ChatAvatar";

type ChatToast = {
  id: string;
  roomId: number;
  roomType?: string;
  title: string;
  subTitle?: string;
  avatarUrl?: string | null;
  preview: string;
  room?: any;
};

type Props = {
  navigation: any;
  chatRoomScreenName?: string;
};

export default function ChatToastContainer({
  navigation,
  chatRoomScreenName = "UserChatRoom",
}: Props) {
  const [toast, setToast] = useState<ChatToast | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener(CHAT_TOAST_EVENT, (data) => {
      if (!data?.roomId) return;

      const currentRouteName = navigation?.getCurrentRoute?.()?.name;
      if (currentRouteName === "UserChat" || currentRouteName === "UserChatRoom") return;

      const isGroupRoom = data.roomType === "INTERNAL_STORE";
      const isProviderSender =
        [
          "SERVICE_PROVIDER_INDIVIDUAL",
          "SERVICE_PROVIDER_ORGANIZATION",
          "OWNER",
          "PROVIDER",
          "STORE_OWNER",
        ].includes(data.senderRole) ||
        String(data.senderId) === String(data.providerUserId) ||
        String(data.senderId) === String(data.ownerUserId);

      const providerName =
        data.providerName || data.shopName || data.providerShopName || "Nhà cung cấp";

      const title = isGroupRoom
        ? providerName.includes("Nội bộ")
          ? providerName
          : `${providerName} - Nội bộ`
        : isProviderSender
          ? providerName
          : data.senderName || data.targetDisplayName || data.roomName || "Người dùng";

      const subTitle = isGroupRoom ? data.senderName || "Người dùng" : "";
      const avatarUrl = isGroupRoom
        ? null
        : isProviderSender
          ? data.providerAvatarUrl || data.roomAvatar || data.avatarUrl
          : data.senderAvatar || data.targetAvatarUrl || data.roomAvatar || data.avatarUrl;

      const preview =
        data.messageType === "IMAGE"
          ? "[Hình ảnh]"
          : data.lastMessage || data.content || "Bạn có tin nhắn mới";

      const nextToast: ChatToast = {
        id: `${data.roomId}-${Date.now()}`,
        roomId: Number(data.roomId),
        roomType: data.roomType,
        title,
        subTitle,
        avatarUrl,
        preview,
        room: data,
      };

      setToast(nextToast);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setToast(null), 5500);
    });

    return () => {
      subscription.remove();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!toast) return null;

  const openChat = () => {
    const room = toast.room ?? {};
    setToast(null);
    navigation.navigate(chatRoomScreenName, {
      roomId: toast.roomId,
      roomName: room.roomName,
      roomType: room.roomType,
      avatarUrl: room.roomAvatar || room.providerAvatarUrl || room.targetAvatarUrl,
      providerName: room.providerName,
      providerAvatarUrl: room.providerAvatarUrl,
      providerType: room.providerType,
      providerDescription: room.providerDescription,
      providerPhone: room.providerPhone,
      providerEmail: room.providerEmail,
      providerAddress: room.providerAddress,
      providerRatingAvg: room.providerRatingAvg,
      providerRatingCount: room.providerRatingCount,
      providerServiceCategoryName: room.providerServiceCategoryName,
      targetStatus: room.targetStatus,
      targetUserId: room.targetUserId,
      targetDisplayName: room.targetDisplayName,
      bookingChatClosed: room.bookingChatClosed,
      bookingId: room.bookingId,
      bookingCode: room.bookingCode,
      serviceName: room.serviceName,
      packageName: room.packageName,
    });
  };

  const imageUrl = getChatImageUrl(toast.avatarUrl);

  return (
    <View pointerEvents="box-none" style={styles.container}>
      <Pressable onPress={openChat} style={styles.toast}>
        <View style={styles.avatar}>
          {toast.roomType === "INTERNAL_STORE" ? (
            <UsersRound size={20} color="#FFFFFF" />
          ) : imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.avatarImage} />
          ) : (
            <MessageCircleMore size={20} color="#FFFFFF" />
          )}
        </View>

        <View style={styles.content}>
          <Text numberOfLines={1} style={styles.title}>{toast.title}</Text>
          {!!toast.subTitle && <Text numberOfLines={1} style={styles.subTitle}>{toast.subTitle}</Text>}
          <Text numberOfLines={2} style={styles.preview}>{toast.preview}</Text>
        </View>

        <Pressable hitSlop={12} onPress={() => setToast(null)} style={styles.close}>
          <X size={15} color="#64748B" />
        </Pressable>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: "absolute", top: 54, left: 14, right: 14, zIndex: 9999, elevation: 20 },
  toast: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#CBD9E6",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: "#587C8D", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  avatarImage: { width: "100%", height: "100%" },
  content: { flex: 1, marginLeft: 10, paddingRight: 6 },
  title: { color: "#2F416D", fontSize: 13, fontWeight: "600" },
  subTitle: { marginTop: 1, color: "#587C8D", fontSize: 10, fontWeight: "500" },
  preview: { marginTop: 4, color: "#64748B", fontSize: 11, lineHeight: 15 },
  close: { alignSelf: "flex-start", padding: 3 },
});
