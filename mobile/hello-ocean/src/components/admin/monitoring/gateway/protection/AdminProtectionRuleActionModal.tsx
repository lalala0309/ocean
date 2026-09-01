import {
    AlertTriangle,
    X,
} from "lucide-react-native";

import {
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

export type ProtectionRuleAction =
    | "DISABLE"
    | "ENABLE"
    | "EXTEND"
    | "UNBLOCK";

type Props = {
    visible: boolean;

    ruleId: string;

    action:
    ProtectionRuleAction | null;

    onClose: () => void;

    onConfirm: () => void;
};

export default function AdminProtectionRuleActionModal({
    visible,
    ruleId,
    action,
    onClose,
    onConfirm,
}: Props) {
    if (!action) {
        return null;
    }

    const config =
        getActionConfig(action);

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View className="flex-1 items-center justify-center bg-black/40 px-5">
                <View className="w-full rounded-2xl bg-white p-5">
                    <View className="flex-row items-start gap-3">
                        <View className="h-10 w-10 items-center justify-center rounded-lg bg-amber-50">
                            <AlertTriangle
                                size={19}
                                color="#D97706"
                            />
                        </View>

                        <View className="flex-1">
                            <Text className="text-base font-bold text-text">
                                {config.title}
                            </Text>

                            <Text className="mt-1 text-xs leading-5 text-text-secondary">
                                {config.description}
                            </Text>
                        </View>

                        <Pressable
                            onPress={onClose}
                            className="h-8 w-8 items-center justify-center rounded-lg bg-background"
                        >
                            <X
                                size={17}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <View className="mt-4 rounded-xl bg-background p-3">
                        <Text className="text-[10px] text-text-secondary">
                            Rule
                        </Text>

                        <Text className="mt-1 text-sm font-semibold text-text">
                            {ruleId}
                        </Text>
                    </View>

                    <Text className="mt-4 text-xs leading-5 text-text-secondary">
                        Thao tác sẽ được ghi
                        vào Audit Log cùng
                        tài khoản thực hiện
                        và thời gian thay đổi.
                    </Text>

                    <View className="mt-5 flex-row gap-2">
                        <Pressable
                            onPress={onClose}
                            className="flex-1 items-center justify-center rounded-lg border border-border bg-white py-3 active:bg-cream"
                        >
                            <Text className="text-sm font-semibold text-text">
                                Hủy
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={onConfirm}
                            className="flex-1 items-center justify-center rounded-lg bg-[#587C8D] py-3 active:opacity-90"
                        >
                            <Text className="text-sm font-semibold text-white">
                                Xác nhận
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

function getActionConfig(
    action: ProtectionRuleAction,
) {
    switch (action) {
        case "DISABLE":
            return {
                title:
                    "Vô hiệu hóa rule",

                description:
                    "Rule sẽ ngừng được áp dụng tại API Gateway.",
            };

        case "ENABLE":
            return {
                title:
                    "Kích hoạt rule",

                description:
                    "Rule sẽ được áp dụng trở lại tại API Gateway.",
            };

        case "EXTEND":
            return {
                title:
                    "Gia hạn rule",

                description:
                    "Thời hạn áp dụng của rule sẽ được cập nhật.",
            };

        case "UNBLOCK":
            return {
                title:
                    "Bỏ chặn",

                description:
                    "Đối tượng đang bị chặn sẽ được phép truy cập trở lại.",
            };
    }
}
