import { Building2, Store, User, Users } from "lucide-react-native";
import { Image, StyleSheet, View } from "react-native";

export type ChatAvatarProps = {
  src?: string | null;
  name?: string;
  providerType?: string | null;
  roomType?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  rounded?: "full" | "xl";
};

const SIZE_MAP = { sm: 32, md: 40, lg: 44, xl: 80 };
const ICON_SIZE_MAP = { sm: 15, md: 18, lg: 20, xl: 34 };
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://192.168.1.227:8080";

export const getChatImageUrl = (url?: string | null) => {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file:")) {
    return url;
  }
  return `${API_URL}${url}`;
};

export default function ChatAvatar({
  src,
  providerType,
  roomType,
  size = "md",
  rounded = "full",
}: ChatAvatarProps) {
  const avatarSize = SIZE_MAP[size];
  const iconSize = ICON_SIZE_MAP[size];
  const borderRadius = rounded === "xl" ? 16 : avatarSize / 2;
  const imageUrl = getChatImageUrl(src);

  if (imageUrl) {
    return (
      <Image
        source={{ uri: imageUrl }}
        resizeMode="cover"
        style={{
          width: avatarSize,
          height: avatarSize,
          borderRadius,
          borderWidth: 1,
          borderColor: "#CBD9E6",
        }}
      />
    );
  }

  let Icon = User;
  let backgroundColor = "#587C8D";

  if (roomType === "INTERNAL_STORE") {
    Icon = Users;
    backgroundColor = "#2F416D";
  } else if (roomType === "OWNER_STAFF") {
    Icon = User;
  } else if (providerType === "ORGANIZATION") {
    Icon = Building2;
    backgroundColor = "#2F416D";
  } else if (providerType === "INDIVIDUAL") {
    Icon = Store;
  }

  return (
    <View
      style={[
        styles.avatar,
        { width: avatarSize, height: avatarSize, borderRadius, backgroundColor },
      ]}
    >
      <Icon size={iconSize} color="#FFFFFF" />
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
