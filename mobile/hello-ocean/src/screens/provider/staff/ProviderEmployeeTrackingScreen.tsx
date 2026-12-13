import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ComponentRef,
} from "react";

import MapView, {
    Marker,
} from "react-native-maps";

import {
    ActivityIndicator,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    ArrowLeft,
    Clock3,
    Crosshair,
    MapPin,
    Navigation,
    Search,
    UserRound,
} from "lucide-react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    useAuth,
} from "../../../hooks/useAuth";

import {
    createMapClient,
} from "../../../websocket/MapTrackingSocket";

import apiClient from "../../../api/apiClient";

import {
    getProviderEmployeeLocations,
    type ProviderEmployeeLocation,
} from "../../../api/MapApi";

function resolveAvatarUrl(
    value?: string | null,
) {
    if (!value) {
        return "";
    }

    if (
        value.startsWith("http://") ||
        value.startsWith("https://")
    ) {
        return value;
    }

    const baseUrl =
        String(
            apiClient.defaults.baseURL ?? "",
        ).replace(/\/$/, "");

    return `${baseUrl}${
        value.startsWith("/")
            ? ""
            : "/"
    }${value}`;
}

function getInitials(
    name?: string | null,
) {
    if (!name) {
        return "NV";
    }

    const parts =
        name
            .trim()
            .split(/\s+/);

    if (parts.length === 1) {
        return parts[0]
            .slice(0, 2)
            .toUpperCase();
    }

    return (
        parts[
            parts.length - 2
        ][0] +
        parts[
            parts.length - 1
        ][0]
    ).toUpperCase();
}

function getEmployeeStatus(
    employee: ProviderEmployeeLocation,
) {
    if (
        employee.trackingStatus ===
        "IN_PROGRESS"
    ) {
        return {
            label: "Đang phục vụ",
            dotColor: "#8B5CF6",
            textClass: "text-violet-600",
            bgClass: "bg-violet-50",
        };
    }

    if (
        employee.hasLocation &&
        employee.isLive
    ) {
        return {
            label:
                employee.trackingStatus ===
                "ON_THE_WAY"
                    ? "Đang di chuyển"
                    : "GPS realtime",
            dotColor: "#10B981",
            textClass: "text-emerald-600",
            bgClass: "bg-emerald-50",
        };
    }

    if (employee.hasLocation) {
        return {
            label: "Vị trí gần nhất",
            dotColor: "#F59E0B",
            textClass: "text-amber-600",
            bgClass: "bg-amber-50",
        };
    }

    return {
        label:
            employee.workStatus === "BUSY"
                ? "Đang bận"
                : "Chưa có vị trí",
        dotColor: "#94A3B8",
        textClass: "text-slate-500",
        bgClass: "bg-slate-100",
    };
}

function formatUpdatedTime(
    value?: string | null,
) {
    if (!value) {
        return "Chưa cập nhật";
    }

    const date =
        apiDate(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa cập nhật";
    }

    return date.toLocaleTimeString(
        "vi-VN",
        { timeZone: DISPLAY_TIME_ZONE, 
            hour: "2-digit",
            minute: "2-digit",
        },
    );
}

export default function ProviderEmployeeTrackingScreen() {
    const navigation =
        useNavigation<
            NativeStackNavigationProp<
                ProviderStackParamList
            >
        >();
    
    const {
        accessToken,
    } = useAuth();
    
    const [
        employees,
        setEmployees,
    ] = useState<ProviderEmployeeLocation[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState<string | null>(null);

    const mapRef =
        useRef<MapView | null>(null);

    const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

    const [
        selectedUserId,
        setSelectedUserId,
    ] = useState<number | null>(null);

    const [
        search,
        setSearch,
    ] = useState("");

    const [
        filter,
        setFilter,
    ] = useState<
        | "ALL"
        | "MOVING"
        | "SERVING"
        | "LAST"
        | "NO_LOCATION"
    >("ALL");

    const providerId =
        employees.find(
            (employee) =>
                employee.providerId != null,
        )?.providerId ?? null;

    const LIVE_THRESHOLD_MS = 30_000;

    const liveCount =
        employees.filter(
            (employee) =>
                employee.hasLocation &&
                employee.isLive,
        ).length;

    const servingCount =
        employees.filter(
            (employee) =>
                employee.trackingStatus ===
                "IN_PROGRESS",
        ).length;

    const filteredEmployees =
        useMemo(() => {
            const keyword =
                search
                    .trim()
                    .toLowerCase();

            return employees.filter(
                (employee) => {
                    const matchesSearch =
                        !keyword ||
                        String(
                            employee.displayName ??
                            "",
                        )
                            .toLowerCase()
                            .includes(keyword);

                    if (!matchesSearch) {
                        return false;
                    }

                    switch (filter) {
                        case "MOVING":
                            return [
                                "ON_THE_WAY",
                                "ARRIVAL_CONFIRMING",
                                "ARRIVED",
                            ].includes(
                                employee.trackingStatus ??
                                "",
                            );

                        case "SERVING":
                            return (
                                employee.trackingStatus ===
                                "IN_PROGRESS"
                            );

                        case "LAST":
                            return (
                                employee.hasLocation ===
                                    true &&
                                employee.isLive !== true
                            );

                        case "NO_LOCATION":
                            return (
                                employee.hasLocation !==
                                true
                            );

                        default:
                            return true;
                    }
                },
            );
        }, [
            employees,
            search,
            filter,
        ]);

    const filteredEmployeesWithLocation =
        filteredEmployees.filter(
            (employee) =>
                employee.hasLocation === true &&
                employee.latitude != null &&
                employee.longitude != null &&
                Number.isFinite(
                    Number(employee.latitude),
                ) &&
                Number.isFinite(
                    Number(employee.longitude),
                ),
        );

    const fitAllEmployees = () => {
        if (filteredEmployeesWithLocation.length === 0) {
            return;
        }

        const coordinates =
            filteredEmployeesWithLocation.map(
                (employee) => ({
                    latitude: Number(
                        employee.latitude,
                    ),
                    longitude: Number(
                        employee.longitude,
                    ),
                }),
            );

        if (coordinates.length === 1) {
            mapRef.current?.animateToRegion(
                {
                    ...coordinates[0],
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                },
                500,
            );

            return;
        }

        mapRef.current?.fitToCoordinates(
            coordinates,
            {
                edgePadding: {
                    top: 60,
                    right: 60,
                    bottom: 60,
                    left: 60,
                },
                animated: true,
            },
        );
    };

    const focusEmployee = (
        employee: ProviderEmployeeLocation,
    ) => {
        if (
            !employee.hasLocation ||
            employee.latitude == null ||
            employee.longitude == null
        ) {
            return;
        }

        const latitude =
            Number(employee.latitude);

        const longitude =
            Number(employee.longitude);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            return;
        }

        setSelectedUserId(
            employee.userId,
        );

        scrollRef.current?.scrollTo({
            y: 0,
            animated: true,
        });

        setTimeout(() => {
            mapRef.current?.animateToRegion(
                {
                    latitude,
                    longitude,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                },
                600,
            );
        }, 300);
    };

    useEffect(() => {
        let mounted = true;

        const loadEmployees = async () => {
            try {
                setLoading(true);
                setError(null);

                const data =
                    await getProviderEmployeeLocations();

                console.log(
                    "PROVIDER EMPLOYEE LOCATIONS:",
                    data,
                );

                if (!mounted) {
                    return;
                }

                setEmployees(data);
            } catch (err: any) {
                console.error(
                    "GET PROVIDER EMPLOYEE LOCATIONS ERROR:",
                    err,
                );

                if (!mounted) {
                    return;
                }

                setError(
                    err?.response?.data?.message ??
                        err?.response?.data ??
                        err?.message ??
                        "Không thể tải danh sách nhân viên.",
                );
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        };

        void loadEmployees();

        return () => {
            mounted = false;
        };
    }, []);

    useEffect(() => {
        if (!accessToken || providerId == null) {
            return;
        }

        const normalizedProviderId =
            Number(providerId);

        if (!Number.isFinite(normalizedProviderId)) {
            return;
        }

        const client =
            createMapClient(accessToken);

        client.onConnect = () => {
            console.log(
                "PROVIDER EMPLOYEE TRACKING CONNECTED ✅",
                normalizedProviderId,
            );

            client.subscribe(
                `/topic/provider/${normalizedProviderId}/employees`,
                (message) => {
                    try {
                        const data =
                            JSON.parse(
                                message.body,
                            );

                        console.log(
                            "PROVIDER NHẬN GPS NHÂN VIÊN:",
                            data,
                        );

                        const moverUserId =
                            Number(
                                data?.moverUserId,
                            );

                        if (
                            !Number.isFinite(
                                moverUserId,
                            )
                        ) {
                            return;
                        }

                        // Booking đã kết thúc tracking
                        if (data?.stopped === true) {
                            setEmployees(
                                (previous) =>
                                    previous.map(
                                        (employee) => {
                                            if (
                                                Number(
                                                    employee.userId,
                                                ) !==
                                                moverUserId
                                            ) {
                                                return employee;
                                            }

                                            return {
                                                ...employee,

                                                hasLocation:
                                                    false,

                                                isLive:
                                                    false,

                                                latitude:
                                                    null,

                                                longitude:
                                                    null,

                                                trackingStatus:
                                                    data.trackingStatus ??
                                                    employee.trackingStatus,

                                                updatedAt:
                                                    data.updatedAt ??
                                                    employee.updatedAt,
                                            };
                                        },
                                    ),
                            );

                            return;
                        }

                        const latitude =
                            Number(
                                data?.latitude,
                            );

                        const longitude =
                            Number(
                                data?.longitude,
                            );

                        if (
                            !Number.isFinite(
                                latitude,
                            ) ||
                            !Number.isFinite(
                                longitude,
                            )
                        ) {
                            return;
                        }

                        setEmployees(
                            (previous) =>
                                previous.map(
                                    (employee) => {
                                        if (
                                            Number(
                                                employee.userId,
                                            ) !==
                                            moverUserId
                                        ) {
                                            return employee;
                                        }

                                        return {
                                            ...employee,

                                            hasLocation:
                                                true,

                                            bookingId:
                                                data.bookingId ??
                                                employee.bookingId,

                                            latitude,
                                            longitude,

                                            trackingStatus:
                                                data.trackingStatus ??
                                                employee.trackingStatus,

                                            updatedAt:
                                                data.updatedAt ??
                                                new Date().toISOString(),

                                            isLive:
                                                true,
                                        };
                                    },
                                ),
                        );
                    } catch (error) {
                        console.error(
                            "PROVIDER EMPLOYEE TRACKING PARSE ERROR:",
                            error,
                        );
                    }
                },
            );

            console.log(
                "PROVIDER EMPLOYEE SUBSCRIBED:",
                `/topic/provider/${normalizedProviderId}/employees`,
            );
        };

        client.activate();

        return () => {
            console.log(
                "PROVIDER EMPLOYEE TRACKING DISCONNECT",
            );

            void client.deactivate();
        };
    }, [
        accessToken,
        providerId,
    ]);

    useEffect(() => {
        const intervalId =
            setInterval(() => {
                const now = Date.now();

                setEmployees(
                    (previous) =>
                        previous.map(
                            (employee) => {
                                if (
                                    !employee.hasLocation ||
                                    !employee.updatedAt
                                ) {
                                    return employee;
                                }

                                const updatedTime =
                                    apiDate(
                                        employee.updatedAt,
                                    ).getTime();

                                if (
                                    !Number.isFinite(
                                        updatedTime,
                                    )
                                ) {
                                    return employee;
                                }

                                const isLive =
                                    now - updatedTime >= 0 && now - updatedTime <=
                                    LIVE_THRESHOLD_MS;

                                if (
                                    employee.isLive ===
                                    isLive
                                ) {
                                    return employee;
                                }

                                return {
                                    ...employee,
                                    isLive,
                                };
                            },
                        ),
                );
            }, 5000);

        return () => {
            clearInterval(intervalId);
        };
    }, []);

    return (
        <ProviderLayout>
            <View className="flex-1 bg-[#F5EFEB]">

                {/* HEADER */}
                <View className="bg-[#2F416D] px-5 py-3">
                    <View className="flex-row items-center">
                        {/* NÚT QUAY LẠI */}
                        <Pressable
                            onPress={() =>
                                navigation.goBack()
                            }
                            className="
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-xl
                                bg-white/10
                                active:bg-white/20
                            "
                        >
                            <ArrowLeft
                                size={21}
                                color="#FFFFFF"
                            />
                        </Pressable>

                        {/* TIÊU ĐỀ */}
                        <View className="ml-3 flex-1">
                            <Text className="text-[19px] font-semibold text-white">
                                Theo dõi vị trí
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-[#CBD9E6]">
                                Theo dõi vị trí và trạng thái nhân viên
                            </Text>
                        </View>
                    </View>
                </View>

                <ScrollView
                    ref={scrollRef}
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: 16,
                        paddingTop: 16,
                        paddingBottom: 35,
                    }}
                >
                    {loading ? (
                        <View className="items-center py-16">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[11px] text-[#475569]">
                                Đang tải vị trí nhân viên...
                            </Text>
                        </View>
                    ) : error ? (
                        <View className="rounded-xl border border-red-100 bg-red-50 p-5">
                            <Text className="text-center text-[11px] font-semibold text-red-500">
                                {String(error)}
                            </Text>
                        </View>
                    ) : (
                        <>
                            {/* THỐNG KÊ */}
                            <View className="flex-row gap-2">
                                <View className="flex-1 rounded-xl border border-[#D9E6F2] bg-white px-3 py-3">
                                    <Text className="text-[10px] font-medium text-[#64748B]">
                                        Nhân viên
                                    </Text>

                                    <Text className="mt-1 text-[22px] font-semibold text-[#2F416D]">
                                        {filteredEmployees.length}
                                    </Text>
                                </View>

                                <View className="flex-1 rounded-xl border border-[#D9E6F2] bg-white px-3 py-3">
                                    <Text className="text-[10px] font-medium text-[#64748B]">
                                        Realtime
                                    </Text>

                                    <Text className="mt-1 text-[22px] font-semibold text-emerald-600">
                                        {liveCount}
                                    </Text>
                                </View>

                                <View className="flex-1 rounded-xl border border-[#D9E6F2] bg-white px-3 py-3">
                                    <Text className="text-[10px] font-medium text-[#64748B]">
                                        Đang phục vụ
                                    </Text>

                                    <Text className="mt-1 text-[22px] font-semibold text-violet-600">
                                        {servingCount}
                                    </Text>
                                </View>
                            </View>

                            {/* MAP CARD */}
                            <View className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white">
                                <View className="flex-row items-center px-3.5 py-3">
                                    <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7]">
                                        <MapPin
                                            size={18}
                                            color="#2F416D"
                                        />
                                    </View>

                                    <View className="ml-3 flex-1">
                                        <Text className="text-[13px] font-semibold text-[#2F416D]">
                                            Bản đồ vị trí
                                        </Text>

                                        <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                            {filteredEmployeesWithLocation.length} nhân viên đang có vị trí
                                        </Text>
                                    </View>

                                    {filteredEmployeesWithLocation.length > 0 && (
                                        <Pressable
                                            onPress={
                                                fitAllEmployees
                                            }
                                            className="h-9 w-9 items-center justify-center rounded-xl border border-[#D9E6F2] bg-[#F8FAFC] active:opacity-70"
                                        >
                                            <Crosshair
                                                size={17}
                                                color="#2F416D"
                                            />
                                        </Pressable>
                                    )}
                                </View>

                                {/* CHÚ THÍCH */}
                                <View className="flex-row flex-wrap items-center border-t border-[#EDF1F4] px-4 py-2.5">
                                    <LegendItem
                                        color="#10B981"
                                        label="Realtime"
                                    />

                                    <LegendItem
                                        color="#F59E0B"
                                        label="Vị trí cuối"
                                    />

                                    <LegendItem
                                        color="#8B5CF6"
                                        label="Đang phục vụ"
                                        last
                                    />
                                </View>

                                {filteredEmployeesWithLocation.length > 0 ? (
                                    <View className="h-[330px] border-t border-[#EDF1F4]">
                                        <MapView
                                            ref={mapRef}
                                            style={{
                                                flex: 1,
                                            }}
                                            onMapReady={
                                                fitAllEmployees
                                            }
                                            initialRegion={{
                                                latitude:
                                                    Number(
                                                        filteredEmployeesWithLocation[0]
                                                            .latitude,
                                                    ),
                                                longitude:
                                                    Number(
                                                        filteredEmployeesWithLocation[0]
                                                            .longitude,
                                                    ),
                                                latitudeDelta: 0.02,
                                                longitudeDelta: 0.02,
                                            }}
                                            showsUserLocation={
                                                false
                                            }
                                            showsMyLocationButton={
                                                false
                                            }
                                        >
                                            {filteredEmployeesWithLocation.map(
                                                (
                                                    employee,
                                                ) => {
                                                    const avatarUrl =
                                                        resolveAvatarUrl(
                                                            employee.avatarUrl,
                                                        );

                                                    const markerColor =
                                                        employee.trackingStatus ===
                                                        "IN_PROGRESS"
                                                            ? "#8B5CF6"
                                                            : employee.isLive
                                                            ? "#10B981"
                                                            : "#F59E0B";

                                                    const selected =
                                                        selectedUserId ===
                                                        employee.userId;

                                                    return (
                                                        <Marker
                                                            key={
                                                                employee.userId
                                                            }
                                                            coordinate={{
                                                                latitude:
                                                                    Number(
                                                                        employee.latitude,
                                                                    ),
                                                                longitude:
                                                                    Number(
                                                                        employee.longitude,
                                                                    ),
                                                            }}
                                                            title={
                                                                employee.displayName ??
                                                                `Nhân viên #${employee.userId}`
                                                            }
                                                            description={
                                                                employee.bookingId
                                                                    ? `Đơn #${employee.bookingId}`
                                                                    : "Vị trí gần nhất"
                                                            }
                                                            onPress={() =>
                                                                setSelectedUserId(
                                                                    employee.userId,
                                                                )
                                                            }
                                                        >
                                                            <View
                                                                style={{
                                                                    width:
                                                                        selected
                                                                            ? 54
                                                                            : 50,
                                                                    height:
                                                                        selected
                                                                            ? 54
                                                                            : 50,
                                                                    borderRadius:
                                                                        30,
                                                                    backgroundColor:
                                                                        "#FFFFFF",
                                                                    borderWidth:
                                                                        selected
                                                                            ? 4
                                                                            : 3,
                                                                    borderColor:
                                                                        selected
                                                                            ? "#2F416D"
                                                                            : markerColor,
                                                                    alignItems:
                                                                        "center",
                                                                    justifyContent:
                                                                        "center",
                                                                    shadowColor:
                                                                        "#000",
                                                                    shadowOpacity:
                                                                        0.18,
                                                                    shadowRadius:
                                                                        4,
                                                                    elevation:
                                                                        5,
                                                                }}
                                                            >
                                                                {avatarUrl ? (
                                                                    <Image
                                                                        source={{
                                                                            uri: avatarUrl,
                                                                        }}
                                                                        style={{
                                                                            width:
                                                                                selected
                                                                                    ? 42
                                                                                    : 40,
                                                                            height:
                                                                                selected
                                                                                    ? 42
                                                                                    : 40,
                                                                            borderRadius:
                                                                                22,
                                                                        }}
                                                                        resizeMode="cover"
                                                                    />
                                                                ) : (
                                                                    <View
                                                                        style={{
                                                                            width:
                                                                                selected
                                                                                    ? 42
                                                                                    : 40,
                                                                            height:
                                                                                selected
                                                                                    ? 42
                                                                                    : 40,
                                                                            borderRadius:
                                                                                22,
                                                                            backgroundColor:
                                                                                "#2F416D",
                                                                            alignItems:
                                                                                "center",
                                                                            justifyContent:
                                                                                "center",
                                                                        }}
                                                                    >
                                                                        <Text className="text-[10px] font-semibold text-white">
                                                                            {getInitials(
                                                                                employee.displayName,
                                                                            )}
                                                                        </Text>
                                                                    </View>
                                                                )}

                                                                <View
                                                                    style={{
                                                                        position:
                                                                            "absolute",
                                                                        right: 0,
                                                                        bottom: 0,
                                                                        width: 12,
                                                                        height: 12,
                                                                        borderRadius:
                                                                            6,
                                                                        backgroundColor:
                                                                            markerColor,
                                                                        borderWidth:
                                                                            2,
                                                                        borderColor:
                                                                            "#FFFFFF",
                                                                    }}
                                                                />
                                                            </View>
                                                        </Marker>
                                                    );
                                                },
                                            )}
                                        </MapView>
                                    </View>
                                ) : (
                                    <View className="items-center border-t border-[#EDF1F4] px-5 py-7">
                                        <MapPin
                                            size={25}
                                            color="#94A3B8"
                                        />

                                        <Text className="mt-2 text-[11px] font-semibold text-[#64748B]">
                                            Chưa có nhân viên chia sẻ vị trí
                                        </Text>
                                    </View>
                                )}
                            </View>

                            {/* TÌM KIẾM + BỘ LỌC */}
                            <View className="mt-4">
                                {/* SEARCH */}
                                <View className="flex-row items-center rounded-xl border border-[#D9E6F2] bg-white px-3">
                                    <Search
                                        size={16}
                                        color="#64748B"
                                    />

                                    <TextInput
                                        value={search}
                                        onChangeText={setSearch}
                                        placeholder="Tìm tên nhân viên..."
                                        placeholderTextColor="#94A3B8"
                                        className="ml-2 h-11 flex-1 text-[11px] text-[#1E293B]"
                                    />
                                </View>

                                {/* FILTER */}
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    className="mt-3"
                                    contentContainerStyle={{
                                        gap: 8,
                                    }}
                                >
                                    <FilterChip
                                        label="Tất cả"
                                        active={filter === "ALL"}
                                        onPress={() =>
                                            setFilter("ALL")
                                        }
                                    />

                                    <FilterChip
                                        label="Đang di chuyển"
                                        active={filter === "MOVING"}
                                        onPress={() =>
                                            setFilter("MOVING")
                                        }
                                    />

                                    <FilterChip
                                        label="Đang phục vụ"
                                        active={filter === "SERVING"}
                                        onPress={() =>
                                            setFilter("SERVING")
                                        }
                                    />

                                    <FilterChip
                                        label="Vị trí cuối"
                                        active={filter === "LAST"}
                                        onPress={() =>
                                            setFilter("LAST")
                                        }
                                    />

                                    <FilterChip
                                        label="Không GPS"
                                        active={filter === "NO_LOCATION"}
                                        onPress={() =>
                                            setFilter("NO_LOCATION")
                                        }
                                    />
                                </ScrollView>
                            </View>

                            {/* DANH SÁCH */}
                            <View className="mt-5">
                                <View className="mb-3 flex-row items-center justify-between">
                                    <View>
                                        <Text className="text-[14px] font-semibold text-[#2F416D]">
                                            Nhân viên
                                        </Text>

                                        <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                            Chạm vào nhân viên để xem vị trí
                                        </Text>
                                    </View>

                                    <View className="rounded-full bg-[#E9EEF4] px-2.5 py-1">
                                        <Text className="text-[10px] font-semibold text-[#2F416D]">
                                            {filteredEmployees.length}
                                        </Text>
                                    </View>
                                </View>

                                {filteredEmployees.map(
                                    (employee) => {
                                        const status =
                                            getEmployeeStatus(
                                                employee,
                                            );

                                        const avatarUrl =
                                            resolveAvatarUrl(
                                                employee.avatarUrl,
                                            );

                                        const selected =
                                            selectedUserId ===
                                            employee.userId;

                                        return (
                                            <Pressable
                                                key={
                                                    employee.userId
                                                }
                                                onPress={() =>
                                                    focusEmployee(
                                                        employee,
                                                    )
                                                }
                                                className={`mb-2 rounded-xl border bg-white px-3 py-3 active:opacity-80 ${
                                                    selected
                                                        ? "border-[#2F416D]"
                                                        : "border-[#D9E6F2]"
                                                }`}
                                            >
                                                <View className="flex-row items-center">
                                                    {/* AVATAR */}
                                                    <View className="relative">
                                                        {avatarUrl ? (
                                                            <Image
                                                                source={{
                                                                    uri: avatarUrl,
                                                                }}
                                                                className="h-10 w-10 rounded-full bg-[#EEF2F7]"
                                                                resizeMode="cover"
                                                            />
                                                        ) : (
                                                            <View className="h-10 w-10 items-center justify-center rounded-full bg-[#EEF2F7]">
                                                                <Text className="text-[11px] font-semibold text-[#2F416D]">
                                                                    {getInitials(
                                                                        employee.displayName,
                                                                    )}
                                                                </Text>
                                                            </View>
                                                        )}

                                                        <View
                                                            style={{
                                                                position:
                                                                    "absolute",
                                                                right: 0,
                                                                bottom: 0,
                                                                width: 11,
                                                                height: 11,
                                                                borderRadius:
                                                                    6,
                                                                backgroundColor:
                                                                    status.dotColor,
                                                                borderWidth:
                                                                    2,
                                                                borderColor:
                                                                    "#FFFFFF",
                                                            }}
                                                        />
                                                    </View>

                                                    {/* INFO */}
                                                    <View className="ml-3 flex-1">
                                                        <View className="items-start">
                                                            <Text
                                                                numberOfLines={
                                                                    1
                                                                }
                                                                className="w-full text-[13px] font-semibold text-[#2F416D]"
                                                            >
                                                                {employee.displayName ??
                                                                    `Nhân viên #${employee.userId}`}
                                                            </Text>

                                                            <View
                                                                className={`mt-1 self-start rounded-md px-2 py-0.5 ${status.bgClass}`}
                                                            >
                                                                <Text
                                                                    className={`text-[10px] font-semibold ${status.textClass}`}
                                                                >
                                                                    {
                                                                        status.label
                                                                    }
                                                                </Text>
                                                            </View>
                                                        </View>

                                                        <View className="mt-1.5 flex-row flex-wrap items-center">
                                                            <View className="flex-row items-center">
                                                                <UserRound
                                                                    size={
                                                                        12
                                                                    }
                                                                    color="#64748B"
                                                                />

                                                                <Text className="ml-1 text-[10px] font-semibold text-[#475569]">
                                                                    {employee.bookingId
                                                                        ? `Đơn #${employee.bookingId}`
                                                                        : "Chưa có đơn"}
                                                                </Text>
                                                            </View>

                                                            <View className="ml-3 flex-row items-center">
                                                                <Clock3
                                                                    size={
                                                                        12
                                                                    }
                                                                    color="#64748B"
                                                                />

                                                                <Text className="ml-1 text-[10px] text-[#64748B]">
                                                                    {formatUpdatedTime(
                                                                        employee.updatedAt,
                                                                    )}
                                                                </Text>
                                                            </View>
                                                        </View>
                                                    </View>

                                                    {employee.hasLocation && (
                                                        <View
                                                            className={`ml-2 h-8 w-8 items-center justify-center rounded-xl ${
                                                                selected
                                                                    ? "bg-[#2F416D]"
                                                                    : "bg-[#F1F5F9]"
                                                            }`}
                                                        >
                                                            <Navigation
                                                                size={
                                                                    14
                                                                }
                                                                color={
                                                                    selected
                                                                        ? "#FFFFFF"
                                                                        : "#587C8D"
                                                                }
                                                            />
                                                        </View>
                                                    )}
                                                </View>
                                            </Pressable>
                                        );
                                    },
                                )}

                                {filteredEmployees.length === 0 && (
                                    <View className="items-center rounded-xl border border-[#D9E6F2] bg-white px-5 py-7">
                                        <UserRound
                                            size={25}
                                            color="#94A3B8"
                                        />

                                        <Text className="mt-2 text-[11px] font-semibold text-[#64748B]">
                                            Chưa có nhân viên
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </>
                    )}
                </ScrollView>
            </View>
        </ProviderLayout>
    );
}

function LegendItem({
    color,
    label,
    last = false,
}: {
    color: string;
    label: string;
    last?: boolean;
}) {
    return (
        <View
            className={`flex-row items-center ${
                last ? "" : "mr-4"
            }`}
        >
            <View
                style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: color,
                }}
            />

            <Text className="ml-1.5 text-[10px] font-semibold text-[#64748B]">
                {label}
            </Text>
        </View>
    );
}

function FilterChip({
    label,
    active,
    onPress,
}: {
    label: string;
    active: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`rounded-lg border px-3 py-2 ${
                active
                    ? "border-[#2F416D] bg-[#2F416D]"
                    : "border-[#D9E6F2] bg-white"
            }`}
        >
            <Text
                className={`text-[10px] font-semibold ${
                    active
                        ? "text-white"
                        : "text-[#475569]"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}