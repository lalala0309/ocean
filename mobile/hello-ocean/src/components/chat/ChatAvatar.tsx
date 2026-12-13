import { Building2, Store, User, Users } from "lucide-react-native";
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { API_BASE_URL } from "../../api/apiClient";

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

export const getChatImageUrl = (url?: string | null) => {
    const path = url?.trim();
    if (!path) return null;
    const base = API_BASE_URL.replace(/\/+$/, "");
    const localUpload = path.match(/^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(\/uploads\/.*)$/i);
    if (localUpload) return `${base}${localUpload[1]}`;
    if (/^(https?:\/\/|file:|content:|data:)/i.test(path)) return path;
    if (path.startsWith("//")) return `${base.startsWith("https:") ? "https:" : "http:"}${path}`;
    return `${base}/${path.replace(/^\/+/, "")}`;
};

export default function ChatAvatar({
    src,
    providerType,
    roomType,
    size = "md",
    rounded = "full",
}: ChatAvatarProps) {
    const [failedUrl, setFailedUrl] = useState<string | null>(null);
    const avatarSize = SIZE_MAP[size];
    const iconSize = ICON_SIZE_MAP[size];
    const borderRadius = rounded === "xl" ? 16 : avatarSize / 2;
    const imageUrl = getChatImageUrl(src);

    if (imageUrl && imageUrl !== failedUrl) {
        return (
            <Image
                key={imageUrl}
                source={{ uri: imageUrl }}
                resizeMode="cover"
                onError={() => setFailedUrl(imageUrl)}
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
        <View style={[
            styles.avatar,
            { width: avatarSize, height: avatarSize, borderRadius, backgroundColor },
        ]}>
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
