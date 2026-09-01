import type {
    LucideIcon,
} from "lucide-react-native";
import {
    CalendarDays,
    Mail,
    MapPin,
    Phone,
    Store,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminProviderDetail,
} from "../../../../types/admin/providerDetail";

type ProviderInformationProps = {
    provider: AdminProviderDetail;
};

export default function ProviderInformation({
    provider,
}: ProviderInformationProps) {
    return (
        <View className="overflow-hidden rounded-2xl border border-border bg-white">
            <InformationRow
                icon={Store}
                label="Tên nhà cung cấp"
                value={provider.providerName}
            />

            <InformationRow
                icon={Phone}
                label="Số điện thoại"
                value={provider.phone}
            />

            <InformationRow
                icon={Mail}
                label="Email"
                value={provider.email}
            />

            <InformationRow
                icon={MapPin}
                label="Địa chỉ"
                value={provider.address}
            />

            <InformationRow
                icon={MapPin}
                label="Khu vực"
                value={`${provider.ward}, ${provider.province}`}
            />

            <InformationRow
                icon={CalendarDays}
                label="Ngày tham gia"
                value={provider.joinedAt}
                showDivider={false}
            />
        </View>
    );
}

type InformationRowProps = {
    icon: LucideIcon;
    label: string;
    value: string;
    showDivider?: boolean;
};

function InformationRow({
    icon: Icon,
    label,
    value,
    showDivider = true,
}: InformationRowProps) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={17}
                    color="#2F416D"
                />
            </View>

            <Text className="flex-1 text-sm text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={3}
                className="max-w-[58%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}
