import * as Location from "expo-location";

import {
    ArrowLeft,
    Check,
    Clock,
    CreditCard,
    MapPin,
    PenLine,
    ShieldCheck,
    Wallet,
    X,
} from "lucide-react-native";

import React, {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    createBooking,
    getBookingDetail,
    getCustomerReputation,
    getPaymentQrByBookingId,
} from "../../api/BookingApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

// =====================================================
// TYPES
// =====================================================

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserBookingCreate"
    >;

type PaymentMethod =
    | "CASH"
    | "SEPAY";

type Reputation = {
    reputationScore?: number;

    codAllowed?: boolean;

    bookingBlocked?: boolean;

    bookingBlockedUntil?: string | null;
};

type BookingResult = {
    bookingId: number;

    [key: string]: any;
};

type DeviceLocation = {
    latitude: number;
    longitude: number;
};

type PaymentQrData = {
    qrUrl?: string;

    bankCode?: string;

    accountNumber?: string;

    accountName?: string;

    amount?: number;

    transferContent?: string;
};

// =====================================================
// PAYMENT METHODS
// =====================================================

const PAYMENT_METHODS = [
    {
        id:
            "CASH" as const,

        label:
            "Thanh toán khi hoàn thành",

        desc:
            "Trả tiền mặt sau khi dịch vụ hoàn tất",

        icon:
            Wallet,
    },

    {
        id:
            "SEPAY" as const,

        label:
            "Chuyển khoản ngân hàng",

        desc:
            "Quét mã QR và chuyển khoản qua SePay",

        icon:
            CreditCard,
    },
];

// =====================================================
// HELPERS
// =====================================================

const parsePrice = (
    value: any,
) => {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return 0;
    }

    if (
        typeof value ===
        "number"
    ) {
        return Number.isFinite(
            value,
        )
            ? value
            : 0;
    }

    const parsedValue =
        Number(
            String(
                value,
            ).replace(
                /\D/g,
                "",
            ),
        );

    return Number.isFinite(
        parsedValue,
    )
        ? parsedValue
        : 0;
};

const formatMoney = (
    value: number,
) =>
    `${Number(
        value ?? 0,
    ).toLocaleString(
        "vi-VN",
    )}đ`;

// =====================================================
// SCREEN
// =====================================================

export default function BookingPageScreen({
    navigation,
    route,
}: Props) {
    const {
        user,
    } = useAuth();

    /*
     * Tương đương useLocation().state
     * của BookingPage Web.
     */
    const params =
        route.params;

    const {
        serviceId,
        serviceName,
        serviceImage,

        providerId,
        providerName,

        packageId,
        packageName,
        packageDescription,

        packagePrice,
        finalPrice,

        hasDiscount:
            stateHasDiscount,

        discountScope,
        discountType,
        discountValue,

        serviceCategoryName,
        durationMinutes,

        note,
    } = params;

    // =================================================
    // PRICE
    // =================================================

    const originalPrice =
        useMemo(
            () =>
                parsePrice(
                    packagePrice,
                ),
            [
                packagePrice,
            ],
        );

    const discountedPrice =
        useMemo(
            () =>
                parsePrice(
                    finalPrice,
                ),
            [
                finalPrice,
            ],
        );

    const hasDiscount =
        Boolean(
            stateHasDiscount,
        ) &&
        originalPrice >
            discountedPrice &&
        discountedPrice >=
            0;

    const totalFinal =
        hasDiscount
            ? discountedPrice
            : originalPrice;

    const discountAmount =
        hasDiscount
            ? originalPrice -
              totalFinal
            : 0;

    // =================================================
    // USER INFO
    // =================================================

    const [
        name,
        setName,
    ] = useState(
        user?.fullName ??
            "",
    );

    const [
        phone,
        setPhone,
    ] = useState(
        user?.phone ??
            "",
    );

    const [
        email,
        setEmail,
    ] = useState(
        user?.email ??
            "",
    );

    useEffect(() => {
        setName(
            user?.fullName ??
                "",
        );

        setPhone(
            user?.phone ??
                "",
        );

        setEmail(
            user?.email ??
                "",
        );
    }, [
        user,
    ]);

    // =================================================
    // BOOKING STATE
    // =================================================

    const [
        payMethod,
        setPayMethod,
    ] =
        useState<PaymentMethod>(
            "CASH",
        );

    const [
        reputation,
        setReputation,
    ] =
        useState<Reputation | null>(
            null,
        );

    const [
        reputationLoading,
        setReputationLoading,
    ] =
        useState(true);

    const [
        bookingError,
        setBookingError,
    ] =
        useState("");

    const [
        petNote,
        setPetNote,
    ] =
        useState(
            note ?? "",
        );

    const [
        agreed,
        setAgreed,
    ] =
        useState(false);

    const [
        submitting,
        setSubmitting,
    ] =
        useState(false);

    const [
        submitted,
        setSubmitted,
    ] =
        useState(false);

    const [
        bookingResult,
        setBookingResult,
    ] =
        useState<BookingResult | null>(
            null,
        );

    const [
        currentLocation,
        setCurrentLocation,
    ] =
        useState<DeviceLocation | null>(
            null,
        );

    const [
        locationLoading,
        setLocationLoading,
    ] =
        useState(true);

    const [
        paymentModalOpen,
        setPaymentModalOpen,
    ] =
        useState(false);

    // =====================================================
    // REPUTATION
    // =====================================================

    useEffect(() => {
        const loadReputation =
            async () => {
                if (
                    !user?.authId
                ) {
                    setReputationLoading(
                        false,
                    );

                    setBookingError(
                        "Không tìm thấy thông tin tài khoản.",
                    );

                    return;
                }

                try {
                    setReputationLoading(
                        true,
                    );

                    setBookingError(
                        "",
                    );

                    const data =
                        await getCustomerReputation(
                            user.authId,
                        );

                    setReputation(
                        data,
                    );

                    /*
                     * Giống Web:
                     * không đủ COD thì tự chuyển sang SEPAY.
                     */
                    if (
                        data?.codAllowed ===
                        false
                    ) {
                        setPayMethod(
                            (
                                current,
                            ) =>
                                current ===
                                "CASH"
                                    ? "SEPAY"
                                    : current,
                        );
                    }
                } catch (
                    error
                ) {
                    console.error(
                        "LOAD REPUTATION ERROR:",
                        error,
                    );

                    setReputation(
                        null,
                    );

                    setBookingError(
                        "Không thể kiểm tra quyền đặt dịch vụ",
                    );
                } finally {
                    setReputationLoading(
                        false,
                    );
                }
            };

        void loadReputation();
    }, [
        user?.authId,
    ]);

    // =====================================================
    // GPS
    // =====================================================

    useEffect(() => {
        const loadLocation =
            async () => {
                try {
                    setLocationLoading(
                        true,
                    );

                    const permission =
                        await Location.requestForegroundPermissionsAsync();

                    if (
                        permission.status !==
                        "granted"
                    ) {
                        setCurrentLocation(
                            null,
                        );

                        return;
                    }

                    const result =
                        await Location.getCurrentPositionAsync(
                            {
                                accuracy:
                                    Location.Accuracy.High,
                            },
                        );

                    setCurrentLocation({
                        latitude:
                            result.coords
                                .latitude,

                        longitude:
                            result.coords
                                .longitude,
                    });

                    console.log(
                        "BOOKING CURRENT LOCATION:",
                        {
                            latitude:
                                result
                                    .coords
                                    .latitude,

                            longitude:
                                result
                                    .coords
                                    .longitude,
                        },
                    );
                } catch (
                    error
                ) {
                    console.error(
                        "BOOKING LOCATION ERROR:",
                        error,
                    );

                    setCurrentLocation(
                        null,
                    );
                } finally {
                    setLocationLoading(
                        false,
                    );
                }
            };

        void loadLocation();
    }, []);

    // =====================================================
    // VALIDATION
    // =====================================================

    const isBookingBlocked =
        reputation?.bookingBlocked ===
        true;

    const isCodAllowed =
        reputation?.codAllowed !==
        false;

    const hasValidBookingData =
        Boolean(
            serviceId,
        ) &&
        Boolean(
            providerId,
        ) &&
        Boolean(
            packageId,
        ) &&
        totalFinal >
            0;

    const canSubmit =
        Boolean(
            name,
        ) &&
        Boolean(
            phone,
        ) &&
        Boolean(
            email,
        ) &&
        Boolean(
            currentLocation,
        ) &&
        agreed &&
        !reputationLoading &&
        !locationLoading &&
        !isBookingBlocked &&
        hasValidBookingData &&
        !submitting;

    // =====================================================
    // REFRESH GPS BEFORE CREATE
    // =====================================================

    const getLatestLocation =
        async () => {
            try {
                const permission =
                    await Location.getForegroundPermissionsAsync();

                if (
                    permission.status !==
                    "granted"
                ) {
                    return currentLocation;
                }

                const result =
                    await Location.getCurrentPositionAsync(
                        {
                            accuracy:
                                Location.Accuracy.High,
                        },
                    );

                const next = {
                    latitude:
                        result.coords
                            .latitude,

                    longitude:
                        result.coords
                            .longitude,
                };

                setCurrentLocation(
                    next,
                );

                return next;
            } catch {
                return currentLocation;
            }
        };

    // =====================================================
    // SUBMIT
    // =====================================================

    const handleSubmit =
        async () => {
            if (
                !hasValidBookingData
            ) {
                Alert.alert(
                    "Không thể đặt dịch vụ",
                    "Thông tin dịch vụ hoặc giá không hợp lệ. Vui lòng quay lại chọn gói dịch vụ.",
                );

                return;
            }

            if (
                !canSubmit
            ) {
                return;
            }

            if (
                isBookingBlocked
            ) {
                Alert.alert(
                    "Tài khoản bị tạm khóa",
                    `Bạn có thể tạo đơn trở lại sau ${
                        reputation?.bookingBlockedUntil
                            ? new Date(
                                  reputation.bookingBlockedUntil,
                              ).toLocaleString(
                                  "vi-VN",
                              )
                            : "thời điểm được thông báo"
                    }.`,
                );

                return;
            }

            if (
                payMethod ===
                    "CASH" &&
                !isCodAllowed
            ) {
                Alert.alert(
                    "Không thể thanh toán COD",
                    "Điểm uy tín dưới 70. Vui lòng thanh toán trước.",
                );

                return;
            }

            const latestLocation =
                await getLatestLocation();

            if (
                !latestLocation
            ) {
                Alert.alert(
                    "Không tìm thấy vị trí",
                    "Ocean cần vị trí hiện tại để tạo đơn dịch vụ.",
                );

                return;
            }

            if (
                !user?.authId
            ) {
                Alert.alert(
                    "Thông báo",
                    "Không tìm thấy tài khoản khách hàng.",
                );

                return;
            }

            try {
                setSubmitting(
                    true,
                );

                /*
                 * PAYLOAD GIỮ NGUYÊN WEB.
                 */
                const payload = {
                    customerId:
                        Number(
                            user.authId,
                        ),

                    customerName:
                        name,

                    customerPhone:
                        phone,

                    providerId:
                        Number(
                            providerId,
                        ),

                    serviceId:
                        Number(
                            serviceId,
                        ),

                    packageId:
                        Number(
                            packageId,
                        ),

                    serviceName,

                    packageName,

                    serviceCategoryName,

                    durationMinutes:
                        Number(
                            durationMinutes ??
                                0,
                        ),

                    scheduledTime:
                        new Date().toISOString(),

                    latitude:
                        latestLocation.latitude,

                    longitude:
                        latestLocation.longitude,

                    note:
                        petNote,

                    basePrice:
                        originalPrice,

                    hasDiscount,

                    discountScope:
                        discountScope ??
                        null,

                    discountType:
                        discountType ??
                        null,

                    discountValue:
                        Number(
                            discountValue ??
                                0,
                        ),

                    discountAmount,

                    finalPrice:
                        totalFinal,

                    extraFee:
                        0,

                    totalPrice:
                        totalFinal,

                    paymentMethod:
                        payMethod,
                };

                console.log(
                    "CREATE BOOKING PAYLOAD:",
                    payload,
                );

                const result =
                    await createBooking(
                        payload,
                    );

                console.log(
                    "CREATE BOOKING RESULT:",
                    result,
                );

                setBookingResult(
                    result,
                );

                setSubmitted(
                    true,
                );
            } catch (
                error: any
            ) {
                console.error(
                    "CREATE BOOKING ERROR:",
                    error,
                );

                const message =
                    error?.response
                        ?.data
                        ?.message ||
                    error?.response
                        ?.data
                        ?.detail ||
                    error?.response
                        ?.data
                        ?.error ||
                    error?.message ||
                    "Không thể tạo đơn";

                Alert.alert(
                    "Không thể tạo đơn",
                    message,
                );
            } finally {
                setSubmitting(
                    false,
                );
            }
        };

    // =====================================================
    // SUCCESS SCREEN
    // =====================================================

    if (
        submitted &&
        bookingResult
    ) {
        return (
            <UserLayout
                backgroundColor="#F5EFEB"
            >
                <View className="h-14 flex-row items-center border-b border-[#CBD9E6] bg-white px-4">
                    <Text className="text-[18px] font-black tracking-wide text-[#2F416D]">
                        Ocean
                    </Text>

                    <Text className="mx-2 text-[#CBD9E6]">
                        |
                    </Text>

                    <Text className="text-[12px] font-semibold text-[#587C8D]">
                        Đặt dịch vụ
                    </Text>
                </View>

                <ScrollView
                    contentContainerStyle={{
                        padding:
                            16,

                        paddingBottom:
                            40,
                    }}
                >
                    <View className="items-center rounded-2xl border border-[#CBD9E6] bg-white px-5 py-7">
                        <View className="h-20 w-20 items-center justify-center rounded-full border-2 border-blue-400 bg-blue-50">
                            <Clock
                                size={
                                    36
                                }
                                color="#60A5FA"
                            />
                        </View>

                        <Text className="mt-4 text-[20px] font-black text-[#2F416D]">
                            Đang chờ xác nhận
                        </Text>

                        <Text className="mt-2 text-center text-[11px] leading-5 text-[#587C8D]">
                            Yêu cầu của bạn đã được gửi đến nhà cung cấp.
                            {"\n"}
                            Họ sẽ xác nhận và liên hệ trong vòng 15 phút.
                        </Text>

                        <View className="mt-5 w-full rounded-xl border border-[#CBD9E6] bg-[#F5EFEB] p-4">
                            <SummaryRow
                                label="Khách hàng"
                                value={
                                    name
                                }
                            />

                            <SummaryRow
                                label="Số điện thoại"
                                value={
                                    phone
                                }
                            />

                            <SummaryRow
                                label="Email"
                                value={
                                    email
                                }
                            />

                            <SummaryRow
                                label="Gói dịch vụ"
                                value={
                                    packageName ??
                                    ""
                                }
                            />

                            {!!petNote && (
                                <SummaryRow
                                    label="Ghi chú"
                                    value={
                                        petNote
                                    }
                                />
                            )}

                            <SummaryRow
                                label="Tổng tiền"
                                value={formatMoney(
                                    totalFinal,
                                )}
                                important
                            />

                            <SummaryRow
                                label="Trạng thái"
                                value="Chờ nhà cung cấp dịch vụ xác nhận"
                            />
                        </View>

                        <View className="mt-4 flex-row items-start rounded-xl bg-blue-50 px-3 py-3">
                            <MapPin
                                size={
                                    14
                                }
                                color="#2563EB"
                            />

                            <Text className="ml-2 flex-1 text-[9px] leading-4 text-blue-700">
                                Hệ thống sẽ chỉ đường đến vị trí của bạn khi nhà cung cấp xác nhận đơn.
                            </Text>
                        </View>

                        {/* SEPAY */}

                        {payMethod ===
                            "SEPAY" && (
                            <Pressable
                                onPress={() =>
                                    setPaymentModalOpen(
                                        true,
                                    )
                                }
                                className="mt-5 h-12 w-full items-center justify-center rounded-xl bg-red-500"
                            >
                                <Text className="text-[12px] font-black text-white">
                                    Thanh toán ngay
                                </Text>
                            </Pressable>
                        )}

                        {/* BOOKING LIST */}

                        <Pressable
                            onPress={() =>
                                navigation.navigate(
                                    "UserTabs",
                                    {
                                        screen:
                                            "UserBookings",
                                    },
                                )
                            }
                            className={`h-12 w-full items-center justify-center rounded-xl bg-[#2F416D] ${
                                payMethod ===
                                "SEPAY"
                                    ? "mt-2"
                                    : "mt-5"
                            }`}
                        >
                            <Text className="text-[12px] font-black text-white">
                                Xem đơn đặt của tôi
                            </Text>
                        </Pressable>
                    </View>
                </ScrollView>

                <PaymentQrModalMobile
                    open={
                        paymentModalOpen
                    }
                    bookingId={
                        bookingResult.bookingId
                    }
                    onClose={() =>
                        setPaymentModalOpen(
                            false,
                        )
                    }
                />
            </UserLayout>
        );
    }

    // =====================================================
    // NORMAL SCREEN
    // =====================================================

    return (
        <UserLayout
            backgroundColor="#F5EFEB"
        >
            {/* ================================================= */}
            {/* HEADER */}
            {/* ================================================= */}

            <View className="h-14 flex-row items-center border-b border-[#CBD9E6] bg-white px-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    hitSlop={
                        10
                    }
                    className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB]"
                >
                    <ArrowLeft
                        size={
                            20
                        }
                        color="#587C8D"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[17px] font-black text-[#2F416D]">
                        Ocean
                    </Text>

                    <Text className="text-[9px] font-semibold text-[#587C8D]">
                        Xác nhận đặt dịch vụ
                    </Text>
                </View>

                <View className="flex-row items-center">
                    <StepCircle
                        done
                        label="1"
                    />

                    <View className="h-px w-4 bg-[#CBD9E6]" />

                    <StepCircle
                        active
                        label="2"
                    />

                    <View className="h-px w-4 bg-[#CBD9E6]" />

                    <StepCircle
                        label="3"
                    />
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    padding:
                        12,

                    paddingBottom:
                        40,
                }}
            >
                {/* ================================================= */}
                {/* SERVICE SUMMARY */}
                {/* ================================================= */}

                <View className="overflow-hidden rounded-2xl border border-[#CBD9E6] bg-white">
                    <View className="border-b border-[#F5EFEB] px-4 py-3">
                        <View className="flex-row items-center">
                            <ShieldCheck
                                size={
                                    14
                                }
                                color="#2F416D"
                            />

                            <Text
                                numberOfLines={
                                    1
                                }
                                className="ml-2 flex-1 text-[11px] font-bold text-[#587C8D]"
                            >
                                {providerName ||
                                    "Nhà cung cấp"}
                            </Text>

                            {hasDiscount && (
                                <View className="rounded-md bg-red-100 px-2 py-1">
                                    <Text className="text-[8px] font-black text-red-600">
                                        Đang giảm giá
                                    </Text>
                                </View>
                            )}
                        </View>
                    </View>

                    <View className="p-4">
                        <View className="flex-row">
                            <Image
                                source={{
                                    uri:
                                        serviceImage ||
                                        "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600",
                                }}
                                className="h-20 w-20 rounded-xl border border-[#CBD9E6] bg-slate-100"
                                resizeMode="cover"
                            />

                            <View className="ml-3 flex-1">
                                <Text
                                    numberOfLines={
                                        2
                                    }
                                    className="text-[13px] font-black leading-5 text-[#2F416D]"
                                >
                                    {serviceName ||
                                        "Dịch vụ"}
                                </Text>

                                <Text className="mt-1 text-[9px] text-[#587C8D]">
                                    Phân loại:{" "}
                                    <Text className="font-bold">
                                        {packageName ||
                                            "Gói dịch vụ"}
                                    </Text>
                                </Text>

                                {!!packageDescription && (
                                    <Text
                                        numberOfLines={
                                            2
                                        }
                                        className="mt-1 text-[9px] leading-4 text-slate-400"
                                    >
                                        {
                                            packageDescription
                                        }
                                    </Text>
                                )}

                                <View className="mt-2 flex-row items-end">
                                    {hasDiscount && (
                                        <Text className="mr-2 text-[9px] text-slate-400 line-through">
                                            {formatMoney(
                                                originalPrice,
                                            )}
                                        </Text>
                                    )}

                                    <Text className="text-[16px] font-black text-red-500">
                                        {formatMoney(
                                            totalFinal,
                                        )}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* NOTE */}

                        <View className="mt-4 border-t border-[#F5EFEB] pt-4">
                            <View className="mb-2 flex-row items-center">
                                <PenLine
                                    size={
                                        13
                                    }
                                    color="#587C8D"
                                />

                                <Text className="ml-1.5 text-[10px] font-bold text-[#587C8D]">
                                    Lời nhắn cho nhà cung cấp
                                </Text>
                            </View>

                            <TextInput
                                value={
                                    petNote
                                }
                                onChangeText={
                                    setPetNote
                                }
                                placeholder="Nhắn gửi cho nhà cung cấp (không bắt buộc)"
                                placeholderTextColor="#94A3B8"
                                multiline
                                textAlignVertical="top"
                                className="min-h-[72px] rounded-xl border border-[#CBD9E6] bg-white p-3 text-[11px] leading-5 text-[#2F416D]"
                            />
                        </View>
                    </View>
                </View>

                {/* ================================================= */}
                {/* CONTACT */}
                {/* ================================================= */}

                <SectionCard
                    title="Thông tin liên hệ"
                    subtitle="Thông tin tài khoản được điền tự động từ hệ thống."
                >
                    <InfoRow
                        label="Họ và tên"
                        value={
                            name
                        }
                    />

                    <InfoRow
                        label="Số điện thoại"
                        value={
                            phone
                        }
                    />

                    <InfoRow
                        label="Email"
                        value={
                            email
                        }
                    />

                    {/* GPS */}

                    <View className="mt-3 flex-row items-start rounded-xl border border-amber-200 bg-amber-50 p-3">
                        {locationLoading ? (
                            <ActivityIndicator
                                size="small"
                                color="#D97706"
                            />
                        ) : (
                            <MapPin
                                size={
                                    15
                                }
                                color={
                                    currentLocation
                                        ? "#059669"
                                        : "#D97706"
                                }
                            />
                        )}

                        <View className="ml-2 flex-1">
                            <Text className="text-[9px] font-bold text-amber-700">
                                {locationLoading
                                    ? "Đang xác định vị trí..."
                                    : currentLocation
                                      ? "Đã xác định vị trí hiện tại"
                                      : "Chưa có quyền truy cập vị trí"}
                            </Text>

                            <Text className="mt-1 text-[8px] leading-4 text-amber-600">
                                Địa chỉ của bạn sẽ được hệ thống xác định tự động khi nhà cung cấp xác nhận đơn.
                            </Text>
                        </View>
                    </View>
                </SectionCard>

                {/* ================================================= */}
                {/* ERROR */}
                {/* ================================================= */}

                {!!bookingError && (
                    <View className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-3">
                        <Text className="text-[10px] font-bold leading-4 text-red-700">
                            {
                                bookingError
                            }
                        </Text>
                    </View>
                )}

                {reputationLoading && (
                    <View className="mt-3 flex-row items-center rounded-xl border border-blue-200 bg-blue-50 px-3 py-3">
                        <ActivityIndicator
                            size="small"
                            color="#2563EB"
                        />

                        <Text className="ml-2 text-[10px] font-semibold text-blue-700">
                            Đang kiểm tra điểm uy tín...
                        </Text>
                    </View>
                )}

                {/* ================================================= */}
                {/* PAYMENT */}
                {/* ================================================= */}

                <SectionCard
                    title="Phương thức thanh toán"
                >
                    {PAYMENT_METHODS.map(
                        (
                            method,
                        ) => {
                            const Icon =
                                method.icon;

                            const disabled =
                                method.id ===
                                    "CASH" &&
                                !isCodAllowed;

                            const selected =
                                payMethod ===
                                method.id;

                            return (
                                <Pressable
                                    key={
                                        method.id
                                    }
                                    disabled={
                                        disabled
                                    }
                                    onPress={() => {
                                        if (
                                            !disabled
                                        ) {
                                            setPayMethod(
                                                method.id,
                                            );
                                        }
                                    }}
                                    className={`mb-2 flex-row items-center rounded-xl border p-3 ${
                                        disabled
                                            ? "border-slate-200 bg-slate-100 opacity-50"
                                            : selected
                                              ? "border-red-400 bg-red-50"
                                              : "border-[#CBD9E6] bg-white"
                                    }`}
                                >
                                    <View
                                        className={`h-10 w-10 items-center justify-center rounded-xl ${
                                            selected &&
                                            !disabled
                                                ? "bg-red-100"
                                                : "bg-[#F5EFEB]"
                                        }`}
                                    >
                                        <Icon
                                            size={
                                                18
                                            }
                                            color={
                                                selected &&
                                                !disabled
                                                    ? "#EF4444"
                                                    : "#587C8D"
                                            }
                                        />
                                    </View>

                                    <View className="ml-3 flex-1">
                                        <Text
                                            className={`text-[11px] font-black ${
                                                selected &&
                                                !disabled
                                                    ? "text-red-500"
                                                    : "text-[#2F416D]"
                                            }`}
                                        >
                                            {
                                                method.label
                                            }
                                        </Text>

                                        <Text className="mt-1 text-[8px] leading-4 text-[#587C8D]">
                                            {
                                                method.desc
                                            }
                                        </Text>
                                    </View>

                                    {selected &&
                                        !disabled && (
                                            <View className="h-6 w-6 items-center justify-center rounded-full bg-red-500">
                                                <Check
                                                    size={
                                                        12
                                                    }
                                                    color="#FFFFFF"
                                                    strokeWidth={
                                                        3
                                                    }
                                                />
                                            </View>
                                        )}
                                </Pressable>
                            );
                        },
                    )}

                    {!isCodAllowed && (
                        <View className="mt-1 rounded-xl border border-amber-200 bg-amber-50 p-3">
                            <Text className="text-[9px] leading-4 text-amber-700">
                                Điểm uy tín hiện tại của bạn là{" "}
                                <Text className="font-black">
                                    {reputation?.reputationScore ??
                                        "--"}
                                    /100
                                </Text>
                                . Bạn cần ít nhất 70 điểm để sử dụng thanh toán khi hoàn thành.
                            </Text>
                        </View>
                    )}
                </SectionCard>

                {/* ================================================= */}
                {/* BLOCKED */}
                {/* ================================================= */}

                {isBookingBlocked && (
                    <View className="mt-3 rounded-xl border border-red-200 bg-red-50 p-4">
                        <Text className="text-[11px] font-black text-red-700">
                            Tài khoản đang bị tạm khóa tạo đơn
                        </Text>

                        <Text className="mt-2 text-[9px] leading-4 text-red-600">
                            Bạn có thể tạo đơn trở lại sau:{" "}
                            <Text className="font-black">
                                {reputation?.bookingBlockedUntil
                                    ? new Date(
                                          reputation.bookingBlockedUntil,
                                      ).toLocaleString(
                                          "vi-VN",
                                      )
                                    : "Chưa xác định"}
                            </Text>
                        </Text>

                        <Text className="mt-1 text-[9px] text-red-600">
                            Điểm uy tín:{" "}
                            <Text className="font-black">
                                {reputation?.reputationScore ??
                                    "--"}
                                /100
                            </Text>
                        </Text>
                    </View>
                )}

                {/* ================================================= */}
                {/* FINAL */}
                {/* ================================================= */}

                <View className="mt-3 rounded-2xl border border-[#CBD9E6] bg-white p-4">
                    {/* AGREEMENT */}

                    <Pressable
                        onPress={() =>
                            setAgreed(
                                (
                                    value,
                                ) =>
                                    !value,
                            )
                        }
                        className="flex-row items-start"
                    >
                        <View
                            className={`mt-0.5 h-5 w-5 items-center justify-center rounded border ${
                                agreed
                                    ? "border-red-500 bg-red-500"
                                    : "border-[#CBD9E6] bg-white"
                            }`}
                        >
                            {agreed && (
                                <Check
                                    size={
                                        11
                                    }
                                    color="#FFFFFF"
                                    strokeWidth={
                                        4
                                    }
                                />
                            )}
                        </View>

                        <Text className="ml-2 flex-1 text-[9px] leading-5 text-[#587C8D]">
                            Tôi đồng ý với{" "}
                            <Text className="font-bold text-red-500">
                                Điều khoản dịch vụ
                            </Text>{" "}
                            và{" "}
                            <Text className="font-bold text-red-500">
                                Chính sách bảo hành
                            </Text>
                            .
                        </Text>
                    </Pressable>

                    {/* TOTAL */}

                    <View className="mt-4 border-t border-[#F5EFEB] pt-4">
                        <PriceRow
                            label="Giá dịch vụ"
                            value={formatMoney(
                                originalPrice,
                            )}
                        />

                        {hasDiscount && (
                            <PriceRow
                                label="Ưu đãi từ nhà cung cấp"
                                value={`-${formatMoney(
                                    discountAmount,
                                )}`}
                                red
                            />
                        )}

                        <View className="mt-3 flex-row items-end justify-between">
                            <Text className="text-[10px] font-semibold text-[#587C8D]">
                                Tổng thanh toán
                            </Text>

                            <Text className="text-[24px] font-black text-red-500">
                                {formatMoney(
                                    totalFinal,
                                )}
                            </Text>
                        </View>

                        <Pressable
                            disabled={
                                !canSubmit
                            }
                            onPress={() =>
                                void handleSubmit()
                            }
                            className={`mt-4 h-13 items-center justify-center rounded-xl ${
                                canSubmit
                                    ? "bg-red-500"
                                    : "bg-slate-300"
                            }`}
                        >
                            {submitting ? (
                                <View className="flex-row items-center">
                                    <ActivityIndicator
                                        size="small"
                                        color="#FFFFFF"
                                    />

                                    <Text className="ml-2 text-[11px] font-black text-white">
                                        Đang gửi yêu cầu...
                                    </Text>
                                </View>
                            ) : (
                                <Text className="text-[11px] font-black text-white">
                                    Gửi yêu cầu (
                                    {formatMoney(
                                        totalFinal,
                                    )}
                                    )
                                </Text>
                            )}
                        </Pressable>

                        <View className="mt-3 flex-row items-center justify-center">
                            <ShieldCheck
                                size={
                                    12
                                }
                                color="#587C8D"
                            />

                            <Text className="ml-1.5 text-[8px] text-[#587C8D]">
                                Thông tin bảo mật tuyệt đối bởi Ocean
                            </Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </UserLayout>
    );
}

// =====================================================
// SECTION
// =====================================================

function SectionCard({
    title,
    subtitle,
    children,
}: {
    title: string;

    subtitle?: string;

    children:
        React.ReactNode;
}) {
    return (
        <View className="mt-3 rounded-2xl border border-[#CBD9E6] bg-white">
            <View className="border-b border-[#F5EFEB] px-4 py-3">
                <Text className="text-[13px] font-black text-[#2F416D]">
                    {title}
                </Text>

                {!!subtitle && (
                    <Text className="mt-1 text-[8px] leading-4 text-[#587C8D]">
                        {subtitle}
                    </Text>
                )}
            </View>

            <View className="p-4">
                {children}
            </View>
        </View>
    );
}

// =====================================================
// INFO ROW
// =====================================================

function InfoRow({
    label,
    value,
}: {
    label: string;

    value: string;
}) {
    return (
        <View className="mb-3 flex-row items-center">
            <Text className="w-[105px] text-[9px] font-semibold text-[#587C8D]">
                {label}
            </Text>

            <Text
                numberOfLines={
                    2
                }
                className="flex-1 text-[10px] font-black text-[#2F416D]"
            >
                {value ||
                    "Chưa cập nhật"}
            </Text>
        </View>
    );
}

// =====================================================
// PRICE ROW
// =====================================================

function PriceRow({
    label,
    value,
    red = false,
}: {
    label: string;

    value: string;

    red?: boolean;
}) {
    return (
        <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-[9px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                className={`text-[10px] font-bold ${
                    red
                        ? "text-red-500"
                        : "text-[#2F416D]"
                }`}
            >
                {value}
            </Text>
        </View>
    );
}

// =====================================================
// SUMMARY ROW
// =====================================================

function SummaryRow({
    label,
    value,
    important = false,
}: {
    label: string;

    value: string;

    important?: boolean;
}) {
    return (
        <View className="mb-2 flex-row items-start justify-between">
            <Text className="mr-3 text-[9px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                numberOfLines={
                    3
                }
                className={`flex-1 text-right text-[9px] font-bold ${
                    important
                        ? "text-red-500"
                        : "text-[#2F416D]"
                }`}
            >
                {value}
            </Text>
        </View>
    );
}

// =====================================================
// STEP
// =====================================================

function StepCircle({
    label,
    active = false,
    done = false,
}: {
    label: string;

    active?: boolean;

    done?: boolean;
}) {
    return (
        <View
            className={`h-6 w-6 items-center justify-center rounded-full ${
                active
                    ? "bg-[#2F416D]"
                    : done
                      ? "bg-[#587C8D]"
                      : "border border-[#CBD9E6] bg-white"
            }`}
        >
            {done ? (
                <Check
                    size={
                        11
                    }
                    color="#FFFFFF"
                />
            ) : (
                <Text
                    className={`text-[8px] font-black ${
                        active
                            ? "text-white"
                            : "text-[#CBD9E6]"
                    }`}
                >
                    {label}
                </Text>
            )}
        </View>
    );
}

// =====================================================
// PAYMENT QR MODAL
// =====================================================

function PaymentQrModalMobile({
    open,
    bookingId,
    onClose,
}: {
    open: boolean;

    bookingId:
        | number
        | null
        | undefined;

    onClose:
        () => void;
}) {
    const [
        paymentQr,
        setPaymentQr,
    ] =
        useState<PaymentQrData | null>(
            null,
        );

    const [
        loading,
        setLoading,
    ] =
        useState(false);

    const [
        error,
        setError,
    ] =
        useState("");

    // LOAD QR
    useEffect(() => {
        if (
            !open ||
            !bookingId
        ) {
            return;
        }

        const load =
            async () => {
                try {
                    setLoading(
                        true,
                    );

                    setError(
                        "",
                    );

                    setPaymentQr(
                        null,
                    );

                    const result =
                        await getPaymentQrByBookingId(
                            bookingId,
                        );

                    setPaymentQr(
                        result,
                    );
                } catch (
                    err
                ) {
                    console.error(
                        "PAYMENT QR ERROR:",
                        err,
                    );

                    setError(
                        "Không thể tải mã QR thanh toán. Vui lòng thử lại.",
                    );
                } finally {
                    setLoading(
                        false,
                    );
                }
            };

        void load();
    }, [
        open,
        bookingId,
    ]);

    // POLLING PAID
    useEffect(() => {
        if (
            !open ||
            !bookingId
        ) {
            return;
        }

        let cancelled =
            false;

        let timeoutId:
            ReturnType<
                typeof setTimeout
            > | null =
            null;

        const checkPaymentStatus =
            async () => {
                try {
                    const booking =
                        await getBookingDetail(
                            bookingId,
                        );

                    if (
                        cancelled
                    ) {
                        return;
                    }

                    const status =
                        String(
                            booking?.paymentStatus ??
                                "",
                        ).toUpperCase();

                    if (
                        status ===
                        "PAID"
                    ) {
                        onClose();

                        Alert.alert(
                            "Thanh toán thành công",
                            "Ocean đã xác nhận giao dịch của bạn.",
                        );

                        return;
                    }

                    timeoutId =
                        setTimeout(
                            () =>
                                void checkPaymentStatus(),
                            2000,
                        );
                } catch (
                    err
                ) {
                    console.error(
                        "CHECK PAYMENT ERROR:",
                        err,
                    );

                    if (
                        !cancelled
                    ) {
                        timeoutId =
                            setTimeout(
                                () =>
                                    void checkPaymentStatus(),
                                2000,
                            );
                    }
                }
            };

        timeoutId =
            setTimeout(
                () =>
                    void checkPaymentStatus(),
                2000,
            );

        return () => {
            cancelled =
                true;

            if (
                timeoutId
            ) {
                clearTimeout(
                    timeoutId,
                );
            }
        };
    }, [
        open,
        bookingId,
        onClose,
    ]);

    return (
        <Modal
            visible={
                open
            }
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 justify-end bg-black/50">
                <View className="max-h-[92%] rounded-t-[28px] bg-white">
                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-[#F5EFEB] px-4 py-4">
                        <View className="flex-1">
                            <Text className="text-[15px] font-black text-[#2F416D]">
                                Thanh toán đơn hàng
                            </Text>

                            <Text className="mt-1 text-[9px] text-[#587C8D]">
                                Quét mã QR để chuyển tiền vào Ocean
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onClose
                            }
                            className="h-9 w-9 items-center justify-center rounded-full bg-[#F5EFEB]"
                        >
                            <X
                                size={
                                    18
                                }
                                color="#587C8D"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        contentContainerStyle={{
                            padding:
                                16,

                            paddingBottom:
                                30,
                        }}
                    >
                        {loading && (
                            <View className="items-center py-16">
                                <ActivityIndicator
                                    size="large"
                                    color="#2F416D"
                                />

                                <Text className="mt-3 text-[10px] text-[#587C8D]">
                                    Đang tải mã thanh toán...
                                </Text>
                            </View>
                        )}

                        {!loading &&
                            !!error && (
                                <View className="rounded-xl border border-red-200 bg-red-50 p-4">
                                    <Text className="text-center text-[10px] leading-5 text-red-600">
                                        {
                                            error
                                        }
                                    </Text>
                                </View>
                            )}

                        {!loading &&
                            !error &&
                            paymentQr && (
                                <>
                                    <View className="flex-row items-start rounded-xl border border-blue-200 bg-blue-50 p-3">
                                        <ShieldCheck
                                            size={
                                                16
                                            }
                                            color="#2563EB"
                                        />

                                        <Text className="ml-2 flex-1 text-[9px] leading-4 text-blue-700">
                                            Khoản thanh toán sẽ được chuyển vào tài khoản Ocean và được giữ cho đến khi dịch vụ hoàn thành.
                                        </Text>
                                    </View>

                                    {!!paymentQr.qrUrl && (
                                        <View className="mt-4 items-center">
                                            <View className="rounded-2xl border border-[#CBD9E6] bg-white p-3">
                                                <Image
                                                    source={{
                                                        uri:
                                                            paymentQr.qrUrl,
                                                    }}
                                                    className="h-[230px] w-[230px]"
                                                    resizeMode="contain"
                                                />
                                            </View>

                                            <Text className="mt-2 text-[9px] text-[#587C8D]">
                                                Mở ứng dụng ngân hàng và quét mã QR
                                            </Text>
                                        </View>
                                    )}

                                    <View className="mt-4 rounded-xl border border-[#CBD9E6] bg-[#F5EFEB] p-4">
                                        <PaymentRow
                                            label="Ngân hàng"
                                            value={
                                                paymentQr.bankCode
                                            }
                                        />

                                        <PaymentRow
                                            label="Số tài khoản"
                                            value={
                                                paymentQr.accountNumber
                                            }
                                        />

                                        <PaymentRow
                                            label="Chủ tài khoản"
                                            value={
                                                paymentQr.accountName
                                            }
                                        />

                                        <PaymentRow
                                            label="Số tiền"
                                            value={formatMoney(
                                                Number(
                                                    paymentQr.amount ??
                                                        0,
                                                ),
                                            )}
                                            important
                                        />

                                        <PaymentRow
                                            label="Nội dung"
                                            value={
                                                paymentQr.transferContent
                                            }
                                            important
                                        />
                                    </View>

                                    <View className="mt-4 flex-row items-start rounded-xl border border-amber-200 bg-amber-50 p-3">
                                        <CreditCard
                                            size={
                                                15
                                            }
                                            color="#D97706"
                                        />

                                        <Text className="ml-2 flex-1 text-[9px] leading-4 text-amber-700">
                                            Giữ nguyên số tiền và nội dung chuyển khoản để hệ thống nhận diện giao dịch chính xác.
                                        </Text>
                                    </View>

                                    <View className="mt-3 flex-row items-center justify-center">
                                        <Clock
                                            size={
                                                13
                                            }
                                            color="#D97706"
                                        />

                                        <Text className="ml-1 text-[8px] text-amber-600">
                                            Hệ thống đang tự động kiểm tra thanh toán
                                        </Text>
                                    </View>
                                </>
                            )}

                        <Pressable
                            onPress={
                                onClose
                            }
                            className="mt-5 h-12 items-center justify-center rounded-xl bg-[#2F416D]"
                        >
                            <Text className="text-[11px] font-black text-white">
                                Đóng
                            </Text>
                        </Pressable>
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

// =====================================================
// PAYMENT ROW
// =====================================================

function PaymentRow({
    label,
    value,
    important = false,
}: {
    label: string;

    value?:
        | string
        | null;

    important?: boolean;
}) {
    return (
        <View className="mb-3 flex-row items-start justify-between">
            <Text className="mr-3 text-[9px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                selectable
                className={`flex-1 text-right text-[9px] font-black ${
                    important
                        ? "text-red-500"
                        : "text-[#2F416D]"
                }`}
            >
                {value ||
                    "—"}
            </Text>
        </View>
    );
}