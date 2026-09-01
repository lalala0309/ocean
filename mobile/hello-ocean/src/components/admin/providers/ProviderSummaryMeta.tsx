import {
    CalendarCheck2,
    UsersRound,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import ProviderRating from "./ProviderRating";

type ProviderSummaryMetaProps = {
    rating: number;
    reviewCount: number;
    bookingCount: number;
    staffCount: number;
    isOrganization: boolean;
};

export default function ProviderSummaryMeta({
    rating,
    reviewCount,
    bookingCount,
    staffCount,
    isOrganization,
}: ProviderSummaryMetaProps) {
    return (
        <View className="flex-row flex-wrap items-center gap-3">
            <ProviderRating
                rating={rating}
                reviewCount={reviewCount}
            />

            <View className="flex-row items-center gap-1">
                <CalendarCheck2
                    size={13}
                    color="#64748B"
                />

                <Text className="text-[11px] text-text-secondary">
                    {bookingCount} lượt đặt
                </Text>
            </View>

            {isOrganization && (
                <View className="flex-row items-center gap-1">
                    <UsersRound
                        size={13}
                        color="#64748B"
                    />

                    <Text className="text-[11px] text-text-secondary">
                        {staffCount} nhân viên
                    </Text>
                </View>
            )}
        </View>
    );
}
