import {
    FileText,
    ListOrdered,
    ShieldCheck,
} from "lucide-react-native";
import {
    Text,
    View,
} from "react-native";

import type {
    AdminProviderServiceDetail,
} from "../../../../types/admin/providerServiceDetail";

type Props = {
    service: AdminProviderServiceDetail;
};

export default function AdminServiceDescription({
    service,
}: Props) {
    return (
        <View className="gap-1">
            <DescriptionBlock
                title="Mô tả chi tiết"
                value={service.description}
                icon={FileText}
            />

            {!!service.steps && (
                <DescriptionBlock
                    title="Quy trình thực hiện"
                    value={service.steps}
                    icon={ListOrdered}
                />
            )}

            {!!service.condition && (
                <DescriptionBlock
                    title="Điều kiện áp dụng"
                    value={service.condition}
                    icon={FileText}
                />
            )}

            {!!service.policy && (
                <DescriptionBlock
                    title="Chính sách dịch vụ"
                    value={service.policy}
                    icon={ShieldCheck}
                />
            )}

            {!!service.notes && (
                <DescriptionBlock
                    title="Lưu ý"
                    value={service.notes}
                    icon={FileText}
                />
            )}
        </View>
    );
}

type DescriptionBlockProps = {
    title: string;
    value: string;
    icon: typeof FileText;
};

function DescriptionBlock({
    title,
    value,
    icon: Icon,
}: DescriptionBlockProps) {
    return (
        <View className="rounded-xl border border-border bg-white p-4">
            <View className="flex-row items-center gap-2">
                <Icon
                    size={17}
                    color="#2F416D"
                />

                <Text className="font-black text-text">
                    {title}
                </Text>
            </View>

            <Text className="mt-3 text-sm leading-5 text-text-secondary">
                {value}
            </Text>
        </View>
    );
}
