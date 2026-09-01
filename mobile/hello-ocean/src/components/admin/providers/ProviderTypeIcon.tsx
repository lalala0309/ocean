import {
    Building2,
} from "lucide-react-native";
import {
    View,
} from "react-native";

import AdminAvatar from "../common/AdminAvatar";

type ProviderTypeIconProps = {
    providerType:
    | "INDIVIDUAL"
    | "ORGANIZATION";
    ownerName: string;
    avatarUrl?: string | null;
};

export default function ProviderTypeIcon({
    providerType,
    ownerName,
    avatarUrl,
}: ProviderTypeIconProps) {
    if (
        providerType ===
        "INDIVIDUAL"
    ) {
        return (
            <AdminAvatar
                name={ownerName}
                imageUrl={avatarUrl}
                size="md"
            />
        );
    }

    return (
        <View className="h-12 w-12 items-center justify-center rounded-xl bg-sky">
            <Building2
                size={22}
                color="#2F416D"
            />
        </View>
    );
}
