import {
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    ProviderService,
} from "../../../../types/admin/providerDetail";
import ProviderServiceCard from "./ProviderServiceCard";

type ProviderDiscountServicesProps = {
    services: ProviderService[];
    onPressService?: (
        service: ProviderService,
    ) => void;
};

export default function ProviderDiscountServices({
    services,
    onPressService,
}: ProviderDiscountServicesProps) {
    const discountedServices =
        services.filter(
            (service) =>
                service.originalPrice &&
                service.originalPrice >
                service.price,
        );

    if (
        discountedServices.length === 0
    ) {
        return null;
    }

    return (
        <View>
            <View className="mb-3 flex-row items-center justify-between">
                <View>
                    <Text className="text-lg font-black text-text">
                        Đang giảm giá
                    </Text>

                    <Text className="mt-1 text-sm text-text-secondary">
                        Các dịch vụ đang có ưu đãi
                    </Text>
                </View>

                <View className="rounded-lg bg-danger/10 px-3 py-1.5">
                    <Text className="text-xs font-black text-danger">
                        {
                            discountedServices.length
                        }{" "}
                        ưu đãi
                    </Text>
                </View>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingRight: 20,
                }}
            >
                {discountedServices.map(
                    (service) => (
                        <ProviderServiceCard
                            key={
                                service.serviceId
                            }
                            service={
                                service
                            }
                            horizontal
                            onPress={() => {
                                onPressService?.(
                                    service,
                                );
                            }}
                        />
                    ),
                )}
            </ScrollView>
        </View>
    );
}
