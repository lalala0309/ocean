import {
    Text,
    View,
} from "react-native";

type Props = {
    active: boolean;
};

export default function AdminReputationRuleStatusBadge({
    active,
}: Props) {
    return (
        <View
            className={`rounded-md px-2 py-1 ${active
                ? "bg-emerald-50"
                : "bg-slate-100"
                }`}
        >
            <Text
                className={`text-[9px] font-medium ${active
                    ? "text-success"
                    : "text-text-secondary"
                    }`}
            >
                {active
                    ? "Đang áp dụng"
                    : "Tạm tắt"}
            </Text>
        </View>
    );
}
