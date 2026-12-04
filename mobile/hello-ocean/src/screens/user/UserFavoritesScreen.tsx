import {
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Heart,
    Layers,
    ListFilter,
    Store,
    Tag,
    X,
    AlertCircle,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
    useWindowDimensions,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";


import { API_BASE_URL } from "../../api/apiClient";

import UserScreenHeader from "../../components/user/header/UserScreenHeader";

import {
    useAuth,
} from "../../hooks/useAuth";


import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";


// =====================================================
// CONFIGURATION
// =====================================================

const NAVY = "#2F416D";

const TEAL = "#587C8D";

const BORDER = "#E5EAF0";

const BACKGROUND = "#F1F4F7";

const API_URL = API_BASE_URL;

const SERVICE_IMAGE_SIZE = 86;

const PROVIDER_AVATAR_SIZE = 36;

const DROPDOWN_WIDTH = 245;


// =====================================================
// TYPES
// =====================================================

type Props = NativeStackScreenProps<
    UserStackParamList,
    "UserFavorites"
>;

type ProviderId =
    | number
    | string;

type FavoriteService = {
    id: number;

    title: string;

    type: string;

    minPrice?:
        | number
        | null;

    packageCount?: number;

    desc: string;

    image: string;
};

type FavoriteProvider = {
    providerId: ProviderId;

    providerName: string;

    role: string;

    avatar: string;

    services: FavoriteService[];
};

type DropdownPosition = {
    x: number;

    y: number;

    width: number;

    height: number;
};

type ToastState = {
    message: string;

    type:
        | "success"
        | "error";
};


// =====================================================
// IMAGE URL
// =====================================================

function buildImageUrl(
    url?: string | null
) {
    if (
        typeof url !== "string" ||
        !url.trim()
    ) {
        return "";
    }

    const value =
        url.trim();

    if (
        /^(https?:|file:|data:|content:)/i.test(
            value
        )
    ) {
        return value;
    }

    return (
        `${API_URL.replace(/\/+$/, "")}/` +
        value.replace(/^\/+/, "")
    );
}


// =====================================================
// INITIALS
// =====================================================

function getInitials(
    name?: string
) {
    if (!name) {
        return "??";
    }

    return name
        .split(" ")
        .filter(Boolean)
        .map(
            (part) => part[0]
        )
        .join("")
        .slice(0, 2)
        .toUpperCase();
}


// =====================================================
// FORMAT PRICE
// =====================================================

function formatPrice(
    price: number
) {
    return `${Number(price).toLocaleString(
        "vi-VN"
    )}đ`;
}


// =====================================================
// SKELETON
// =====================================================

function Skeleton({
    width = "100%",
    height = 10,
    radius = 4,
}: {
    width?: number | `${number}%`;

    height?: number;

    radius?: number;
}) {
    return (
        <View
            style={{
                width,
                height,
                borderRadius: radius,
                backgroundColor: "#E2E8F0",
            }}
        />
    );
}


// =====================================================
// FAVORITE SKELETON
// =====================================================

function FavoritesSkeleton() {
    return (
        <View className="flex-1 bg-white">
            {/* FILTER SKELETON */}

            <View
                className="
                    flex-row
                    items-center
                    justify-between
                    border-b
                    border-[#E5EAF0]
                    bg-[#F8FAFC]
                    px-3
                    py-2
                "
            >
                <Skeleton
                    width={80}
                    height={13}
                />

                <Skeleton
                    width={95}
                    height={32}
                    radius={6}
                />
            </View>

            {/* PROVIDER GROUPS */}

            {[0, 1].map(
                (groupIndex) => (
                    <View
                        key={groupIndex}
                        className="bg-white"
                    >
                        {/* PROVIDER HEADER */}

                        <View
                            className="
                                flex-row
                                items-center
                                gap-2.5
                                px-3
                                pb-1
                                pt-3
                            "
                        >
                            <Skeleton
                                width={PROVIDER_AVATAR_SIZE}
                                height={PROVIDER_AVATAR_SIZE}
                                radius={18}
                            />

                            <View className="flex-1 gap-2">
                                <Skeleton
                                    width="48%"
                                    height={13}
                                />

                                <Skeleton
                                    width="36%"
                                    height={10}
                                />
                            </View>
                        </View>

                        {/* SERVICES */}

                        {[0, 1].map(
                            (itemIndex) => (
                                <View
                                    key={itemIndex}
                                    className={`
                                        flex-row
                                        items-center
                                        gap-3
                                        px-3
                                        py-2
                                        ${
                                            itemIndex > 0
                                                ? "border-t border-[#E5EAF0]"
                                                : ""
                                        }
                                    `}
                                >
                                    <Skeleton
                                        width={SERVICE_IMAGE_SIZE}
                                        height={SERVICE_IMAGE_SIZE}
                                        radius={8}
                                    />

                                    <View className="flex-1 gap-2.5">
                                        <Skeleton
                                            width="90%"
                                            height={14}
                                        />

                                        <Skeleton
                                            width="50%"
                                            height={10}
                                        />

                                        <Skeleton
                                            width="58%"
                                            height={13}
                                        />
                                    </View>

                                    <View className="items-center justify-between gap-6">
                                        <Skeleton
                                            width={19}
                                            height={19}
                                            radius={5}
                                        />

                                        <Skeleton
                                            width={10}
                                            height={10}
                                        />
                                    </View>
                                </View>
                            )
                        )}

                        <View
                            style={{
                                height: 6,
                                backgroundColor: BACKGROUND,
                            }}
                        />
                    </View>
                )
            )}
        </View>
    );
}


// =====================================================
// PROVIDER AVATAR
// =====================================================

function ProviderAvatar({
    name,
    uri,
}: {
    name: string;

    uri?: string;
}) {
    const [failed, setFailed] =
        useState(false);

    const [loaded, setLoaded] =
        useState(false);

    useEffect(() => {
        setFailed(false);

        setLoaded(false);
    }, [uri]);

    return (
        <View
            style={{
                width: PROVIDER_AVATAR_SIZE,
                height: PROVIDER_AVATAR_SIZE,
            }}
            className="
                shrink-0
                items-center
                justify-center
                overflow-hidden
                rounded-full
                border
                border-[#E5EAF0]
                bg-[#F3F6F9]
            "
        >
            {uri && !failed ? (
                <Image
                    source={{
                        uri,
                    }}
                    resizeMode="cover"
                    style={{
                        width: PROVIDER_AVATAR_SIZE,
                        height: PROVIDER_AVATAR_SIZE,
                        opacity: loaded ? 1 : 0,
                    }}
                    onLoad={() => {
                        setLoaded(true);
                    }}
                    onError={() => {
                        setFailed(true);
                    }}
                />
            ) : (
                <Text
                    className="
                        text-[11px]
                        font-bold
                        text-[#587C8D]
                    "
                >
                    {getInitials(name)}
                </Text>
            )}
        </View>
    );
}


// =====================================================
// SERVICE IMAGE
// =====================================================

function ServiceImage({
    uri,
}: {
    uri?: string;
}) {
    const [failed, setFailed] =
        useState(false);

    const [loaded, setLoaded] =
        useState(false);

    useEffect(() => {
        setFailed(false);

        setLoaded(false);
    }, [uri]);

    return (
        <View
            style={{
                width: SERVICE_IMAGE_SIZE,
                height: SERVICE_IMAGE_SIZE,
            }}
            className="
                shrink-0
                items-center
                justify-center
                overflow-hidden
                rounded-lg
                border
                border-[#E5EAF0]
                bg-[#F1F5F9]
            "
        >
            {uri && !failed ? (
                <Image
                    source={{
                        uri,
                    }}
                    resizeMode="cover"
                    style={{
                        width: SERVICE_IMAGE_SIZE,
                        height: SERVICE_IMAGE_SIZE,
                        opacity: loaded ? 1 : 0,
                    }}
                    onLoad={() => {
                        setLoaded(true);
                    }}
                    onError={() => {
                        setFailed(true);
                    }}
                />
            ) : (
                <Tag
                    size={25}
                    color="#94A3B8"
                    strokeWidth={1.5}
                />
            )}
        </View>
    );
}


// =====================================================
// PROVIDER HEADER
// =====================================================

function ProviderHeader({
    provider,
}: {
    provider: FavoriteProvider;
}) {
    return (
        <View
            className="
                flex-row
                items-center
                gap-2.5
                bg-white
                px-3
                pb-1
                pt-3
            "
        >
            {/* AVATAR */}

            <ProviderAvatar
                name={provider.providerName}
                uri={provider.avatar}
            />

            {/* PROVIDER INFORMATION */}

            <View className="min-w-0 flex-1">
                <Text
                    numberOfLines={2}
                    className="
                        text-[14px]
                        font-semibold
                        leading-[19px]
                        text-[#2F416D]
                    "
                >
                    {provider.providerName}
                </Text>

                <Text
                    className="
                        mt-0.5
                        text-[11px]
                        leading-[16px]
                        text-[#7890A3]
                    "
                >
                    {provider.services.length} dịch vụ yêu thích
                </Text>
            </View>
        </View>
    );
}


// =====================================================
// FAVORITE SERVICE ROW
// =====================================================

function FavoriteServiceRow({
    service,
    removing,
    showDivider,
    onRemove,
    onOpen,
}: {
    service: FavoriteService;

    removing: boolean;

    showDivider: boolean;

    onRemove: () => void;

    onOpen: () => void;
}) {
    const hasPrice =
        service.minPrice != null &&
        Number.isFinite(
            Number(service.minPrice)
        ) &&
        Number(service.minPrice) >= 0;

    return (
        <View
            className={`
                bg-white
                ${
                    showDivider
                        ? "border-t border-[#E5EAF0]"
                        : ""
                }
            `}
        >
            <View
                className="
                    flex-row
                    items-center
                    gap-2
                    px-3
                    py-2
                "
            >
                {/* =====================================
                    SERVICE CONTENT
                ===================================== */}

                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                        `Xem dịch vụ ${service.title}`
                    }
                    onPress={onOpen}
                    className="
                        min-w-0
                        flex-1
                        flex-row
                        items-center
                        gap-3
                        active:opacity-70
                    "
                >
                    {/* SERVICE IMAGE */}

                    <ServiceImage
                        uri={service.image}
                    />

                    {/* SERVICE INFORMATION */}

                    <View className="min-w-0 flex-1">
                        <Text
                            numberOfLines={2}
                            className="
                                text-[14px]
                                font-semibold
                                leading-[20px]
                                text-[#2F416D]
                            "
                        >
                            {service.title}
                        </Text>

                        {/* PACKAGE COUNT */}

                        <Text
                            className="
                                mt-1.5
                                text-[11px]
                                leading-[16px]
                                text-[#7890A3]
                            "
                        >
                            {service.packageCount ?? 0} gói dịch vụ
                        </Text>

                        {/* PRICE */}

                        {hasPrice && (
                            <View
                                className="
                                    mt-1
                                    flex-row
                                    flex-wrap
                                    items-center
                                    gap-1
                                "
                            >
                                <Text
                                    className="
                                        text-[11px]
                                        text-[#7890A3]
                                    "
                                >
                                    Từ
                                </Text>

                                <Text
                                    className="
                                        text-[14px]
                                        font-bold
                                        text-[#EF4444]
                                    "
                                >
                                    {formatPrice(
                                        Number(
                                            service.minPrice
                                        )
                                    )}
                                </Text>
                            </View>
                        )}
                    </View>
                </Pressable>

                {/* =====================================
                    RIGHT ACTIONS
                ===================================== */}

                <View
                    style={{
                        height: SERVICE_IMAGE_SIZE,
                    }}
                    className="
                        shrink-0
                        items-center
                        justify-between
                    "
                >
                    {/* REMOVE FAVORITE */}

                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                            `Bỏ yêu thích ${service.title}`
                        }
                        disabled={removing}
                        hitSlop={5}
                        onPress={onRemove}
                        className="
                            h-9
                            w-9
                            items-center
                            justify-center
                            active:opacity-60
                        "
                    >
                        {removing ? (
                            <ActivityIndicator
                                size="small"
                                color="#EF4444"
                            />
                        ) : (
                            <Heart
                                size={21}
                                color="#EF4444"
                                fill="#EF4444"
                                strokeWidth={1.6}
                            />
                        )}
                    </Pressable>

                    {/* OPEN SERVICE DETAIL */}

                    <Pressable
                        accessibilityLabel="Xem chi tiết dịch vụ"
                        onPress={onOpen}
                        hitSlop={6}
                        className="
                            h-8
                            w-9
                            items-center
                            justify-center
                        "
                    >
                        <ChevronRight
                            size={17}
                            color="#A8B8C9"
                            strokeWidth={1.6}
                        />
                    </Pressable>
                </View>
            </View>
        </View>
    );
}


// =====================================================
// PROVIDER FILTER OPTION
// =====================================================

function ProviderFilterOption({
    name,
    count,
    selected,
    isAll = false,
    onPress,
}: {
    name: string;

    count: number;

    selected: boolean;

    isAll?: boolean;

    onPress: () => void;
}) {
    const Icon =
        isAll
            ? Layers
            : Store;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{
                selected,
            }}
            onPress={onPress}
            className={`
                min-h-[40px]
                flex-row
                items-center
                gap-2.5
                rounded-md
                px-2.5
                py-2
                ${
                    selected
                        ? "bg-[#E5F0FF]"
                        : "bg-white"
                }
            `}
        >
            <Icon
                size={15}
                color={
                    selected
                        ? NAVY
                        : TEAL
                }
                strokeWidth={1.7}
            />

            <Text
                numberOfLines={1}
                className={`
                    min-w-0
                    flex-1
                    text-[12px]
                    text-[#2F416D]
                    ${
                        selected
                            ? "font-semibold"
                            : "font-normal"
                    }
                `}
            >
                {name}
            </Text>

            {/* SERVICE COUNT */}

            <Text
                className="
                    text-[11px]
                    text-[#8AA0B1]
                "
            >
                {count}
            </Text>

            {/* SELECTED ICON */}

            <View className="w-4 items-center">
                {selected && (
                    <Check
                        size={15}
                        color={NAVY}
                        strokeWidth={2}
                    />
                )}
            </View>
        </Pressable>
    );
}


// =====================================================
// PROVIDER FILTER DROPDOWN
// =====================================================

function ProviderFilterDropdown({
    visible,
    position,
    providers,
    selectedProviderId,
    totalServices,
    onSelect,
    onClose,
}: {
    visible: boolean;

    position: DropdownPosition | null;

    providers: FavoriteProvider[];

    selectedProviderId: ProviderId;

    totalServices: number;

    onSelect: (
        providerId: ProviderId
    ) => void;

    onClose: () => void;
}) {
    const {
        width: screenWidth,
        height: screenHeight,
    } = useWindowDimensions();

    if (!position) {
        return null;
    }

    // =================================================
    // MENU WIDTH
    // =================================================

    const menuWidth = Math.min(
        DROPDOWN_WIDTH,
        screenWidth - 24
    );

    // =================================================
    // ALIGN MENU TO RIGHT EDGE OF FILTER BUTTON
    // =================================================

    const menuLeft = Math.max(
        12,
        Math.min(
            position.x +
                position.width -
                menuWidth,
            screenWidth -
                menuWidth -
                12
        )
    );

    // =================================================
    // MENU HEIGHT
    // =================================================

    const estimatedHeight =
        Math.min(
            (providers.length + 1) * 40 + 10,
            280
        );

    const availableBelow =
        screenHeight -
        position.y -
        position.height -
        16;

    const availableAbove =
        position.y - 16;

    const openAbove =
        availableBelow < estimatedHeight &&
        availableAbove > availableBelow;

    const menuMaxHeight =
        Math.min(
            280,
            Math.max(
                40,
                openAbove
                    ? availableAbove
                    : availableBelow
            )
        );

    // =================================================
    // VERTICAL POSITION
    // =================================================

    const verticalPosition =
        openAbove
            ? {
                bottom: Math.max(
                    12,
                    screenHeight -
                        position.y +
                        5
                ),
            }
            : {
                top:
                    position.y +
                    position.height +
                    5,
            };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="none"
            onRequestClose={onClose}
            presentationStyle="overFullScreen"
        >
            <View
                className="flex-1"
                style={{
                    backgroundColor: "transparent",
                }}
            >
                {/* =================================
                    OUTSIDE PRESS AREA
                ================================= */}

                <Pressable
                    accessibilityLabel="Đóng bộ lọc"
                    onPress={onClose}
                    style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                    }}
                />

                {/* =================================
                    FLOATING MENU
                ================================= */}

                <View
                    style={{
                        position: "absolute",

                        left: menuLeft,

                        width: menuWidth,

                        maxHeight: menuMaxHeight,

                        ...verticalPosition,

                        backgroundColor: "#FFFFFF",

                        borderRadius: 8,

                        borderWidth: 1,

                        borderColor: "#CBD9E6",

                        padding: 4,

                        elevation: 7,

                        shadowColor: "#2F416D",

                        shadowOffset: {
                            width: 0,
                            height: 3,
                        },

                        shadowOpacity: 0.13,

                        shadowRadius: 8,
                    }}
                >
                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        keyboardShouldPersistTaps="handled"
                        bounces={false}
                    >
                        {/* ALL PROVIDERS */}

                        <ProviderFilterOption
                            name="Tất cả"
                            count={totalServices}
                            isAll
                            selected={
                                selectedProviderId ===
                                "all"
                            }
                            onPress={() => {
                                onSelect("all");
                            }}
                        />

                        {/* PROVIDERS */}

                        {providers.map(
                            (provider) => (
                                <ProviderFilterOption
                                    key={String(
                                        provider.providerId
                                    )}
                                    name={
                                        provider.providerName
                                    }
                                    count={
                                        provider.services.length
                                    }
                                    selected={
                                        String(
                                            selectedProviderId
                                        ) ===
                                        String(
                                            provider.providerId
                                        )
                                    }
                                    onPress={() => {
                                        onSelect(
                                            provider.providerId
                                        );
                                    }}
                                />
                            )
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}


// =====================================================
// EMPTY STATE
// =====================================================

function EmptyFavorites() {
    return (
        <View
            className="
                flex-1
                items-center
                justify-center
                bg-white
                px-6
                py-20
            "
        >
            <View
                className="
                    mb-4
                    h-16
                    w-16
                    items-center
                    justify-center
                    rounded-full
                    bg-[#F3F6F9]
                "
            >
                <Heart
                    size={28}
                    color="#8AA0B1"
                    strokeWidth={1.5}
                />
            </View>

            <Text
                className="
                    text-center
                    text-[14px]
                    font-semibold
                    text-[#2F416D]
                "
            >
                Chưa có dịch vụ yêu thích
            </Text>

            <Text
                className="
                    mt-2
                    max-w-[270px]
                    text-center
                    text-[12px]
                    leading-5
                    text-[#7890A3]
                "
            >
                Các dịch vụ bạn đã lưu sẽ xuất hiện tại đây.
            </Text>
        </View>
    );
}


// =====================================================
// USER FAVORITES SCREEN
// =====================================================

export default function UserFavoritesScreen({
    navigation,
}: Props) {
    // =================================================
    // AUTHENTICATION
    // =================================================

    const {
        accessToken,
        logout,
    } = useAuth();

    // =================================================
    // NOTIFICATIONS
    // =================================================



    // =================================================
    // FAVORITE STATE
    // =================================================

    const [
        favorites,
        setFavorites,
    ] = useState<FavoriteProvider[]>(
        []
    );

    const [
        selectedProviderId,
        setSelectedProviderId,
    ] = useState<ProviderId>(
        "all"
    );

    const [
        removingIds,
        setRemovingIds,
    ] = useState<number[]>(
        []
    );

    const removingIdsRef =
        useRef(new Set<number>());

    // =================================================
    // LOADING
    // =================================================

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    // =================================================
    // REQUEST LIFECYCLE
    // =================================================

    const mountedRef =
        useRef(true);

    const requestVersionRef =
        useRef(0);

    const loadingRequestRef =
        useRef(false);

    const tokenRef =
        useRef(accessToken);

    tokenRef.current =
        accessToken;

    // =================================================
    // FILTER
    // =================================================

    const [
        providerFilterOpen,
        setProviderFilterOpen,
    ] = useState(false);

    const [
        dropdownPosition,
        setDropdownPosition,
    ] = useState<DropdownPosition | null>(
        null
    );

    const filterButtonRef =
        useRef<View>(null);

    // =================================================
    // TOAST
    // =================================================

    const [
        toast,
        setToast,
    ] = useState<ToastState | null>(
        null
    );

    const toastTimer =
        useRef<
            ReturnType<typeof setTimeout> | null
        >(null);

    // =================================================
    // CLEANUP
    // =================================================

    useEffect(() => {
        mountedRef.current = true;

        return () => {
            mountedRef.current = false;

            requestVersionRef.current += 1;

            loadingRequestRef.current = false;

            if (toastTimer.current) {
                clearTimeout(
                    toastTimer.current
                );
            }
        };
    }, []);

    // =================================================
    // SHOW TOAST
    // =================================================

    const showToast = (
        message: string,
        type: ToastState["type"] = "success"
    ) => {
        if (!mountedRef.current) {
            return;
        }

        if (toastTimer.current) {
            clearTimeout(
                toastTimer.current
            );
        }

        setToast({
            message,
            type,
        });

        toastTimer.current =
            setTimeout(() => {
                if (mountedRef.current) {
                    setToast(null);
                }
            }, 4000);
    };

    // =================================================
    // LOAD FAVORITES
    // =================================================

    const loadFavorites = async (
        isRefresh = false
    ) => {
        if (!accessToken) {
            setFavorites([]);

            setLoading(false);

            setRefreshing(false);

            return;
        }

        if (loadingRequestRef.current) {
            return;
        }

        loadingRequestRef.current = true;

        const requestVersion =
            ++requestVersionRef.current;

        const requestToken =
            accessToken;

        const isCurrentRequest = () =>
            mountedRef.current &&
            requestVersionRef.current ===
                requestVersion &&
            tokenRef.current ===
                requestToken;

        try {
            setError("");

            if (isRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }

            // =========================================
            // KEEP CURRENT FAVORITE API
            // =========================================

            const data =
                await getFavoriteServices();

            if (!isCurrentRequest()) {
                return;
            }

            // =========================================
            // GROUP SERVICES BY PROVIDER
            // =========================================

            const grouped =
                new Map<
                    string,
                    FavoriteProvider
                >();

            const items =
                Array.isArray(data)
                    ? data
                    : [];

            items.forEach(
                (item: any) => {
                    const serviceId =
                        Number(item.serviceId);

                    if (
                        !Number.isSafeInteger(serviceId) ||
                        serviceId <= 0
                    ) {
                        return;
                    }

                    const providerId =
                        item.providerId ??
                        "unknown";

                    const providerKey =
                        String(providerId);

                    if (!grouped.has(providerKey)) {
                        grouped.set(
                            providerKey,
                            {
                                providerId,

                                providerName:
                                    item.providerName ||
                                    "Nhà cung cấp",

                                role:
                                    item.parentCategoryName ||
                                    item.categoryName ||
                                    "Dịch vụ tại nhà",

                                avatar:
                                    buildImageUrl(
                                        item.providerAvatar
                                    ),

                                services: [],
                            }
                        );
                    }

                    const provider =
                        grouped.get(
                            providerKey
                        )!;

                    // Không hiển thị trùng dịch vụ.

                    const alreadyExists =
                        provider.services.some(
                            (service) =>
                                service.id === serviceId
                        );

                    if (alreadyExists) {
                        return;
                    }

                    provider.services.push({
                        id: serviceId,

                        title:
                            item.serviceName ||
                            "Dịch vụ",

                        type:
                            item.categoryName ||
                            "Dịch vụ",

                        minPrice:
                            item.minPrice,

                        packageCount:
                            item.packageCount ??
                            0,

                        desc:
                            item.shortDescription ||
                            "",

                        image:
                            buildImageUrl(
                                item.serviceImageUrl
                            ),
                    });
                }
            );

            // =========================================
            // UPDATE STATE
            // =========================================

            const providers =
                Array.from(
                    grouped.values()
                ).filter(
                    (provider) =>
                        provider.services.length > 0
                );

            setFavorites(providers);
        } catch (error: any) {
            if (!isCurrentRequest()) {
                return;
            }

            console.error(
                "Lỗi tải danh sách yêu thích:",
                error
            );

            const status =
                error?.response?.status;

            if (
                status === 401 ||
                status === 403
            ) {
                await logout();

                return;
            }

            const message =
                "Không thể tải danh sách yêu thích.";

            setError(message);

            showToast(
                message,
                "error"
            );
        } finally {
            if (isCurrentRequest()) {
                loadingRequestRef.current = false;

                setLoading(false);

                setRefreshing(false);
            }
        }
    };

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        requestVersionRef.current += 1;

        loadingRequestRef.current = false;

        removingIdsRef.current.clear();

        setFavorites([]);

        setSelectedProviderId("all");

        setRemovingIds([]);

        setProviderFilterOpen(false);


        setRefreshing(false);

        setError("");

        setToast(null);

        if (toastTimer.current) {
            clearTimeout(
                toastTimer.current
            );
        }

        if (!accessToken) {
            setLoading(false);

            return;
        }

        void loadFavorites();
    }, [accessToken]);

    // =================================================
    // TOTAL SERVICES
    // =================================================

    const totalServicesCount =
        useMemo(
            () =>
                favorites.reduce(
                    (
                        total,
                        provider
                    ) =>
                        total +
                        provider.services.length,
                    0
                ),
            [favorites]
        );

    // =================================================
    // DISPLAY PROVIDERS
    // =================================================

    const displayedProviders =
        useMemo(
            () => {
                if (
                    selectedProviderId ===
                    "all"
                ) {
                    return favorites;
                }

                return favorites.filter(
                    (provider) =>
                        String(
                            provider.providerId
                        ) ===
                        String(
                            selectedProviderId
                        )
                );
            },
            [
                favorites,
                selectedProviderId,
            ]
        );

    // =================================================
    // DISPLAY SERVICE COUNT
    // =================================================

    const displayedServicesCount =
        useMemo(
            () =>
                displayedProviders.reduce(
                    (
                        total,
                        provider
                    ) =>
                        total +
                        provider.services.length,
                    0
                ),
            [displayedProviders]
        );

    // =================================================
    // SELECTED PROVIDER
    // =================================================

    const selectedProvider =
        useMemo(
            () =>
                favorites.find(
                    (provider) =>
                        String(
                            provider.providerId
                        ) ===
                        String(
                            selectedProviderId
                        )
                ),
            [
                favorites,
                selectedProviderId,
            ]
        );

    // =================================================
    // RESET FILTER IF PROVIDER NO LONGER EXISTS
    // =================================================

    useEffect(() => {
        if (
            selectedProviderId !== "all" &&
            !favorites.some(
                (provider) =>
                    String(
                        provider.providerId
                    ) ===
                    String(
                        selectedProviderId
                    )
            )
        ) {
            setSelectedProviderId("all");
        }
    }, [
        favorites,
        selectedProviderId,
    ]);

    // =================================================
    // OPEN PROVIDER FILTER
    // =================================================

    const handleOpenProviderFilter =
        () => {
            if (
                loading ||
                favorites.length === 0
            ) {
                return;
            }

            if (providerFilterOpen) {
                setProviderFilterOpen(false);

                return;
            }

            filterButtonRef.current?.measureInWindow(
                (
                    x,
                    y,
                    width,
                    height
                ) => {
                    if (
                        width <= 0 ||
                        height <= 0 ||
                        !mountedRef.current
                    ) {
                        return;
                    }

                    setDropdownPosition({
                        x,
                        y,
                        width,
                        height,
                    });

                    setProviderFilterOpen(true);
                }
            );
        };

    // =================================================
    // SELECT PROVIDER
    // =================================================

    const handleSelectProvider = (
        providerId: ProviderId
    ) => {
        setSelectedProviderId(
            providerId
        );

        setProviderFilterOpen(false);
    };

    // =================================================
    // REMOVE FAVORITE SERVICE
    // =================================================

    const handleRemoveService = (
        service: FavoriteService
    ) => {
        if (
            !accessToken ||
            removingIdsRef.current.has(
                service.id
            )
        ) {
            return;
        }

        const requestToken =
            accessToken;

        Alert.alert(
            "Bỏ yêu thích",

            `Bạn có muốn xóa "${service.title}" khỏi danh sách yêu thích?`,

            [
                {
                    text: "Hủy",

                    style: "cancel",
                },

                {
                    text: "Xóa",

                    style: "destructive",

                    onPress: async () => {
                        if (
                            tokenRef.current !==
                                requestToken ||
                            removingIdsRef.current.has(
                                service.id
                            )
                        ) {
                            return;
                        }

                        removingIdsRef.current.add(
                            service.id
                        );

                        setRemovingIds(
                            (previous) => [
                                ...previous,
                                service.id,
                            ]
                        );

                        try {
                            // =========================
                            // KEEP CURRENT FAVORITE API
                            // =========================

                            await removeFavoriteService(
                                service.id
                            );

                            if (
                                !mountedRef.current ||
                                tokenRef.current !==
                                    requestToken
                            ) {
                                return;
                            }

                            // =========================
                            // UPDATE LOCAL STATE
                            // =========================
                            //
                            // Không gọi lại API danh sách.
                            //
                            // Xóa dịch vụ vừa bỏ yêu thích.
                            //
                            // Nếu cửa hàng không còn dịch
                            // vụ thì tự động xóa nhóm.
                            // =========================

                            setFavorites(
                                (previous) =>
                                    previous
                                        .map(
                                            (provider) => ({
                                                ...provider,

                                                services:
                                                    provider.services.filter(
                                                        (item) =>
                                                            item.id !==
                                                            service.id
                                                    ),
                                            })
                                        )
                                        .filter(
                                            (provider) =>
                                                provider.services.length >
                                                0
                                        )
                            );

                            showToast(
                                "Đã xóa dịch vụ khỏi danh sách yêu thích."
                            );
                        } catch (error) {
                            if (
                                !mountedRef.current ||
                                tokenRef.current !==
                                    requestToken
                            ) {
                                return;
                            }

                            console.error(
                                "Lỗi xóa dịch vụ yêu thích:",
                                error
                            );

                            showToast(
                                "Không thể xóa dịch vụ.",
                                "error"
                            );
                        } finally {
                            if (
                                mountedRef.current &&
                                tokenRef.current ===
                                    requestToken
                            ) {
                                removingIdsRef.current.delete(
                                    service.id
                                );

                                setRemovingIds(
                                    (previous) =>
                                        previous.filter(
                                            (id) =>
                                                id !==
                                                service.id
                                        )
                                );
                            }
                        }
                    },
                },
            ]
        );
    };

    // =================================================
    // OPEN SERVICE DETAIL
    // =================================================

    const handleOpenService = (
        service: FavoriteService
    ) => {
        setProviderFilterOpen(false);

        navigation.navigate(
            "UserServiceDetail",
            {
                serviceId:
                    Number(service.id),
            }
        );
    };

    // =================================================
    // BACK
    // =================================================

    const handleBack = () => {
        setProviderFilterOpen(false);

        if (navigation.canGoBack()) {
            navigation.goBack();
        } else {
            navigation.navigate("UserTabs");
        }
    };
    // =================================================
    // FAVORITE HEADER ACTION
    // =================================================

    const handleFavoritePress = () => {
        /*
         * Đang ở màn hình yêu thích.
         * Không cần điều hướng lại.
         */
    };

    // =================================================
    // NOTIFICATION HEADER ACTION
    // =================================================



    // =================================================
    // REFRESH
    // =================================================

    const handleRefresh = () => {
        if (
            loading ||
            refreshing ||
            removingIds.length > 0
        ) {
            return;
        }

        setProviderFilterOpen(false);

        void loadFavorites(true);
    };

    // =================================================
    // RENDER
    // =================================================

    return (
        <UserLayout
            backgroundColor={BACKGROUND}
            keyboardAvoiding={false}
        >
            <View
                className="
                    flex-1
                    bg-[#F1F4F7]
                "
            >
                {/* =====================================
                    COMMON HEADER
                ===================================== */}

                <UserScreenHeader
                    title="Dịch vụ yêu thích"
                    onBack={handleBack}
                    favoriteActive
                    onFavoritePress={
                        handleFavoritePress
                    }
                />

                {/* =====================================
                    LOADING
                ===================================== */}

                {loading ? (
                    <FavoritesSkeleton />
                ) : (
                    <>
                        {/* =============================
                            FILTER BAR
                        ============================= */}

                        <View
                            className="
                                flex-row
                                items-center
                                justify-between
                                gap-3
                                border-b
                                border-[#E5EAF0]
                                bg-[#F8FAFC]
                                px-3
                                py-2
                            "
                        >
                            {/* SERVICE COUNT */}

                            <Text
                                numberOfLines={1}
                                className="
                                    shrink-0
                                    text-[13px]
                                    font-semibold
                                    text-[#2F416D]
                                "
                            >
                                {displayedServicesCount} dịch vụ
                            </Text>

                            {/* FILTER BUTTON */}

                            <View
                                ref={filterButtonRef}
                                collapsable={false}
                                style={{
                                    maxWidth: "66%",
                                }}
                            >
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Lọc theo nhà cung cấp"
                                    accessibilityState={{
                                        expanded:
                                            providerFilterOpen,

                                        disabled:
                                            favorites.length === 0,
                                    }}
                                    disabled={
                                        favorites.length === 0
                                    }
                                    onPress={
                                        handleOpenProviderFilter
                                    }
                                    className={`
                                        min-h-[33px]
                                        flex-row
                                        items-center
                                        gap-2
                                        rounded-md
                                        border
                                        px-2.5
                                        py-1.5
                                        ${
                                            providerFilterOpen
                                                ? "border-[#CBD9E6] bg-[#EDF2F6]"
                                                : "border-[#CBD9E6] bg-white"
                                        }
                                    `}
                                    style={{
                                        opacity:
                                            favorites.length === 0
                                                ? 0.5
                                                : 1,
                                    }}
                                >
                                    <ListFilter
                                        size={15}
                                        color={TEAL}
                                        strokeWidth={1.8}
                                    />

                                    <Text
                                        numberOfLines={1}
                                        className="
                                            shrink
                                            text-[12px]
                                            font-medium
                                            text-[#2F416D]
                                        "
                                    >
                                        {selectedProviderId ===
                                        "all"
                                            ? "Tất cả"
                                            : selectedProvider
                                                ?.providerName ||
                                            "Nhà cung cấp"}
                                    </Text>

                                    {providerFilterOpen ? (
                                        <ChevronUp
                                            size={13}
                                            color={TEAL}
                                        />
                                    ) : (
                                        <ChevronDown
                                            size={13}
                                            color={TEAL}
                                        />
                                    )}
                                </Pressable>
                            </View>
                        </View>

                        {/* =============================
                            FAVORITE CONTENT
                        ============================= */}

                        <ScrollView
                            className="flex-1"
                            showsVerticalScrollIndicator={
                                false
                            }
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{
                                flexGrow: 1,
                                paddingBottom: 24,
                            }}
                            refreshControl={
                                <RefreshControl
                                    refreshing={refreshing}
                                    onRefresh={handleRefresh}
                                    tintColor={NAVY}
                                    colors={[NAVY]}
                                />
                            }
                        >
                            {/* =========================
                                LOAD ERROR
                            ========================= */}

                            {!!error && (
                                <View
                                    className="
                                        mx-3
                                        my-3
                                        rounded-lg
                                        border
                                        border-red-100
                                        bg-red-50
                                        p-3
                                    "
                                >
                                    <View className="flex-row items-center gap-2">
                                        <AlertCircle
                                            size={17}
                                            color="#EF4444"
                                        />

                                        <Text
                                            className="
                                                flex-1
                                                text-[12px]
                                                text-red-600
                                            "
                                        >
                                            {error}
                                        </Text>
                                    </View>

                                    <Pressable
                                        onPress={
                                            handleRefresh
                                        }
                                        className="
                                            mt-2
                                            self-start
                                            py-1
                                        "
                                    >
                                        <Text
                                            className="
                                                text-[12px]
                                                font-medium
                                                text-red-600
                                                underline
                                            "
                                        >
                                            Thử lại
                                        </Text>
                                    </Pressable>
                                </View>
                            )}

                            {/* =========================
                                PROVIDER GROUPS
                            ========================= */}

                            {displayedProviders.length > 0 ? (
                                displayedProviders.map(
                                    (
                                        provider,
                                        providerIndex
                                    ) => (
                                        <View
                                            key={String(
                                                provider.providerId
                                            )}
                                            className="bg-white"
                                            style={{
                                                marginBottom:
                                                    providerIndex <
                                                    displayedProviders.length -
                                                    1
                                                        ? 6
                                                        : 0,
                                            }}
                                        >
                                            {/* =================
                                                PROVIDER HEADER
                                            ================= */}

                                            <ProviderHeader
                                                provider={provider}
                                            />

                                            {/* =================
                                                SERVICE ROWS
                                            ================= */}

                                            {provider.services.map(
                                                (
                                                    service,
                                                    serviceIndex
                                                ) => (
                                                    <FavoriteServiceRow
                                                        key={
                                                            service.id
                                                        }
                                                        service={
                                                            service
                                                        }
                                                        removing={
                                                            removingIds.includes(
                                                                service.id
                                                            )
                                                        }
                                                        showDivider={
                                                            serviceIndex > 0
                                                        }
                                                        onRemove={() => {
                                                            handleRemoveService(
                                                                service
                                                            );
                                                        }}
                                                        onOpen={() => {
                                                            handleOpenService(
                                                                service
                                                            );
                                                        }}
                                                    />
                                                )
                                            )}
                                        </View>
                                    )
                                )
                            ) : (
                                !error && (
                                    <EmptyFavorites />
                                )
                            )}
                        </ScrollView>
                    </>
                )}

                {/* =====================================
                    FLOATING FILTER DROPDOWN
                ===================================== */}

                <ProviderFilterDropdown
                    visible={providerFilterOpen}
                    position={dropdownPosition}
                    providers={favorites}
                    selectedProviderId={
                        selectedProviderId
                    }
                    totalServices={
                        totalServicesCount
                    }
                    onSelect={
                        handleSelectProvider
                    }
                    onClose={() => {
                        setProviderFilterOpen(false);
                    }}
                />

                {/* =====================================
                    TOAST
                ===================================== */}

                {!!toast && (
                    <View
                        className="
                            absolute
                            left-3
                            right-3
                            top-16
                            z-50
                            flex-row
                            items-center
                            gap-2
                            rounded-lg
                            bg-[#2F416D]
                            px-3
                            py-3
                        "
                        style={{
                            elevation: 8,
                        }}
                    >
                        {toast.type === "success" ? (
                            <CheckCircle2
                                size={18}
                                color="#34D399"
                            />
                        ) : (
                            <AlertCircle
                                size={18}
                                color="#FCA5A5"
                            />
                        )}

                        <Text
                            className="
                                flex-1
                                text-[12px]
                                font-medium
                                leading-[17px]
                                text-white
                            "
                        >
                            {toast.message}
                        </Text>

                        <Pressable
                            accessibilityLabel="Đóng thông báo"
                            onPress={() => {
                                setToast(null);
                            }}
                            hitSlop={8}
                        >
                            <X
                                size={16}
                                color="#CBD9E6"
                            />
                        </Pressable>
                    </View>
                )}

                {/* =====================================
                    NOTIFICATION MODAL
                ===================================== */}
            </View>
        </UserLayout>
    );
}