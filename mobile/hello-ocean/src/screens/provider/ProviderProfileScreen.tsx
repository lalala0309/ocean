import {
    ActivityIndicator,
    Alert,
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    BadgeCheck,
    Building2,
    CalendarDays,
    Edit3,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    Store,
    User,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    useFocusEffect,
    useNavigation,
} from "@react-navigation/native";

import ProviderHeader from "../../components/provider/ProviderHeader";
import ProviderLayout from "../../layouts/ProviderLayout";

import {
    useAuth,
} from "../../hooks/useAuth";

import {
    getProviderCurrentOpenStatus,
    getProviderProfile,
    updateProviderAddressLocation,
    updateProviderAvailability,
    type ProviderProfile,
} from "../../api/ProviderApi";

import {
    getAddressByCommuneCode,
} from "../../api/AreaApi";

import ProviderServiceAreaSection from "../../components/provider/ProviderServiceAreaSection";

const API_ORIGIN =
    (
        process.env.EXPO_PUBLIC_API_URL ??
        "http://192.168.1.7:8080"
    ).replace(/\/$/, "");

const DEFAULT_AVATAR =
    "https://placehold.co/300x300/CBD9E6/2F416D?text=OCEAN";

const DEFAULT_COVER =
    "https://placehold.co/1200x500/CBD9E6/2F416D?text=OCEAN";

function resolveImageUrl(
    path?: string | null,
    fallback?: string,
) {
    if (!path) {
        return fallback ?? "";
    }

    if (
        path.startsWith("http://") ||
        path.startsWith("https://")
    ) {
        return path;
    }

    return `${API_ORIGIN}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
}

function displayValue(
    value?: string | null,
) {
    return value?.trim() ||
        "Chưa cập nhật";
}

function formatProviderType(
    value?: string | null,
) {
    if (value === "INDIVIDUAL") {
        return "Cá nhân";
    }

    if (value === "ORGANIZATION") {
        return "Tổ chức";
    }

    return displayValue(value);
}

export default function ProviderProfileScreen() {
    const navigation =
        useNavigation<any>();
    
    const {
        user,
    } = useAuth();

    const [
        profile,
        setProfile,
    ] =
        useState<ProviderProfile | null>(
            null,
        );

    const [
        currentOpen,
        setCurrentOpen,
    ] = useState(false);

    const [
        updatingAvailability,
        setUpdatingAvailability,
    ] = useState(false);

    // Tên xã / tỉnh lấy từ mã xã trong hồ sơ.
    const [
        addressNames,
        setAddressNames,
    ] = useState<{ commune?: string; province?: string } | null>(null);

    const [
        updatingLocation,
        setUpdatingLocation,
    ] = useState(false);

    // Chỉ provider tổ chức: chép vị trí đăng nhập gần nhất vào địa chỉ cửa hàng.
    const handleUpdateAddressLocation = async () => {
        if (!user?.authId || updatingLocation) return;

        try {
            setUpdatingLocation(true);

            await updateProviderAddressLocation(Number(user.authId));

            Alert.alert("Thành công", "Cập nhật tọa độ cửa hàng thành công.");
        } catch (caught: any) {
            const data = caught?.response?.data;

            Alert.alert(
                "Không thể cập nhật",
                (typeof data === "string" && data) ||
                    data?.message ||
                    "Cập nhật tọa độ cửa hàng thất bại.",
            );
        } finally {
            setUpdatingLocation(false);
        }
    };

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] =
        useState<string | null>(null);

    const loadProfile =
        useCallback(async () => {
            try {
                setLoading(true);
                setError(null);

                if (!user?.authId) {
                    setProfile(null);

                    setError(
                        "Không tìm thấy thông tin tài khoản Provider.",
                    );

                    return;
                }

                // Luôn lấy profile trước
                const data =
                    await getProviderProfile(
                        user.authId,
                    );

                console.log(
                    "PROVIDER PROFILE DATA:",
                    data,
                );

                setProfile(data);

                if (data?.communeCode) {
                    getAddressByCommuneCode(String(data.communeCode))
                        .then((result) =>
                            setAddressNames({
                                commune: result?.commune?.name,
                                province: result?.province?.name,
                            }),
                        )
                        .catch(() => setAddressNames(null));
                } else {
                    setAddressNames(null);
                }

                // Chỉ Provider tập thể mới có lịch hoạt động
                if (
                    data.providerType ===
                    "ORGANIZATION"
                ) {
                    try {
                        const currentOpenData =
                            await getProviderCurrentOpenStatus(
                                user.authId,
                            );

                        console.log(
                            "PROVIDER CURRENT OPEN STATUS:",
                            currentOpenData,
                        );

                        setCurrentOpen(
                            currentOpenData === true,
                        );
                    } catch (
                        currentOpenError
                    ) {
                        console.error(
                            "LOAD CURRENT OPEN ERROR:",
                            currentOpenError,
                        );

                        // Không làm hỏng toàn bộ Profile
                        setCurrentOpen(false);
                    }
                } else {
                    // Provider cá nhân không dùng lịch hoạt động
                    setCurrentOpen(false);
                }
            } catch (loadError: any) {
                console.error(
                    "LOAD PROVIDER PROFILE ERROR:",
                    loadError,
                );

                setProfile(null);

                setError(
                    loadError?.response?.data
                        ?.message ??
                        loadError?.message ??
                        "Không thể tải hồ sơ nhà cung cấp.",
                );
            } finally {
                setLoading(false);
            }
        }, [user?.authId]);

    useFocusEffect(
        useCallback(() => {
            void loadProfile();
        }, [loadProfile]),
    );

    useEffect(() => {
        const authId =
            user?.authId;

        if (!authId) {
            return;
        }

        const refreshCurrentOpen =
            async () => {
                try {
                    const result =
                        await getProviderCurrentOpenStatus(
                            authId,
                        );

                    setCurrentOpen(
                        result === true,
                    );
                } catch (error) {
                    console.error(
                        "REFRESH CURRENT OPEN ERROR:",
                        error,
                    );
                }
            };

        const interval =
            setInterval(() => {
                void refreshCurrentOpen();
            }, 30000);

        return () => {
            clearInterval(interval);
        };
    }, [user?.authId]);

    const applyAvailability =
        async (
            nextIsOpen: boolean,
        ) => {
            const authId =
                user?.authId;

            if (!authId) {
                return;
            }

            try {
                setUpdatingAvailability(
                    true,
                );

                await updateProviderAvailability(
                    authId,
                    nextIsOpen,
                );

                // Cập nhật trạng thái đóng/mở thủ công
                setProfile(
                    (current) =>
                        current
                            ? {
                                ...current,
                                isOpen:
                                    nextIsOpen,
                            }
                            : current,
                );

                // Lấy lại trạng thái thực tế theo lịch
                try {
                    const result =
                        await getProviderCurrentOpenStatus(
                            authId,
                        );

                    setCurrentOpen(
                        result === true,
                    );
                } catch (
                    refreshError
                ) {
                    console.error(
                        "REFRESH CURRENT OPEN AFTER AVAILABILITY ERROR:",
                        refreshError,
                    );
                }

                Alert.alert(
                    "Thành công",
                    nextIsOpen
                        ? "Đã mở lại cửa hàng. Trạng thái thực tế sẽ tiếp tục tuân theo lịch hoạt động."
                        : "Cửa hàng đã được tạm đóng.",
                );
            } catch (
                updateError: any
            ) {
                console.error(
                    "UPDATE PROVIDER AVAILABILITY ERROR:",
                    updateError,
                );

                Alert.alert(
                    "Không thể cập nhật",
                    updateError?.response
                        ?.data?.message ??
                        updateError?.message ??
                        "Không thể thay đổi trạng thái cửa hàng.",
                );
            } finally {
                setUpdatingAvailability(
                    false,
                );
            }
        };

    const handleToggleAvailability =
        () => {
            if (!profile) {
                return;
            }

            const isTemporarilyClosed =
                profile.isOpen === false;

            const nextIsOpen =
                isTemporarilyClosed;

            Alert.alert(
                isTemporarilyClosed
                    ? "Mở lại cửa hàng?"
                    : "Tạm đóng cửa?",
                isTemporarilyClosed
                    ? "Cửa hàng sẽ hoạt động trở lại theo lịch đã thiết lập. Nếu hiện đang ngoài giờ, cửa hàng vẫn hiển thị Đã đóng cửa."
                    : "Cửa hàng sẽ chuyển sang Tạm đóng cửa ngay cả khi hiện đang trong giờ hoạt động.",
                [
                    {
                        text: "Hủy",
                        style: "cancel",
                    },
                    {
                        text:
                            isTemporarilyClosed
                                ? "Mở lại"
                                : "Tạm đóng",
                        style:
                            isTemporarilyClosed
                                ? "default"
                                : "destructive",
                        onPress: () => {
                            void applyAvailability(
                                nextIsOpen,
                            );
                        },
                    },
                ],
            );
        };

    if (loading) {
        return (
            <ProviderLayout>
                <ProviderHeader/>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB]">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[12px] text-[#64748B]">
                        Đang tải hồ sơ...
                    </Text>
                </View>
            </ProviderLayout>
        );
    }

    if (!profile) {
        return (
            <ProviderLayout>
                <ProviderHeader/>

                <View className="flex-1 items-center justify-center bg-[#F5EFEB] px-6">
                    <Text className="text-center text-[13px] font-semibold text-red-500">
                        {error ??
                            "Không thể tải hồ sơ."}
                    </Text>

                    <Pressable
                        onPress={() =>
                            void loadProfile()
                        }
                        className="mt-4 rounded-xl bg-[#2F416D] px-5 py-3"
                    >
                        <Text className="text-[12px] font-bold text-white">
                            Thử lại
                        </Text>
                    </Pressable>
                </View>
            </ProviderLayout>
        );
    }

    const avatarUrl =
        resolveImageUrl(
            profile.avatarUrl,
            DEFAULT_AVATAR,
        );

    const coverUrl =
        resolveImageUrl(
            profile.coverUrl,
            DEFAULT_COVER,
        );

    const storeStatus =
        profile.isOpen === false
            ? {
                text: "Tạm đóng cửa",
                open: false,
            }
            : currentOpen
            ? {
                    text: "Đang mở",
                    open: true,
                }
            : {
                    text: "Đã đóng cửa",
                    open: false,
                };

    return (
        <ProviderLayout>
            <ProviderHeader/>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingBottom: 36,
                }}
            >
                {/* HEADER PROFILE */}
                <View className="px-5 pt-5">
                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                        <Image
                            source={{
                                uri: coverUrl,
                            }}
                            className="h-[155px] w-full bg-slate-100"
                            resizeMode="cover"
                        />

                        <View className="px-4 pb-4">
                            <View className="-mt-9 flex-row items-end">
                                <Image
                                    source={{
                                        uri: avatarUrl,
                                    }}
                                    className="h-[82px] w-[82px] rounded-2xl border-4 border-white bg-slate-100"
                                    resizeMode="cover"
                                />

                                <View className="ml-3 flex-1 pb-1">
                                    <Text
                                        numberOfLines={2}
                                        className="text-[19px] font-bold text-[#2F416D]"
                                    >
                                        {displayValue(
                                            profile.shopName,
                                        )}
                                    </Text>

                                    <Text className="mt-1 text-[12px] font-semibold text-[#587C8D]">
                                        {displayValue(
                                            profile.serviceCategoryName,
                                        )}
                                    </Text>
                                </View>
                            </View>

                            <View className="mt-4 flex-row flex-wrap gap-2">
                                <StatusBadge
                                    active={
                                        storeStatus.open
                                    }
                                    icon={
                                        <Store
                                            size={12}
                                            color={
                                                storeStatus.open
                                                    ? "#059669"
                                                    : "#64748B"
                                            }
                                        />
                                    }
                                    text={
                                        storeStatus.text
                                    }
                                />

                                <StatusBadge
                                    active={
                                        profile.status ===
                                        "ACTIVE"
                                    }
                                    icon={
                                        <ShieldCheck
                                            size={12}
                                            color="#2F416D"
                                        />
                                    }
                                    text={
                                        profile.status ===
                                        "ACTIVE"
                                            ? "Đã xác thực"
                                            : displayValue(
                                                  profile.status,
                                              )
                                    }
                                />
                            </View>

                            {/* ĐIỀU KHIỂN TRẠNG THÁI - CHỈ PROVIDER TỔ CHỨC */}
                            {profile.providerType ===
                                "ORGANIZATION" && (
                                <View className="mt-3 rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-3.5 py-3">
                                    <View className="flex-row items-center">
                                        <View
                                            className={`h-9 w-9 items-center justify-center rounded-xl ${
                                                storeStatus.open
                                                    ? "bg-emerald-50"
                                                    : "bg-[#EEF2F7]"
                                            }`}
                                        >
                                            <Store
                                                size={17}
                                                color={
                                                    storeStatus.open
                                                        ? "#059669"
                                                        : "#64748B"
                                                }
                                            />
                                        </View>

                                        <View className="ml-3 flex-1">
                                            <Text className="text-[11px] font-semibold text-[#64748B]">
                                                Trạng thái cửa hàng
                                            </Text>

                                            <Text
                                                className={`mt-0.5 text-[12px] font-bold ${
                                                    storeStatus.open
                                                        ? "text-emerald-600"
                                                        : "text-[#2F416D]"
                                                }`}
                                            >
                                                {storeStatus.text}
                                            </Text>
                                        </View>

                                        <Pressable
                                            disabled={
                                                updatingAvailability
                                            }
                                            onPress={
                                                handleToggleAvailability
                                            }
                                            className={`min-w-[80px] items-center rounded-lg border px-3 py-2 ${
                                                profile.isOpen === false
                                                    ? "border-emerald-200 bg-emerald-50"
                                                    : "border-[#E7CDB3] bg-[#FFF8F1]"
                                            } ${
                                                updatingAvailability
                                                    ? "opacity-60"
                                                    : "active:opacity-75"
                                            }`}
                                        >
                                            {updatingAvailability ? (
                                                <ActivityIndicator
                                                    size="small"
                                                    color="#587C8D"
                                                />
                                            ) : (
                                                <Text
                                                    className={`text-[11px] font-bold ${
                                                        profile.isOpen ===
                                                        false
                                                            ? "text-emerald-600"
                                                            : "text-[#B86D20]"
                                                    }`}
                                                >
                                                    {profile.isOpen ===
                                                    false
                                                        ? "Mở lại"
                                                        : "Tạm đóng"}
                                                </Text>
                                            )}
                                        </Pressable>
                                    </View>
                                </View>
                            )}

                            {/* NHÓM QUẢN LÝ */}
                            <View className="mt-3">
                                <Text className="mb-2 text-[12px] font-semibold text-[#64748B]">
                                    {profile.providerType ===
                                    "ORGANIZATION"
                                        ? "Quản lý cửa hàng"
                                        : "Quản lý hồ sơ"}
                                </Text>

                                <View className="flex-row">
                                    {/* CẢ CÁ NHÂN VÀ TỔ CHỨC ĐỀU CÓ */}
                                    <Pressable
                                        onPress={() =>
                                            navigation.navigate(
                                                "ProviderProfileForm",
                                            )
                                        }
                                        className={`flex-1 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-2.5 py-3 active:opacity-75 ${
                                            profile.providerType ===
                                            "ORGANIZATION"
                                                ? "mr-2"
                                                : ""
                                        }`}
                                    >
                                        <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#E8EFF9]">
                                            <Edit3
                                                size={16}
                                                color="#2F416D"
                                            />
                                        </View>

                                        <View className="ml-2 flex-1">
                                            <Text className="text-[12px] font-bold text-[#2F416D]">
                                                Chỉnh sửa
                                            </Text>

                                            <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                                Hồ sơ nhà cung cấp
                                            </Text>
                                        </View>
                                    </Pressable>

                                    {/* CHỈ PROVIDER TỔ CHỨC MỚI CÓ LỊCH HOẠT ĐỘNG */}
                                    {profile.providerType ===
                                        "ORGANIZATION" && (
                                        <Pressable
                                            onPress={() =>
                                                navigation.navigate(
                                                    "ProviderWorkingHours",
                                                )
                                            }
                                            className="flex-1 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] px-2.5 py-3 active:opacity-75"
                                        >
                                            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#E8EFF9]">
                                                <CalendarDays
                                                    size={16}
                                                    color="#2F416D"
                                                />
                                            </View>

                                            <View className="ml-2 flex-1">
                                                <Text className="text-[12px] font-bold text-[#2F416D]">
                                                    Lịch hoạt động
                                                </Text>

                                                <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                                    Giờ mở cửa
                                                </Text>
                                            </View>
                                        </Pressable>
                                    )}
                                </View>
                            </View>

                        </View>
                    </View>
                </View>

                {/* THÔNG TIN CỬA HÀNG */}
                <ProfileSection
                    title="Thông tin cửa hàng"
                    icon={
                        <Store
                            size={18}
                            color="#2F416D"
                        />
                    }
                >
                    <InfoRow
                        label="Tên cửa hàng"
                        value={displayValue(
                            profile.shopName,
                        )}
                    />

                    <Divider />

                    <InfoRow
                        label="Loại nhà cung cấp"
                        value={formatProviderType(
                            profile.providerType,
                        )}
                    />

                    <Divider />

                    <InfoRow
                        label="Danh mục dịch vụ"
                        value={displayValue(
                            profile.serviceCategoryName,
                        )}
                    />

                    <Divider />

                    <InfoRow
                        label="Số điện thoại"
                        value={displayValue(
                            profile.shopPhone,
                        )}
                        icon={
                            <Phone
                                size={14}
                                color="#587C8D"
                            />
                        }
                    />

                    <Divider />

                    <InfoRow
                        label="Địa chỉ"
                        value={displayValue(
                            [
                                profile.addressDetail,
                                addressNames?.commune,
                                addressNames?.province,
                            ]
                                .filter(Boolean)
                                .join(", "),
                        )}
                        icon={
                            <MapPin
                                size={14}
                                color="#587C8D"
                            />
                        }
                    />

                    {profile.providerType === "ORGANIZATION" && (
                        <Pressable
                            onPress={() => void handleUpdateAddressLocation()}
                            disabled={updatingLocation}
                            className="mt-3 min-h-[40px] flex-row items-center justify-center self-start rounded-lg bg-[#2F416D] px-3"
                            style={{ opacity: updatingLocation ? 0.6 : 1 }}
                        >
                            {updatingLocation ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <MapPin size={13} color="#FFFFFF" />
                            )}

                            <Text className="ml-1.5 text-[12px] font-semibold text-white">
                                Cập nhật tọa độ cửa hàng
                            </Text>
                        </Pressable>
                    )}

                    <View className="mt-4 rounded-xl border border-[#E1EAF5] bg-[#F3F7FC] p-3.5">
                        <Text className="text-[12px] font-bold text-[#2F416D]">
                            Mô tả cửa hàng
                        </Text>

                        <Text className="mt-1.5 text-[12px] leading-5 text-[#64748B]">
                            {displayValue(
                                profile.description,
                            )}
                        </Text>
                    </View>
                </ProfileSection>

                {/* THÔNG TIN CHỦ SỞ HỮU */}
                <ProfileSection
                    title="Thông tin chủ sở hữu"
                    icon={
                        <User
                            size={18}
                            color="#2F416D"
                        />
                    }
                >
                    <InfoRow
                        label="Họ tên"
                        value={displayValue(
                            profile.ownerFullName,
                        )}
                    />

                    <Divider />

                    <InfoRow
                        label="Email"
                        value={displayValue(
                            profile.ownerEmail,
                        )}
                        icon={
                            <Mail
                                size={14}
                                color="#587C8D"
                            />
                        }
                    />

                    <Divider />

                    <InfoRow
                        label="Số điện thoại"
                        value={displayValue(
                            profile.ownerPhone,
                        )}
                        icon={
                            <Phone
                                size={14}
                                color="#587C8D"
                            />
                        }
                    />

                    <Divider />

                    <InfoRow
                        label="Ngày sinh"
                        value={displayValue(
                            profile.ownerDateOfBirth,
                        )}
                        icon={
                            <CalendarDays
                                size={14}
                                color="#587C8D"
                            />
                        }
                    />

                    <Divider />

                    <InfoRow
                        label="Giới tính"
                        value={displayValue(
                            profile.ownerGender,
                        )}
                    />

                    <View className="mt-4 flex-row rounded-xl border border-[#EDE0D2] bg-[#FAF4ED] p-3.5">
                        <View className="mt-0.5">
                            <BadgeCheck
                                size={18}
                                color="#9A6A3A"
                            />
                        </View>

                        <View className="ml-2 flex-1">
                            <Text className="text-[12px] font-bold text-[#7A552E]">
                                Vai trò
                            </Text>

                            <Text className="mt-1 text-[12px] leading-5 text-[#64748B]">
                                Chủ sở hữu và người quản lý chính của hồ sơ nhà cung cấp.
                            </Text>
                        </View>
                    </View>
                </ProfileSection>

                {/* KHU VỰC HOẠT ĐỘNG */}
                <ProviderServiceAreaSection />

                {/* THỐNG KÊ */}
                <ProfileSection
                    title="Hoạt động"
                    icon={
                        <Building2
                            size={18}
                            color="#2F416D"
                        />
                    }
                >
                    <View className="flex-row gap-3">
                        <MiniStat
                            label="Đơn hàng"
                            value={String(
                                profile.bookingCount ??
                                    0,
                            )}
                        />

                        <MiniStat
                            label="Đánh giá"
                            value={Number(
                                profile.ratingAvg ??
                                    0,
                            ).toFixed(1)}
                        />
                    </View>
                </ProfileSection>
            </ScrollView>
        </ProviderLayout>
    );
}

function ProfileSection({
    title,
    icon,
    children,
}: {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <View className="mt-4 px-5">
            <View className="rounded-2xl border border-[#D9E6F2] bg-white p-4">
                <View className="mb-3 flex-row items-center">
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                        {icon}
                    </View>

                    <Text className="ml-3 text-[15px] font-bold text-[#2F416D]">
                        {title}
                    </Text>
                </View>

                {children}
            </View>
        </View>
    );
}

function InfoRow({
    label,
    value,
    icon,
}: {
    label: string;
    value: string;
    icon?: React.ReactNode;
}) {
    return (
        <View className="flex-row items-start">
            <Text className="w-[116px] pr-2 text-[12px] text-[#64748B]">
                {label}
            </Text>

            <View className="flex-1 flex-row items-start">
                {icon && (
                    <View className="mr-1.5 mt-0.5">
                        {icon}
                    </View>
                )}

                <Text className="flex-1 text-[12px] font-medium leading-5 text-[#334155]">
                    {value}
                </Text>
            </View>
        </View>
    );
}

function StatusBadge({
    text,
    active,
    icon,
}: {
    text: string;
    active: boolean;
    icon: React.ReactNode;
}) {
    return (
        <View
            className={`flex-row items-center rounded-full border px-2.5 py-1.5 ${
                active
                    ? "border-emerald-100 bg-emerald-50"
                    : "border-[#D9E6F2] bg-[#EEF2F7]"
            }`}
        >
            {icon}

            <Text
                className={`ml-1.5 text-[11px] font-bold ${
                    active
                        ? "text-emerald-600"
                        : "text-[#2F416D]"
                }`}
            >
                {text}
            </Text>
        </View>
    );
}

function MiniStat({
    label,
    value,
}: {
    label: string;
    value: string;
}) {
    return (
        <View className="flex-1 rounded-xl border border-[#E1EAF5] bg-[#F3F7FC] p-3.5">
            <Text className="text-[21px] font-bold text-[#2F416D]">
                {value}
            </Text>

            <Text className="mt-1 text-[11px] font-semibold text-[#64748B]">
                {label}
            </Text>
        </View>
    );
}

function Divider() {
    return (
        <View className="my-3 h-px bg-[#E8EEF4]" />
    );
}