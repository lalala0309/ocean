import {
    MapPin,
    Store,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import AdminBadge, {
    type AdminBadgeVariant,
} from "../common/AdminBadge";
import AdminListItem from "../list/AdminListItem";
import ProviderSummaryMeta from "./ProviderSummaryMeta";
import ProviderTypeIcon from "./ProviderTypeIcon";

type ProviderStatus =
    | "ACTIVE"
    | "LOCKED"
    | "SUSPENDED";

type ProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

type AdminProviderListItemProps = {
    provider: {
        providerId: number;
        providerName: string;
        ownerName: string;
        avatarUrl?: string | null;
        providerType: ProviderType;
        status: ProviderStatus;
        categoryName: string;
        address: string;
        rating: number;
        reviewCount: number;
        bookingCount: number;
        staffCount: number;
    };

    showDivider?: boolean;
    onPress?: () => void;
};

export default function AdminProviderListItem({
    provider,
    showDivider = true,
    onPress,
}: AdminProviderListItemProps) {
    const status =
        getStatusConfig(
            provider.status,
        );

    const isOrganization =
        provider.providerType ===
        "ORGANIZATION";

    return (
        <AdminListItem
            title={
                provider.providerName
            }
            description={`${provider.ownerName} • NCC${provider.providerId}`}
            leading={
                <ProviderTypeIcon
                    providerType={
                        provider.providerType
                    }
                    ownerName={
                        provider.ownerName
                    }
                    avatarUrl={
                        provider.avatarUrl
                    }
                />
            }
            meta={
                <View className="gap-2">
                    <View className="flex-row flex-wrap items-center gap-2">
                        <AdminBadge
                            label={
                                isOrganization
                                    ? "Tổ chức"
                                    : "Cá nhân"
                            }
                            variant="info"
                            compact
                        />

                        <AdminBadge
                            label={
                                status.label
                            }
                            variant={
                                status.variant
                            }
                            compact
                        />
                    </View>

                    <View className="flex-row items-center gap-2">
                        <Store
                            size={13}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-[11px] text-text-secondary"
                        >
                            {
                                provider.categoryName
                            }
                        </Text>
                    </View>

                    <View className="flex-row items-center gap-2">
                        <MapPin
                            size={13}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-[11px] text-text-secondary"
                        >
                            {provider.address}
                        </Text>
                    </View>

                    <ProviderSummaryMeta
                        rating={
                            provider.rating
                        }
                        reviewCount={
                            provider.reviewCount
                        }
                        bookingCount={
                            provider.bookingCount
                        }
                        staffCount={
                            provider.staffCount
                        }
                        isOrganization={
                            isOrganization
                        }
                    />
                </View>
            }
            showDivider={
                showDivider
            }
            onPress={onPress}
        />
    );
}

function getStatusConfig(
    status: ProviderStatus,
): {
    label: string;
    variant: AdminBadgeVariant;
} {
    switch (status) {
        case "ACTIVE":
            return {
                label: "Hoạt động",
                variant: "success",
            };

        case "LOCKED":
            return {
                label: "Đã khóa",
                variant: "danger",
            };

        case "SUSPENDED":
            return {
                label: "Tạm ngưng",
                variant: "warning",
            };
    }
}
