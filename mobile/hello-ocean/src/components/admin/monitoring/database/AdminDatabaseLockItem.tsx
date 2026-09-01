import {
    Text,
    View,
} from "react-native";

export type DatabaseLockType =
    | "LOCK_WAIT"
    | "LONG_TRANSACTION"
    | "DEADLOCK";

export type AdminDatabaseLockData = {
    id: string;

    database: string;

    type:
    DatabaseLockType;

    duration: string;

    transactionId: string;

    waitingFor?: string;

    serviceName: string;

    severity:
    | "WARNING"
    | "CRITICAL";

    occurredAt: string;
};

type Props = {
    item:
    AdminDatabaseLockData;

    showDivider?: boolean;
};

export default function AdminDatabaseLockItem({
    item,
    showDivider = true,
}: Props) {
    const critical =
        item.severity ===
        "CRITICAL";

    return (
        <View
            className={`px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="flex-row items-start gap-3">
                <View className="flex-1">
                    <View className="flex-row items-start gap-3">
                        <View className="flex-1">
                            <Text className="text-xs font-medium text-text">
                                {getLockLabel(
                                    item.type,
                                )}
                            </Text>

                            <Text className="mt-1 text-[9px] text-text-secondary">
                                {item.database}
                                {" · "}
                                {item.serviceName}
                            </Text>
                        </View>

                        <View
                            className={`rounded-md px-2 py-1 ${critical
                                ? "bg-red-50"
                                : "bg-amber-50"
                                }`}
                        >
                            <Text
                                className={`text-[8px] font-medium ${critical
                                    ? "text-danger"
                                    : "text-amber-700"
                                    }`}
                            >
                                {item.duration}
                            </Text>
                        </View>
                    </View>

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        Transaction{" "}
                        <Text className="font-medium text-text">
                            {item.transactionId}
                        </Text>
                    </Text>

                    {item.waitingFor && (
                        <Text className="mt-1 text-[9px] text-text-secondary">
                            Waiting for{" "}
                            <Text className="font-medium text-text">
                                {item.waitingFor}
                            </Text>
                        </Text>
                    )}

                    <Text className="mt-2 text-[9px] text-text-secondary">
                        {item.occurredAt}
                    </Text>
                </View>
            </View>
        </View>
    );
}

function getLockLabel(
    type:
        DatabaseLockType,
) {
    if (
        type ===
        "DEADLOCK"
    ) {
        return "Deadlock";
    }

    if (
        type ===
        "LONG_TRANSACTION"
    ) {
        return "Long transaction";
    }

    return "Lock wait";
}
