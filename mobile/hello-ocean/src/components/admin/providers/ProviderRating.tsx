import {
    Star,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

type ProviderRatingProps = {
    rating: number;
    reviewCount: number;
};

export default function ProviderRating({
    rating,
    reviewCount,
}: ProviderRatingProps) {
    return (
        <View className="flex-row items-center gap-1">
            <Star
                size={13}
                color="#F59E0B"
                fill="#F59E0B"
                strokeWidth={2}
            />

            <Text className="text-[11px] font-bold text-text">
                {rating.toFixed(1)}
            </Text>

            <Text className="text-[10px] text-text-secondary">
                ({reviewCount})
            </Text>
        </View>
    );
}
