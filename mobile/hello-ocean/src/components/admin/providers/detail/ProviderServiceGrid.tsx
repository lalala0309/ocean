import {
    PackageSearch,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    ProviderService,
} from "../../../../types/admin/providerDetail";
import ProviderServiceCard from "./ProviderServiceCard";

type ProviderServiceGridProps = {
    services: ProviderService[];
    onPressService?: (
        service: ProviderService,
    ) => void;
};

export default function ProviderServiceGrid({
    services,
    onPressService,
}: ProviderServiceGridProps) {
    if (services.length === 0) {
        return (
            <View className="items-center rounded-2xl border border-border bg-white px-5 py-10">
                <PackageSearch
                    size={32}
                    color="#64748B"
                />

                <Text className="mt-3 font-black text-text">
                    Chưa có dịch vụ
                </Text>

                <Text className="mt-1 text-center text-sm text-text-secondary">
                    Loại dịch vụ này chưa có gói dịch vụ nào.
                </Text>
            </View>
        );
    }

    return (
        <View className="flex-row flex-wrap justify-between gap-y-2 gap-x-2">
            {services.map(
                (service) => (
                    <ProviderServiceCard
                        key={
                            service.serviceId
                        }
                        service={
                            service
                        }
                        onPress={() => {
                            onPressService?.(
                                service,
                            );
                        }}
                    />
                ),
            )}
        </View>
    );
}
