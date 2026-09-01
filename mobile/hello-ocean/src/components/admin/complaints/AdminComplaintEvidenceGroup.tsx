import {
    FileText,
    ImageIcon,
    MessageSquareText,
} from "lucide-react-native";

import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

export type ComplaintEvidenceParty =
    | "CUSTOMER"
    | "PROVIDER"
    | "STAFF";

export type ComplaintEvidenceData = {
    party: ComplaintEvidenceParty;

    name: string;

    submittedAt?: string;

    statement?: string;

    images: string[];

    files?: {
        id: string;
        name: string;
    }[];
};

type Props = {
    evidence:
    ComplaintEvidenceData;
};

export default function AdminComplaintEvidenceGroup({
    evidence,
}: Props) {
    return (
        <View className="mb-4 overflow-hidden rounded-2xl border border-border bg-white">
            <View className="border-b border-border bg-background px-4 py-3">
                <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1">
                        <Text className="text-sm font-black text-text">
                            {
                                evidence.name
                            }
                        </Text>

                        <Text className="mt-1 text-[10px] font-black text-primary">
                            {getPartyLabel(
                                evidence.party,
                            )}
                        </Text>
                    </View>

                    {evidence.submittedAt && (
                        <Text className="text-[10px] text-text-secondary">
                            {
                                evidence.submittedAt
                            }
                        </Text>
                    )}
                </View>
            </View>

            {evidence.statement && (
                <View className="px-4 py-4">
                    <View className="mb-2 flex-row items-center gap-2">
                        <MessageSquareText
                            size={15}
                            color="#64748B"
                        />

                        <Text className="text-xs font-bold text-text-secondary">
                            Nội dung trình bày
                        </Text>
                    </View>

                    <Text className="text-sm leading-6 text-text">
                        {
                            evidence.statement
                        }
                    </Text>
                </View>
            )}

            {evidence.images.length >
                0 && (
                    <View className="border-t border-border px-4 py-4">
                        <View className="mb-3 flex-row items-center gap-2">
                            <ImageIcon
                                size={15}
                                color="#64748B"
                            />

                            <Text className="text-xs font-bold text-text-secondary">
                                Hình ảnh (
                                {
                                    evidence
                                        .images
                                        .length
                                }
                                )
                            </Text>
                        </View>

                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={
                                false
                            }
                            contentContainerStyle={{
                                gap: 8,
                            }}
                        >
                            {evidence.images.map(
                                (
                                    uri,
                                    index,
                                ) => (
                                    <Pressable
                                        key={`${uri}-${index}`}
                                        onPress={() => {
                                            console.log(
                                                "Mở ảnh",
                                                uri,
                                            );
                                        }}
                                        className="overflow-hidden rounded-xl border border-border"
                                    >
                                        <Image
                                            source={{
                                                uri,
                                            }}
                                            className="h-28 w-36"
                                            resizeMode="cover"
                                        />
                                    </Pressable>
                                ),
                            )}
                        </ScrollView>
                    </View>
                )}

            {!!evidence.files
                ?.length && (
                    <View className="border-t border-border px-4 py-4">
                        {evidence.files.map(
                            (file) => (
                                <Pressable
                                    key={file.id}
                                    onPress={() => {
                                        console.log(
                                            "Mở file",
                                            file.id,
                                        );
                                    }}
                                    className="mb-2 flex-row items-center gap-3 rounded-xl bg-background px-3 py-3"
                                >
                                    <FileText
                                        size={17}
                                        color="#2F416D"
                                    />

                                    <Text
                                        numberOfLines={
                                            1
                                        }
                                        className="flex-1 text-xs font-bold text-text"
                                    >
                                        {
                                            file.name
                                        }
                                    </Text>
                                </Pressable>
                            ),
                        )}
                    </View>
                )}
        </View>
    );
}

function getPartyLabel(
    party: ComplaintEvidenceParty,
) {
    switch (party) {
        case "CUSTOMER":
            return "BÊN KHIẾU NẠI";

        case "PROVIDER":
            return "NHÀ CUNG CẤP";

        case "STAFF":
            return "NHÂN VIÊN THỰC HIỆN";
    }
}
