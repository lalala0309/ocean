import {
    Text,
    View,
} from "react-native";

export type AdminLoginRisk =
    | "NORMAL"
    | "SUSPICIOUS";

type Props = {
    risk: AdminLoginRisk;
};

export default function AdminLoginRiskBadge({
    risk,
}: Props) {
    const suspicious =
        risk === "SUSPICIOUS";

    return (
        <View
            className={`rounded-md px-2 py-1 ${suspicious
                ? "bg-amber-50"
                : "bg-sky"
                }`}
        >
            <Text
                className={`text-[9px] font-medium ${suspicious
                    ? "text-amber-700"
                    : "text-primary"
                    }`}
            >
                {suspicious
                    ? "Cần chú ý"
                    : "Bình thường"}
            </Text>
        </View>
    );
}
