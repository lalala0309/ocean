import {
    ArrowLeft,
    Check,
    MapPin,
    Search,
    X,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

type AreaStep =
    | "PROVINCE"
    | "WARD";

type Props = {
    visible: boolean;

    provinces: string[];
    wards: string[];

    selectedProvince: string;
    selectedWard: string;

    onChangeProvince: (
        province: string,
    ) => void;

    onChangeWard: (
        ward: string,
    ) => void;

    onClose: () => void;
};

export default function AdminBookingAreaFilter({
    visible,
    provinces,
    wards,
    selectedProvince,
    selectedWard,
    onChangeProvince,
    onChangeWard,
    onClose,
}: Props) {
    const [
        step,
        setStep,
    ] =
        useState<AreaStep>(
            "PROVINCE",
        );

    const [
        keyword,
        setKeyword,
    ] = useState("");

    const normalizedKeyword =
        keyword
            .trim()
            .toLowerCase();

    const filteredProvinces =
        useMemo(() => {
            if (!normalizedKeyword) {
                return provinces;
            }

            return provinces.filter(
                (province) =>
                    province
                        .toLowerCase()
                        .includes(
                            normalizedKeyword,
                        ),
            );
        }, [
            provinces,
            normalizedKeyword,
        ]);

    const filteredWards =
        useMemo(() => {
            if (!normalizedKeyword) {
                return wards;
            }

            return wards.filter(
                (ward) =>
                    ward
                        .toLowerCase()
                        .includes(
                            normalizedKeyword,
                        ),
            );
        }, [
            wards,
            normalizedKeyword,
        ]);

    const handleClose = () => {
        setKeyword("");
        setStep("PROVINCE");
        onClose();
    };

    const handleSelectProvince = (
        province: string,
    ) => {
        onChangeProvince(
            province,
        );
        onChangeWard("ALL");
        setKeyword("");

        if (province === "ALL") {
            handleClose();
            return;
        }

        setStep("WARD");
    };

    const handleSelectWard = (
        ward: string,
    ) => {
        onChangeWard(ward);
        handleClose();
    };

    const handleBackToProvince = () => {
        setStep("PROVINCE");
        setKeyword("");
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            statusBarTranslucent
            onRequestClose={
                handleClose
            }
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="h-[88%] rounded-t-3xl bg-white px-4 pb-6 pt-4">
                    {/* Header */}
                    <View className="flex-row items-center gap-2">
                        {step === "WARD" ? (
                            <Pressable
                                onPress={
                                    handleBackToProvince
                                }
                                hitSlop={8}
                                className="h-10 w-10 items-center justify-center rounded-xl bg-background active:bg-cream"
                            >
                                <ArrowLeft
                                    size={20}
                                    color="#64748B"
                                />
                            </Pressable>
                        ) : (
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                                <MapPin
                                    size={19}
                                    color="#2F416D"
                                />
                            </View>
                        )}

                        <View className="flex-1">
                            <Text
                                numberOfLines={1}
                                className="text-lg font-semibold text-text"
                            >
                                {step ===
                                    "PROVINCE"
                                    ? "Lọc theo khu vực"
                                    : selectedProvince}
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-0.5 text-xs text-text-secondary"
                            >
                                {step ===
                                    "PROVINCE"
                                    ? "Chọn tỉnh hoặc thành phố"
                                    : "Chọn xã hoặc phường"}
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                handleClose
                            }
                            hitSlop={8}
                            className="h-10 w-10 items-center justify-center rounded-xl bg-background active:bg-cream"
                        >
                            <X
                                size={19}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    {/* Search */}
                    <View className="mt-3 flex-row items-center gap-2 rounded-xl border border-border bg-background px-3">
                        <Search
                            size={17}
                            color="#64748B"
                        />

                        <TextInput
                            value={keyword}
                            onChangeText={
                                setKeyword
                            }
                            placeholder={
                                step ===
                                    "PROVINCE"
                                    ? "Tìm tỉnh/thành..."
                                    : "Tìm xã/phường..."
                            }
                            placeholderTextColor="#94A3B8"
                            autoCorrect={false}
                            autoCapitalize="none"
                            className="h-11 flex-1 text-sm text-text"
                        />

                        {keyword.length >
                            0 && (
                                <Pressable
                                    onPress={() => {
                                        setKeyword(
                                            "",
                                        );
                                    }}
                                    hitSlop={8}
                                >
                                    <X
                                        size={16}
                                        color="#64748B"
                                    />
                                </Pressable>
                            )}
                    </View>

                    {/* Danh sách */}
                    <ScrollView
                        className="mt-2 flex-1"
                        contentContainerClassName="pb-6"
                        showsVerticalScrollIndicator={
                            false
                        }
                        keyboardShouldPersistTaps="handled"
                    >
                        {step ===
                            "PROVINCE" ? (
                            <>
                                {!normalizedKeyword && (
                                    <AreaOption
                                        label="Tất cả tỉnh/thành"
                                        active={
                                            selectedProvince ===
                                            "ALL"
                                        }
                                        onPress={() => {
                                            handleSelectProvince(
                                                "ALL",
                                            );
                                        }}
                                    />
                                )}

                                {filteredProvinces.map(
                                    (
                                        province,
                                    ) => (
                                        <AreaOption
                                            key={
                                                province
                                            }
                                            label={
                                                province
                                            }
                                            active={
                                                selectedProvince ===
                                                province
                                            }
                                            onPress={() => {
                                                handleSelectProvince(
                                                    province,
                                                );
                                            }}
                                        />
                                    ),
                                )}

                                {filteredProvinces.length ===
                                    0 && (
                                        <EmptyResult
                                            text="Không tìm thấy tỉnh/thành phù hợp."
                                        />
                                    )}
                            </>
                        ) : (
                            <>
                                {!normalizedKeyword && (
                                    <AreaOption
                                        label="Tất cả xã/phường"
                                        active={
                                            selectedWard ===
                                            "ALL"
                                        }
                                        onPress={() => {
                                            handleSelectWard(
                                                "ALL",
                                            );
                                        }}
                                    />
                                )}

                                {filteredWards.map(
                                    (ward) => (
                                        <AreaOption
                                            key={
                                                ward
                                            }
                                            label={
                                                ward
                                            }
                                            active={
                                                selectedWard ===
                                                ward
                                            }
                                            onPress={() => {
                                                handleSelectWard(
                                                    ward,
                                                );
                                            }}
                                        />
                                    ),
                                )}

                                {filteredWards.length ===
                                    0 && (
                                        <EmptyResult
                                            text="Không tìm thấy xã/phường phù hợp."
                                        />
                                    )}
                            </>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

type AreaOptionProps = {
    label: string;
    active: boolean;
    onPress: () => void;
};

function AreaOption({
    label,
    active,
    onPress,
}: AreaOptionProps) {
    return (
        <Pressable
            onPress={onPress}
            className="flex-row items-center gap-2 border-b border-border py-3 active:bg-background"
        >
            <Text
                numberOfLines={1}
                className={`flex-1 text-sm ${active
                    ? "font-semibold text-primary"
                    : "font-normal text-text"
                    }`}
            >
                {label}
            </Text>

            {active && (
                <Check
                    size={18}
                    color="#2F416D"
                />
            )}
        </Pressable>
    );
}

function EmptyResult({
    text,
}: {
    text: string;
}) {
    return (
        <View className="items-center px-4 py-10">
            <Search
                size={24}
                color="#94A3B8"
            />

            <Text className="mt-2 text-center text-sm text-text-secondary">
                {text}
            </Text>
        </View>
    );
}
