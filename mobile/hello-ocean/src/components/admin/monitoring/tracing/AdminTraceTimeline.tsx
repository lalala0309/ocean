import {
    View,
} from "react-native";

import AdminTraceSpanItem, {
    type AdminTraceSpanData,
} from "./AdminTraceSpanItem";

type Props = {
    spans:
    AdminTraceSpanData[];
};

export default function AdminTraceTimeline({
    spans,
}: Props) {
    return (
        <View className="rounded-lg border border-border bg-white px-4 py-4">
            {spans.map(
                (
                    span,
                    index,
                ) => (
                    <TraceNode
                        key={
                            span.spanId
                        }
                        span={
                            span
                        }
                        level={
                            0
                        }
                        isLast={
                            index ===
                            spans.length -
                            1
                        }
                    />
                ),
            )}
        </View>
    );
}

function TraceNode({
    span,
    level,
    isLast,
}: {
    span:
    AdminTraceSpanData;

    level: number;

    isLast: boolean;
}) {
    return (
        <AdminTraceSpanItem
            span={
                span
            }
            level={
                level
            }
            showLine={
                !isLast
            }
        >
            {span.children &&
                span.children.length >
                0 && (
                    <View className="mt-4">
                        {span.children.map(
                            (
                                child,
                                index,
                            ) => (
                                <TraceNode
                                    key={
                                        child.spanId
                                    }
                                    span={
                                        child
                                    }
                                    level={
                                        level +
                                        1
                                    }
                                    isLast={
                                        index ===
                                        span
                                            .children!
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                )}
        </AdminTraceSpanItem>
    );
}
