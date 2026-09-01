import {
    MessageCircle,
    Store,
    UserRound,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminBookingIncident,
} from "../../../../types/admin/bookingDetail";

type Props = {
    incident: AdminBookingIncident;
};

export default function AdminBookingDisputeConversation({
    incident,
}: Props) {
    const hasResponse =
        !!incident.customerResponse ||
        !!incident.providerResponse;

    if (!hasResponse) {
        return (
            <View className="items-center rounded-xl border border-border bg-white px-4 py-7">
                <MessageCircle
                    size={24}
                    color="#64748B"
                />

                <Text className="mt-2 text-sm font-semibold text-text">
                    Chưa có phản hồi
                </Text>

                <Text className="mt-1 text-center text-xs leading-5 text-text-secondary">
                    Khách hàng và nhà cung cấp chưa gửi nội dung phản hồi.
                </Text>
            </View>
        );
    }

    return (
        <View className="gap-2">
            {!!incident.customerResponse && (
                <ResponseCard
                    title="Phản hồi khách hàng"
                    content={
                        incident.customerResponse
                    }
                    icon={UserRound}
                />
            )}

            {!!incident.providerResponse && (
                <ResponseCard
                    title="Phản hồi nhà cung cấp"
                    content={
                        incident.providerResponse
                    }
                    icon={Store}
                />
            )}
        </View>
    );
}

type ResponseCardProps = {
    title: string;
    content: string;
    icon: typeof UserRound;
};

function ResponseCard({
    title,
    content,
    icon: Icon,
}: ResponseCardProps) {
    return (
        <View className="rounded-xl border border-border bg-white px-3 py-3">
            <View className="flex-row items-center gap-2">
                <View className="h-8 w-8 items-center justify-center rounded-lg bg-sky">
                    <Icon
                        size={16}
                        color="#2F416D"
                    />
                </View>

                <Text className="text-sm font-semibold text-text">
                    {title}
                </Text>
            </View>

            <Text className="mt-2 text-sm leading-5 text-text-secondary">
                {content}
            </Text>
        </View>
    );
}
