import {
    apiDate,
} from "../../utils/dateTime";

import { ArrowLeft, ChevronDown, ChevronRight, ChevronUp, Heart, Search, MessageCircle, Star, Tag, Check, X, BadgeCheck, MapPin, SlidersHorizontal, Image as ImageIcon, } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View, StyleSheet, useWindowDimensions, } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getStoreCategoriesByProvider, getStoreServicesByCategory } from "../../api/StoreApi";
import { getPublicProviderProfile } from "../../api/ProviderApi";
import { addFavoriteService, getFavoriteServices, removeFavoriteService } from "../../api/FavoriteApi";
import { getPublicProviderCompletedCount } from "../../api/BookingApi";
import { useIsFocused } from "@react-navigation/native";
import * as ChatApi from "../../api/ChatApi";
import { useAuth } from "../../hooks/useAuth";
import NotificationBellButton from "../../components/user/header/NotificationBellButton";
import UserLayout from "../../layouts/UserLayout";
import type { UserStackParamList } from "../../navigation/types";
import { API_BASE_URL } from "../../api/apiClient";

const NAVY = "#2F416D";

const TEAL = "#587C8D";

const RED = "#E12D43";

const BG = "#F1F4F7";

const LINE = "#E5EAF0";

const API = API_BASE_URL;

const PAGE_SIZE = 8;

const DEFAULT_COVER = require(
    "../../assets/images/ocean-background-default.png"
);

type Props = NativeStackScreenProps<UserStackParamList, "UserProviderStore">;

type Service = Record<string, any>;

type Group = {
    key: string;
    name: string;
    services: Service[];
    children: {
        id: string;
        name: string;
        services: Service[];
    }[];
};

type Tab = "home" | "catalog" | "offers";

type Sort = "popular" | "newest" | "low" | "high";

type Anchor = {
    x: number;
    y: number;
    width: number;
    height: number;
};

const sorts: {
    id: Sort;
    name: string;
}[] = [
    {
        id: "popular", name: "Phổ biến"
    },
    {
        id: "newest", name: "Mới nhất"
    },
    {
        id: "low", name: "Giá thấp đến cao"
    },
    {
        id: "high", name: "Giá cao đến thấp"
    },
];

const array = (v: any): any[] => Array.isArray(v) ? v : Array.isArray(v?.data) ? v.data : [];

const validId = (v: unknown) => Number.isSafeInteger(Number(v)) && Number(v) > 0;

const norm = (v: any) => String(v ?? "").trim().toLocaleLowerCase("vi-VN");

const number = (v: any) => Number(v ?? 0).toLocaleString("vi-VN");

const bookings = (s: Service) => Number(s.bookingCount ?? s.booked ?? 0) || 0;

const active = (s: Service) => s.isActive !== false;

const unique = (items: Service[]) => Array.from(new Map(items.filter(s => validId(s?.serviceId)).map(s => [String(s.serviceId), s])).values());

// Asset URLs use the shared Gateway; only known local upload URLs are rebased.
function url(value: unknown): string {
    if (typeof value !== "string" || !value.trim())
        return "";
    const raw = value.trim();
    const upload = raw.match(/^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(\/uploads\/.*)$/i);
    if (upload)
        return `${API}${upload[1]}`;
    if (/^(https?:|file:|content:|data:)/i.test(raw))
        return raw;
    if (raw.startsWith("//"))
        return `${API.startsWith("https:") ? "https:" : "http:"}${raw}`;
    return `${API}/${raw.replace(/^\/+/, "")}`;
}

function resolveCoverUrl(value: unknown): string {
    return url(value);
}

function StoreCover({ value, }: {
    value: unknown;
}) {
    const uri = resolveCoverUrl(value);
    const [failed, setFailed] = useState(false);
    useEffect(() => {
        setFailed(false);
    }, [uri]);
    return (<View style={styles.cover}>
        <Image
            source={uri && !failed
            ? {
                uri
            }
            : DEFAULT_COVER}
            style={styles.coverImage}
            resizeMode="cover"
            accessibilityLabel="Ảnh bìa cửa hàng"
            onError={() => {
            if (uri && !failed) {
                setFailed(true);
            }
        }}
        />
    </View>);
}

function price(s: Service) {
    const base = s.originalMinPrice ?? s.minPrice ?? s.basePrice;
    const raw = s.discountedMinPrice;
    const original = Number(base);
    const discounted = Number(raw);
    const sale = s.hasDiscount === true && base != null && raw != null &&
        Number.isFinite(original) && Number.isFinite(discounted) && original > 0 && discounted >= 0 && discounted < original;
    const value = sale ? discounted : base != null ? original : raw != null ? discounted : NaN;
    return {
        known: Number.isFinite(value) && value >= 0, value, original, sale,
        percent: sale ? Math.round((original - discounted) / original * 100) : 0
    };
}

function multiple(s: Service) {
    const n = s.packageCount ?? s.packagesCount ?? s.totalPackages ?? s.packageTotal;
    if (n != null && n !== "" && Number.isFinite(Number(n)))
        return Number(n) > 1;
    const packages = s.packages ?? s.servicePackages;
    if (Array.isArray(packages))
        return packages.length > 1;
    const min = Number(s.minPrice ?? s.originalMinPrice);
    const max = Number(s.maxPrice ?? s.originalMaxPrice);
    return Number.isFinite(min) && Number.isFinite(max) && max > min;
}

function rating(v: any) {
    return v != null && Number.isFinite(Number(v)) ? Number(v).toFixed(1) : "—";
}

function statusOf(s: any) {
    const status = String(s?.status ?? s?.accountStatus ?? "").toUpperCase();
    if (status === "SUSPENDED")
        return ["Tạm ngưng", "#B45309"];
    if (status === "INACTIVE")
        return ["Chưa hoạt động", TEAL];
    if (s?.isOpen === false)
        return ["Đang đóng cửa", "#B45309"];
    if (s?.isOpen === true)
        return ["Đang hoạt động", "#15803D"];
    return ["Chưa cập nhật trạng thái", TEAL];
}

function Photo({ uri, style, avatar = false }: {
    uri: string;
    style: any;
    avatar?: boolean;
}) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    return <View style={[styles.photo, style]}>
        {uri && !failed ? <Image
            source={{
            uri
        }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => setFailed(true)}
        />
            : <ImageIcon
            size={avatar ? 24 : 28}
            color={TEAL}
        />}
    </View>;
}

function Price({ service }: {
    service: Service;
}) {
    const p = price(service);
    return <View style={styles.priceRow}>
        <Text style={p.known ? styles.price : styles.muted}>
            {p.known ? `${multiple(service) ? "Từ " : ""}${number(p.value)}đ` : "Liên hệ báo giá"}
        </Text>
        {p.sale && <Text style={styles.old}>{number(p.original)}đ</Text>}
    </View>;
}

function Stats({ service }: {
    service: Service;
}) {
    const r = service.ratingAvg ?? service.rating;
    const n = service.ratingCount ?? service.reviewCount;
    const b = service.bookingCount ?? service.booked;
    return <View style={styles.stats}>
        {r != null && Number.isFinite(Number(r)) && <View style={styles.inline}>
            <Star
                size={11}
                color="#F5B301"
                fill="#F5B301"
            />
            <Text style={styles.muted}>
                {rating(r)}
                {n != null ? ` (${number(n)})` : ""}
            </Text>
        </View>}
        {b != null && <Text style={styles.muted}>{number(b)} lượt đặt</Text>}
    </View>;
}

function ServiceCard({ service, liked, busy, open, toggle, promotion = false }: {
    service: Service;
    liked: boolean;
    busy: boolean;
    open: () => void;
    toggle: () => void;
    promotion?: boolean;
}) {
    const p = price(service);
    return <View style={[styles.card, promotion && styles.promotion]}>
        <Pressable
            onPress={open}
            style={promotion ? styles.promoImage : undefined}
        >
            <Photo
                uri={url(service.imageUrl)}
                style={promotion ? styles.promoPhoto : styles.cardPhoto}
            />
            {p.sale && <View style={styles.discount}>
                <Text style={styles.discountText}>-{p.percent}%</Text>
            </View>}
        </Pressable>
        <View style={[styles.cardBody, promotion && {
            flex: 1, padding: 0
        }]}>
            <Pressable onPress={open}>
                <Text
                    numberOfLines={2}
                    style={[styles.cardName, !promotion && {
            minHeight: 36
        }]}
                >
                    {service.name || "Dịch vụ"}
                </Text>
                <Price service={service}/>
            </Pressable>
            <View style={styles.cardBottom}>
                <View style={{
        flex: 1
    }}>
                    <Stats service={service}/>
                    {service.durationMinutes != null && <Text style={styles.muted}>{service.durationMinutes} phút</Text>}
                </View>
                <Pressable
                    onPress={toggle}
                    disabled={busy}
                    hitSlop={5}
                    accessibilityLabel={liked ? "Bỏ yêu thích" : "Yêu thích"}
                >
                    <Heart
                        size={19}
                        color={liked ? RED : TEAL}
                        fill={liked ? RED : "none"}
                    />
                </Pressable>
            </View>
        </View>
    </View>;
}

// Dropdown nổi trong cùng hệ tọa độ của màn hình, không thay đổi layout.
function FloatingMenu({ anchor, close, children, menuWidth = 270 }: {
    anchor: Anchor | null;
    close: () => void;
    children: React.ReactNode;
    menuWidth?: number;
}) {
    const { width, height } = useWindowDimensions();
    if (!anchor)
        return null;
    const w = Math.min(menuWidth, width - 24);
    const below = height - anchor.y - anchor.height - 12;
    const above = anchor.y - 12;
    const up = below < 180 && above > below;
    return <View style={styles.overlay}>
        <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessibilityLabel="Đóng bộ lọc"
        />
        <View style={[styles.menu, {
                width: w, left: Math.max(12, Math.min(anchor.x + anchor.width - w, width - w - 12)),
                maxHeight: Math.max(48, Math.min(320, up ? above : below)),
                ...(up ? {
                    bottom: height - anchor.y + 4
                } : {
                    top: anchor.y + anchor.height + 4
                }),
            }]}>
            <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
            >
                {children}
            </ScrollView>
        </View>
    </View>;
}

function MenuRow({ label, count, selected, child, onPress, expanded, onExpand }: {
    label: string;
    count?: number;
    selected: boolean;
    child?: boolean;
    onPress: () => void;
    expanded?: boolean;
    onExpand?: () => void;
}) {
    return <View style={[styles.menuRow, selected && styles.selectedRow, child && {
            marginLeft: 16
        }]}>
        <Pressable
            onPress={onPress}
            style={styles.menuMain}
            accessibilityState={{
        selected
    }}
        >
            <Text
                style={[styles.menuLabel, child && styles.childLabel, selected && {
            fontWeight: "600", color: NAVY
        }]}
                numberOfLines={2}
            >
                {label}
            </Text>
            {count != null && <Text style={styles.count}>
                {count}
            </Text>}
            <View style={{
        width: 16
    }}>
                {selected && <Check
                    size={15}
                    color={NAVY}
                />}
            </View>
        </Pressable>
        {onExpand && <Pressable
            onPress={onExpand}
            style={styles.expand}
            accessibilityLabel={expanded ? "Thu gọn danh mục" : "Mở danh mục con"}
        >
            {expanded ? <ChevronUp
                size={14}
                color={TEAL}
            /> : <ChevronDown
                size={14}
                color={TEAL}
            />}
        </Pressable>}
    </View>;
}

function Skeleton() {
    return <View style={{
        flex: 1, backgroundColor: BG
    }}>
        <View style={{
        height: 140, backgroundColor: "#DCE5EF"
    }}/>
        <View style={[styles.profile, {
            height: 100, backgroundColor: "#E5EAF0"
        }]}/>
        <View style={styles.grid}>
            {[1, 2, 3, 4].map(i => <View
                key={i}
                style={[styles.card, {
            width: "49%", height: 205, backgroundColor: "#E2E8F0"
        }]}
            />)}
        </View>
    </View>;
}

export default function UserProviderStoreScreen({ navigation, route }: Props) {
    const { profileId } = route.params;
    const auth = useAuth();
    const focused = useIsFocused();
    const sessionRef = useRef(auth.accessToken);
    sessionRef.current = auth.accessToken;
    const profileRef = useRef(profileId);
    profileRef.current = profileId;
    const chatLock = useRef(false);
    const favoriteRevision = useRef(0);
    const [store, setStore] = useState<any>(null);
    const [groups, setGroups] = useState<Group[]>([]);
    const [all, setAll] = useState<Service[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [tab, setTab] = useState<Tab>("home");
    const [group, setGroup] = useState("");
    const [child, setChild] = useState("");
    const [expanded, setExpanded] = useState<string[]>([]);
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState<Sort>("popular");
    const [saleOnly, setSaleOnly] = useState(false);
    const [bestOnly, setBestOnly] = useState(false);
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
    const [favoriteReady, setFavoriteReady] = useState(false);
    const [favoriteRetry, setFavoriteRetry] = useState(0);
    const [favoriteError, setFavoriteError] = useState("");
    const favoriteSession = useRef(auth.accessToken);
    const [pending, setPending] = useState<Set<string>>(new Set());
    const pendingRef = useRef(new Set<string>());
    const [info, setInfo] = useState(false);
    const [chatBusy, setChatBusy] = useState(false);
    const [completed, setCompleted] = useState<number | null>(null);
    const [completedError, setCompletedError] = useState("");
    const [completedRetry, setCompletedRetry] = useState(0);
    const [menu, setMenu] = useState<"category" | "sort" | null>(null);
    const [anchor, setAnchor] = useState<Anchor | null>(null);
    const root = useRef<View>(null);
    const categoryRef = useRef<View>(null);
    const sortRef = useRef<View>(null);
    const { width } = useWindowDimensions();
    const cardWidth = (width - 24) / 2;
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        setStore(null);
        setAll([]);
        setGroups([]);
        setTab("home");
        setGroup("");
        setChild("");
        setSearch("");
        setSort("popular");
        setSaleOnly(false);
        setBestOnly(false);
        setInfo(false);
        setMenu(null);
        setExpanded([]);
        (async () => {
            try {
                if (!validId(profileId))
                    throw new Error("Mã cửa hàng không hợp lệ.");
                const [profile, categories] = await Promise.all([
                    getPublicProviderProfile(Number(profileId)),
                    getStoreCategoriesByProvider(Number(profileId)),
                ]);
                const categoryList = array(categories).filter(c => validId(c?.categoryId));
                const results: {
                    category: any;
                    services: Service[];
                }[] = [];
                // Keep the Web endpoints, but bound simultaneous requests.
                for (let index = 0; index < categoryList.length; index += 5) {
                    if (cancelled)
                        return;
                    const batch = await Promise.all(categoryList.slice(index, index + 5).map(async (c) => ({
                        category: c,
                        services: array(await getStoreServicesByCategory(Number(c.categoryId)))
                            .filter(s => validId(s?.serviceId) && String(s.providerId) === String(profileId)),
                    })));
                    results.push(...batch);
                }
                if (cancelled)
                    return;
                const map = new Map<string, Group>();
                results.forEach(({ category: c, services }) => {
                    const name = c.parentCategoryName || c.parentName || services[0]?.parentCategoryName || c.name || "Dịch vụ khác";
                    const key = norm(name);
                    const item = map.get(key) ?? {
                        key, name, children: [], services: []
                    };
                    item.children.push({
                        id: String(c.categoryId), name: c.name || name, services
                    });
                    item.services = unique([...item.services, ...services]);
                    map.set(key, item);
                });
                setGroups(Array.from(map.values()).sort((a, b) => b.services.filter(active).reduce((n, s) => n + bookings(s), 0) - a.services.filter(active).reduce((n, s) => n + bookings(s), 0)));
                setAll(unique(results.flatMap(r => r.services)));
                const providerData = profile?.data?.profileId != null ? profile.data : profile;
                if (!providerData || Number(providerData.profileId) !== Number(profileId)) {
                    throw new Error("Không tìm thấy hồ sơ cửa hàng.");
                }
                setStore(providerData);
            }
            catch (e) {
                if (!cancelled)
                    setError("Không thể tải thông tin cửa hàng.");
            }
            finally {
                if (!cancelled)
                    setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [profileId, retry]);
    useEffect(() => {
        let cancelled = false;
        const token = auth.accessToken;
        if (favoriteSession.current !== token) {
            favoriteSession.current = token;
            setFavoriteIds(new Set());
            pendingRef.current.clear();
            setPending(new Set());
            favoriteRevision.current++;
        }
        setFavoriteReady(false);
        setFavoriteError("");
        if (token && focused && pending.size === 0) {
            const revision = favoriteRevision.current;
            getFavoriteServices().then(data => {
                if (!cancelled && sessionRef.current === token && revision === favoriteRevision.current) {
                    setFavoriteIds(new Set(array(data).map(s => String(s.serviceId))));
                    setFavoriteReady(true);
                }
            }).catch(() => {
                if (!cancelled && sessionRef.current === token)
                    setFavoriteError("Không tải được trạng thái yêu thích.");
            });
        }
        return () => {
            cancelled = true;
        };
    }, [auth.accessToken, focused, favoriteRetry, pending.size]);
    useEffect(() => {
        if (!info)
            return;
        let cancelled = false;
        setCompleted(null);
        setCompletedError("");
        getPublicProviderCompletedCount(Number(store?.profileId ?? profileId)).then(data => {
            const raw = data?.completedBookingCount ?? data?.data?.completedBookingCount;
            if (cancelled)
                return;
            if (raw != null && Number.isSafeInteger(Number(raw)) && Number(raw) >= 0)
                setCompleted(Number(raw));
            else
                setCompletedError("Dữ liệu thống kê không hợp lệ.");
        }).catch(() => {
            if (!cancelled)
                setCompletedError("Không tải được số đơn hoàn thành.");
        });
        return () => {
            cancelled = true;
        };
    }, [info, profileId, store?.profileId, completedRetry]);
    const available = useMemo(() => all.filter(active), [all]);
    const offers = useMemo(() => available.filter(s => price(s).sale).sort((a, b) => bookings(b) - bookings(a)), [available]);
    const bestSelling = useMemo(() => available.filter(s => !price(s).sale && bookings(s) > 0), [available]);
    const bestIds = useMemo(() => new Set(bestSelling.map(s => String(s.serviceId))), [bestSelling]);
    const selectedGroup = groups.find(g => g.key === group);
    const selectedChild = selectedGroup?.children.find(c => c.id === child);
    const displayed = useMemo(() => {
        let list = tab === "offers" ? offers : tab === "catalog" && group ? (child ? selectedChild?.services ?? [] : selectedGroup?.services ?? []) : available;
        list = list.filter(active).filter(s => (!saleOnly || price(s).sale) && (!bestOnly || bestIds.has(String(s.serviceId))) && norm(`${s.name ?? ""} ${s.description ?? ""}`).includes(norm(search)));
        return [...list].sort((a, b) => {
            if (sort === "newest")
                return (apiDate(b.createdAt ?? b.createdDate ?? 0).getTime() || 0) - (apiDate(a.createdAt ?? a.createdDate ?? 0).getTime() || 0) || Number(b.serviceId) - Number(a.serviceId);
            if (sort === "low" || sort === "high") {
                const x = price(a), y = price(b);
                if (!x.known || !y.known)
                    return Number(y.known) - Number(x.known);
                return sort === "low" ? x.value - y.value : y.value - x.value;
            }
            return bookings(b) - bookings(a);
        });
    }, [tab, group, child, selectedGroup, selectedChild, available, offers, saleOnly, bestOnly, bestIds, search, sort]);
    useEffect(() => {
        setLimit(PAGE_SIZE);
    }, [tab, group, child, search, sort, saleOnly, bestOnly]);
    function changeTab(next: Tab) {
        setTab(next);
        setGroup("");
        setChild("");
        setSearch("");
        setSaleOnly(false);
        setBestOnly(false);
        setSort("popular");
        setMenu(null);
    }
    function selectCategory(key = "", id = "") {
        setGroup(key);
        setChild(id);
        setTab("catalog");
        setBestOnly(false);
        setMenu(null);
    }
    function openMenu(type: "category" | "sort") {
        const target = type === "category" ? categoryRef.current : sortRef.current;
        root.current?.measureInWindow((rx, ry) => {
            target?.measureInWindow((x, y, w, h) => {
                setAnchor({
                    x: x - rx, y: y - ry, width: w, height: h
                });
                setMenu(type);
            });
        });
    }
    async function toggle(s: Service) {
        const id = String(s.serviceId);
        if (!auth.accessToken) {
            Alert.alert("Yêu cầu đăng nhập", "Vui lòng đăng nhập để lưu dịch vụ.");
            return;
        }
        if (!favoriteReady || !validId(id) || pendingRef.current.size > 0)
            return;
        const token = auth.accessToken;
        favoriteRevision.current++;
        pendingRef.current.add(id);
        setPending(new Set(pendingRef.current));
        try {
            const liked = favoriteIds.has(id);
            if (liked)
                await removeFavoriteService(Number(id));
            else
                await addFavoriteService(Number(id));
            if (sessionRef.current !== token)
                return;
            setFavoriteIds(old => {
                const next = new Set(old);
                if (liked)
                    next.delete(id);
                else
                    next.add(id);
                return next;
            });
        }
        catch {
            if (sessionRef.current === token)
                Alert.alert("Thông báo", "Không thể cập nhật yêu thích.");
        }
        finally {
            if (sessionRef.current === token) {
                pendingRef.current.delete(id);
                setPending(new Set(pendingRef.current));
            }
        }
    }
    async function chat() {
        if (chatLock.current)
            return;
        const customerId = auth.user?.authId;
        const token = auth.accessToken;
        const currentProfile = profileId;
        if (!token || !validId(customerId) || !validId(currentProfile)) {
            Alert.alert("Thông báo", "Không xác định được tài khoản khách hàng hoặc cửa hàng.");
            return;
        }
        chatLock.current = true;
        setChatBusy(true);
        try {
            const response = await ChatApi.createStoreCustomerRoom({
                providerId: Number(currentProfile),
                customerId: Number(customerId),
            });
            const roomId = Number(response?.data?.roomId ?? response?.data?.id);
            if (!validId(roomId))
                throw new Error("Missing roomId");
            if (sessionRef.current !== token || profileRef.current !== currentProfile)
                return;
            setInfo(false);
            navigation.navigate("UserTabs", {
                screen: "UserMessages", params: {
                    openedRoomId: roomId
                }
            });
        }
        catch {
            if (sessionRef.current === token)
                Alert.alert("Thông báo", "Không thể mở trò chuyện với cửa hàng.");
        }
        finally {
            chatLock.current = false;
            setChatBusy(false);
        }
    }
    const renderCard = (s: Service, promotion = false) => <ServiceCard
        service={s}
        promotion={promotion}
        liked={favoriteIds.has(String(s.serviceId))}
        busy={!!auth.accessToken && (!favoriteReady || pending.size > 0)}
        toggle={() => void toggle(s)}
        open={() => navigation.navigate("UserServiceDetail", {
        serviceId: Number(s.serviceId)
    })}
    />;
    const [status, statusColor] = statusOf(store);
    const organization = String(store?.providerType ?? store?.type ?? "").toUpperCase() === "ORGANIZATION";
    const individual = String(store?.providerType ?? store?.type ?? "").toUpperCase() === "INDIVIDUAL";
    const address = [store?.fullAddress, store?.businessAddress, store?.address, store?.providerAddress?.fullAddress].find(v => typeof v === "string" && v.trim()) || [store?.addressDetail ?? store?.providerAddress?.addressDetail, store?.communeName ?? store?.wardName ?? store?.providerAddress?.communeName, store?.provinceName ?? store?.cityName ?? store?.providerAddress?.provinceName].filter(v => typeof v === "string" && v.trim()).join(", ");
    const approval = [store?.approvalStatus, store?.verificationStatus].map(v => String(v ?? "").toUpperCase());
    const approved = store?.isApproved === true || store?.approved === true || approval.includes("APPROVED");
    const unapproved = store?.isApproved === false || store?.approved === false || approval.some(v => ["PENDING", "REJECTED", "SUSPENDED"].includes(v));
    // Public store is already approved in the Web flow; explicit contradictory flags take priority.
    const showApproved = !unapproved && (approved || !!store);
    const providerTypeLabel = organization ? "Nhà cung cấp tổ chức" : individual ? "Nhà cung cấp cá nhân" : "Chưa cập nhật loại nhà cung cấp";
    return <UserLayout
        backgroundColor={BG}
        keyboardAvoiding={false}
    >
        <View
            ref={root}
            collapsable={false}
            style={styles.root}
        >
            <View style={styles.header}>
                <Pressable
                    onPress={() => navigation.goBack()}
                    hitSlop={8}
                >
                    <ArrowLeft
                        color={NAVY}
                        size={23}
                    />
                </Pressable>
                <View style={styles.search}>
                    <Search
                        size={17}
                        color={TEAL}
                    />
                    <TextInput
                        style={styles.input}
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Tìm trong cửa hàng"
                        placeholderTextColor="#8797AA"
                    />
                    {!!search && <Pressable onPress={() => setSearch("")}>
                        <X
                            size={16}
                            color={TEAL}
                        />
                    </Pressable>}
                </View>
                <Pressable
                    onPress={() => setInfo(true)}
                    disabled={!store}
                >
                    <SlidersHorizontal
                        size={20}
                        color={NAVY}
                    />
                </Pressable>
                <NotificationBellButton />
            </View>
            {loading ? <Skeleton /> : error || !store ? <View style={styles.empty}>
                <Text style={styles.name}>
                    {error || "Không tìm thấy cửa hàng"}
                </Text>
                <Pressable onPress={() => setRetry(v => v + 1)}>
                    <Text style={styles.link}>Thử lại</Text>
                </Pressable>
            </View> : <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                onScrollBeginDrag={() => setMenu(null)}
                contentContainerStyle={{
            paddingBottom: 24
        }}
            >
                <StoreCover
                    key={String(profileId)}
                    value={store.coverUrl}
                />
                <View style={styles.profile}>
                    <View style={styles.profileRow}>
                        <Pressable onPress={() => setInfo(true)}>
                            <Photo
                                avatar
                                uri={url(store.avatarUrl)}
                                style={styles.avatar}
                            />
                        </Pressable>
                        <Pressable
                            style={{
            flex: 1
        }}
                            onPress={() => setInfo(true)}
                        >
                            <View style={styles.inline}>
                                <Text
                                    style={[styles.name, {
                flexShrink: 1
            }]}
                                    numberOfLines={2}
                                >
                                    {store.shopName || "Cửa hàng"}
                                </Text>
                                <ChevronRight
                                    size={14}
                                    color={TEAL}
                                />
                            </View>
                            <Text style={styles.muted}>
                                {providerTypeLabel}
                            </Text>
                            <Text style={{
            color: statusColor, fontSize: 11, marginTop: 3
        }}>● {status}</Text>
                        </Pressable>
                        <Pressable
                            style={styles.chatButton}
                            disabled={chatBusy}
                            onPress={() => void chat()}
                        >
                            <MessageCircle
                                size={15}
                                color="white"
                            />
                            <Text style={styles.white}>
                                {chatBusy ? "Đang mở..." : "Nhắn tin"}
                            </Text>
                        </Pressable>
                    </View>
                    <View style={styles.metrics}>
                        <View style={styles.inline}>
                            <Star
                                size={13}
                                color="#F5B301"
                                fill="#F5B301"
                            />
                            <Text style={styles.metric}>
                                {rating(store.ratingAvg)}
                            </Text>
                            {store.ratingCount != null && <Text style={styles.muted}>({number(store.ratingCount)} đánh giá)</Text>}
                        </View>
                        <View style={styles.vline}/>
                        <Text style={styles.muted}>{store.bookingCount != null ? number(store.bookingCount) : "—"} lượt đặt</Text>
                        <View style={styles.vline}/>
                        <Text style={styles.muted}>{all.length} dịch vụ</Text>
                    </View>
                </View>
                {!!favoriteError && <Pressable
                    style={{
            padding: 10
        }}
                    onPress={() => setFavoriteRetry(v => v + 1)}
                >
                    <Text style={styles.muted}>{favoriteError} · Thử lại</Text>
                </Pressable>}
                <View style={styles.tabs}>
                    {([{
                id: "home", label: "Trang chủ"
            }, {
                id: "catalog", label: "Dịch vụ"
            }, {
                id: "offers", label: "Ưu đãi"
            }] as const).map(t => <Pressable
                        key={t.id}
                        onPress={() => changeTab(t.id)}
                        style={[styles.tab, tab === t.id && styles.activeTab]}
                    >
                        <Text style={[styles.tabText, tab === t.id && {
                color: NAVY, fontWeight: "700"
            }]}>
                            {t.label}
                        </Text>
                    </Pressable>)}
                </View>
                {tab === "home" && !search.trim() && offers.length > 0 && <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Tag
                            size={17}
                            color={RED}
                        />
                        <Text style={[styles.sectionTitle, {
                    color: RED
                }]}>Ưu đãi nổi bật</Text>
                        <Pressable
                            onPress={() => changeTab("offers")}
                            style={styles.inline}
                        >
                            <Text style={styles.link}>Xem tất cả</Text>
                            <ChevronRight
                                size={13}
                                color={TEAL}
                            />
                        </Pressable>
                    </View>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={{
                gap: 8, paddingHorizontal: 10, paddingBottom: 10
            }}
                    >
                        {offers.map(s => <View
                            key={String(s.serviceId)}
                            style={{
                width: Math.min(290, width - 44)
            }}
                        >
                            {renderCard(s, true)}
                        </View>)}
                    </ScrollView>
                </View>}
                <View style={styles.section}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>
                            {search.trim() ? "Kết quả tìm kiếm" : tab === "offers" ? "Tất cả ưu đãi" : "Tất cả dịch vụ"}
                        </Text>
                        <Text style={styles.muted}>{displayed.length} dịch vụ</Text>
                    </View>
                    <View style={styles.filters}>
                        {tab !== "offers" && <View
                            ref={categoryRef}
                            collapsable={false}
                            style={{
            flex: 1
        }}
                        >
                            <Pressable
                                style={styles.filter}
                                onPress={() => openMenu("category")}
                            >
                                <Text
                                    style={styles.filterText}
                                    numberOfLines={1}
                                >
                                    {selectedChild?.name || selectedGroup?.name || "Tất cả danh mục"}
                                </Text>
                                <ChevronDown
                                    size={15}
                                    color={TEAL}
                                />
                            </Pressable>
                        </View>}
                        <View
                            ref={sortRef}
                            collapsable={false}
                            style={tab === "offers" ? {
            flex: 1
        } : undefined}
                        >
                            <Pressable
                                style={styles.filter}
                                onPress={() => openMenu("sort")}
                            >
                                <Text style={styles.filterText}>
                                    {sorts.find(s => s.id === sort)?.name}
                                </Text>
                                <ChevronDown
                                    size={14}
                                    color={TEAL}
                                />
                            </Pressable>
                        </View>
                    </View>
                    {tab === "catalog" && <View style={{
            paddingHorizontal: 12, paddingBottom: 8
        }}>
                        <Pressable
                            style={[styles.saleFilter, saleOnly && {
                backgroundColor: NAVY
            }]}
                            onPress={() => {
            setBestOnly(false);
            setSaleOnly(v => !v);
        }}
                        >
                            <Tag
                                size={13}
                                color={saleOnly ? "white" : TEAL}
                            />
                            <Text style={saleOnly ? styles.white : styles.muted}>Đang giảm giá</Text>
                            {saleOnly && <X
                                size={12}
                                color="white"
                            />}
                        </Pressable>
                        <Pressable
                            style={[styles.saleFilter, {
                marginTop: 6
            }, bestOnly && {
                backgroundColor: NAVY
            }]}
                            onPress={() => {
            setSaleOnly(false);
            setBestOnly(v => !v);
        }}
                        >
                            <Text style={bestOnly ? styles.white : styles.muted}>Bán chạy</Text>
                            {bestOnly && <X
                                size={12}
                                color="white"
                            />}
                        </Pressable>
                    </View>}
                </View>
                {tab === "home" && !search.trim() && !group && sort === "popular" ? groups.filter(g => g.services.some(active)).map(g => <View key={g.key}>
                    <View style={styles.groupHeader}>
                        <Text style={styles.groupTitle}>
                            {g.name}
                        </Text>
                        <Pressable
                            style={styles.inline}
                            onPress={() => selectCategory(g.key)}
                        >
                            <Text style={styles.link}>Xem thêm</Text>
                            <ChevronRight
                                size={13}
                                color={TEAL}
                            />
                        </Pressable>
                    </View>
                    <View style={styles.grid}>
                        {g.services.filter(active).sort((a, b) => bookings(b) - bookings(a)).slice(0, 4).map(s => <View
                            key={String(s.serviceId)}
                            style={{
                width: cardWidth
            }}
                        >
                            {renderCard(s)}
                        </View>)}
                    </View>
                </View>) : <View style={styles.grid}>
                    {displayed.slice(0, limit).map(s => <View
                        key={String(s.serviceId)}
                        style={{
                width: cardWidth
            }}
                    >
                        {renderCard(s)}
                    </View>)}
                </View>}
                {!displayed.length && <View style={styles.empty}>
                    <Text style={styles.muted}>Không tìm thấy dịch vụ phù hợp.</Text>
                </View>}
                {!(tab === "home" && !search.trim() && !group && sort === "popular") && displayed.length > limit && <Pressable
                    style={styles.more}
                    onPress={() => setLimit(v => v + PAGE_SIZE)}
                >
                    <Text style={styles.link}>Xem thêm dịch vụ</Text>
                    <ChevronDown
                        size={15}
                        color={TEAL}
                    />
                </Pressable>}
            </ScrollView>}
            {menu && <FloatingMenu
                anchor={anchor}
                close={() => setMenu(null)}
                menuWidth={menu === "category" ? 270 : 190}
            >
                {menu === "category" ? <>
                    <View style={styles.menuHeader}>
                        <Text style={styles.sectionTitle}>Danh mục</Text>
                        <Text style={styles.muted}>{available.length} dịch vụ</Text>
                    </View>
                    <MenuRow
                        label="Tất cả danh mục"
                        count={available.length}
                        selected={!group}
                        onPress={() => selectCategory()}
                    />
                    {groups.map(g => <View key={g.key}>
                        <MenuRow
                            label={g.name}
                            count={g.services.filter(active).length}
                            selected={group === g.key && !child}
                            onPress={() => selectCategory(g.key)}
                            expanded={expanded.includes(g.key)}
                            onExpand={g.children.length > 1 ? () => setExpanded(old => old.includes(g.key) ? old.filter(k => k !== g.key) : [...old, g.key]) : undefined}
                        />
                        {expanded.includes(g.key) && g.children.length > 1 && g.children.map(c => <MenuRow
                            key={c.id}
                            child
                            label={c.name}
                            count={c.services.filter(active).length}
                            selected={group === g.key && child === c.id}
                            onPress={() => selectCategory(g.key, c.id)}
                        />)}
                    </View>)}
                </> : sorts.map(s => <MenuRow
                    key={s.id}
                    label={s.name}
                    selected={sort === s.id}
                    onPress={() => {
                setSort(s.id);
                setMenu(null);
            }}
                />)}
            </FloatingMenu>}
            <Modal
                visible={info && !!store}
                animationType="slide"
                onRequestClose={() => setInfo(false)}
            >
                <UserLayout
                    backgroundColor="white"
                    keyboardAvoiding={false}
                >
                    <View style={styles.header}>
                        <Text style={[styles.name, {
            flex: 1
        }]}>Thông tin nhà cung cấp</Text>
                        <Pressable onPress={() => setInfo(false)}>
                            <X
                                size={22}
                                color={NAVY}
                            />
                        </Pressable>
                    </View>
                    <ScrollView contentContainerStyle={{
        padding: 14, gap: 16
    }}>
                        <View style={styles.profileRow}>
                            <Photo
                                avatar
                                uri={url(store?.avatarUrl)}
                                style={styles.avatar}
                            />
                            <View style={{
        flex: 1
    }}>
                                <Text style={styles.name}>
                                    {store?.shopName}
                                </Text>
                                <Text style={styles.muted}>
                                    {providerTypeLabel}
                                </Text>
                                <Text style={{
        color: statusColor, fontSize: 12
    }}>● {status}</Text>
                            </View>
                        </View>
                        <View style={styles.metrics}>
                            {[{
            value: rating(store?.ratingAvg), label: `${store?.ratingCount != null ? number(store.ratingCount) : "—"} đánh giá`
        }, {
            value: completed == null ? "—" : number(completed), label: "Đơn hoàn thành"
        }, {
            value: String(available.length), label: "Dịch vụ"
        }].map(s => <View
                                key={s.label}
                                style={styles.statBox}
                            >
                                <Text style={styles.name}>
                                    {s.value}
                                </Text>
                                <Text style={styles.muted}>
                                    {s.label}
                                </Text>
                            </View>)}
                        </View>
                        {!!completedError && <Pressable onPress={() => setCompletedRetry(v => v + 1)}>
                            <Text style={styles.muted}>{completedError} · Thử lại</Text>
                        </Pressable>}
                        {organization && <View style={styles.infoRow}>
                            <MapPin
                                size={19}
                                color={TEAL}
                            />
                            <View style={{
        flex: 1
    }}>
                                <Text style={styles.sectionTitle}>Địa chỉ cửa hàng</Text>
                                <Text style={styles.muted}>
                                    {address || "Chưa cập nhật địa chỉ cửa hàng"}
                                </Text>
                            </View>
                        </View>}
                        <View style={[styles.infoRow, showApproved && styles.approvedBox]}>
                            <BadgeCheck
                                size={25}
                                color={showApproved ? "#25865B" : NAVY}
                            />
                            <View style={{
        flex: 1
    }}>
                                <Text style={[styles.sectionTitle, showApproved && {
            color: "#236C4B"
        }]}>
                                    {showApproved ? "Đã được Ocean phê duyệt" : "Hồ sơ chưa được phê duyệt"}
                                </Text>
                                {showApproved && <Text style={[styles.muted, {
            color: "#527665"
        }]}>Hồ sơ nhà cung cấp đã được Ocean kiểm tra và xét duyệt.</Text>}
                            </View>
                        </View>
                    </ScrollView>
                    <Pressable
                        style={[styles.chatButton, {
            margin: 14, justifyContent: "center", minHeight: 44
        }]}
                        disabled={chatBusy}
                        onPress={() => void chat()}
                    >
                        <MessageCircle
                            size={18}
                            color="white"
                        />
                        <Text style={styles.white}>Nhắn tin cho cửa hàng</Text>
                    </Pressable>
                </UserLayout>
            </Modal>
        </View>
    </UserLayout>;
}

const styles = StyleSheet.create({
    root: {
        flex: 1, backgroundColor: BG
    },
    header: {
        flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "white"
    },
    search: {
        flex: 1, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: BG, borderRadius: 8, paddingHorizontal: 10, height: 38
    },
    input: {
        flex: 1, color: NAVY, fontSize: 13, paddingVertical: 0
    },
    cover: {
        width: "100%", height: 140, overflow: "hidden", backgroundColor: "#CBD9E6", alignItems: "center", justifyContent: "center"
    },
    coverImage: {
        width: "100%", height: "100%"
    },
    photo: {
        overflow: "hidden", backgroundColor: "#E5EAF0", alignItems: "center", justifyContent: "center"
    },
    profile: {
        backgroundColor: "white", padding: 12, gap: 10
    },
    profileRow: {
        flexDirection: "row", alignItems: "center", gap: 9
    },
    avatar: {
        width: 58, height: 58, borderRadius: 29
    },
    name: {
        color: NAVY, fontSize: 16, fontWeight: "700"
    },
    inline: {
        flexDirection: "row", alignItems: "center", gap: 4
    },
    chatButton: {
        flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 9, backgroundColor: NAVY, borderRadius: 7
    },
    white: {
        color: "white", fontSize: 12, fontWeight: "600"
    },
    metrics: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 5
    },
    metric: {
        color: NAVY, fontSize: 13, fontWeight: "700"
    },
    muted: {
        color: TEAL, fontSize: 11, lineHeight: 16
    },
    vline: {
        width: 1, height: 14, backgroundColor: LINE
    },
    tabs: {
        flexDirection: "row", backgroundColor: "white", borderTopWidth: 1, borderColor: LINE
    },
    tab: {
        flex: 1, alignItems: "center", paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: "transparent"
    },
    activeTab: {
        borderBottomColor: NAVY
    },
    tabText: {
        fontSize: 13, color: TEAL
    },
    section: {
        backgroundColor: "white", marginTop: 6
    },
    sectionHeader: {
        flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 10
    },
    sectionTitle: {
        flex: 1, color: NAVY, fontSize: 14, fontWeight: "600"
    },
    link: {
        color: TEAL, fontSize: 12, fontWeight: "500"
    },
    filters: {
        flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingBottom: 9
    },
    filter: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 5, minHeight: 36, backgroundColor: BG, paddingHorizontal: 10, borderRadius: 7
    },
    filterText: {
        color: NAVY, fontSize: 12, fontWeight: "500", flexShrink: 1
    },
    saleFilter: {
        flexDirection: "row", alignItems: "center", gap: 5, alignSelf: "flex-start", backgroundColor: BG, padding: 7, borderRadius: 6
    },
    grid: {
        flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 8
    },
    groupHeader: {
        flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingTop: 10, gap: 8
    },
    groupTitle: {
        flex: 1, fontSize: 13, fontWeight: "700", color: NAVY
    },
    card: {
        backgroundColor: "white", borderRadius: 7, overflow: "hidden"
    },
    cardPhoto: {
        width: "100%", aspectRatio: 4 / 3
    },
    cardBody: {
        padding: 8, gap: 4
    },
    cardName: {
        color: NAVY, fontSize: 13, lineHeight: 18, fontWeight: "600"
    },
    cardBottom: {
        flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2
    },
    priceRow: {
        flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", gap: 4, minHeight: 32
    },
    price: {
        color: RED, fontSize: 14, fontWeight: "700"
    },
    old: {
        color: "#8797AA", fontSize: 10, textDecorationLine: "line-through"
    },
    stats: {
        flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 5
    },
    discount: {
        position: "absolute", top: 5, right: 5, backgroundColor: RED, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 2
    },
    discountText: {
        color: "white", fontSize: 10, fontWeight: "700"
    },
    promotion: {
        flexDirection: "row", alignItems: "center", gap: 8, padding: 8, backgroundColor: "#FFF8F8", borderWidth: 1, borderColor: "#F1E1E4"
    },
    promoImage: {
        width: 78
    },
    promoPhoto: {
        width: 78, height: 78, borderRadius: 6
    },
    more: {
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, padding: 12
    },
    empty: {
        padding: 36, alignItems: "center", justifyContent: "center", gap: 12
    },
    overlay: {
        ...StyleSheet.absoluteFillObject, zIndex: 100, elevation: 20
    },
    menu: {
        position: "absolute", backgroundColor: "white", borderRadius: 9, padding: 5, borderWidth: 1, borderColor: "#CBD9E6", elevation: 8, shadowColor: NAVY, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: {
            width: 0, height: 3
        }
    },
    menuHeader: {
        flexDirection: "row", alignItems: "center", paddingHorizontal: 9, paddingVertical: 8, borderBottomWidth: 1, borderColor: LINE
    },
    menuRow: {
        flexDirection: "row", alignItems: "center", borderRadius: 5, minHeight: 36
    },
    selectedRow: {
        backgroundColor: "#E8F0F8"
    },
    menuMain: {
        flex: 1, flexDirection: "row", alignItems: "center", gap: 7, paddingHorizontal: 9, paddingVertical: 8
    },
    menuLabel: {
        color: NAVY, fontWeight: "600", fontSize: 13, flex: 1
    },
    childLabel: {
        color: TEAL, fontSize: 12, fontWeight: "400"
    },
    count: {
        color: "#71839A", fontSize: 11, textAlign: "right"
    },
    expand: {
        padding: 8, marginRight: 2
    },
    statBox: {
        flex: 1, backgroundColor: BG, borderRadius: 8, alignItems: "center", paddingVertical: 12, gap: 4
    },
    approvedBox: {
        backgroundColor: "#F0F7F3", borderColor: "#CDE5D7", borderWidth: 1, borderRadius: 10, padding: 12
    },
    infoRow: {
        flexDirection: "row", alignItems: "flex-start", gap: 9, paddingVertical: 12, borderTopWidth: 1, borderColor: LINE
    },
});
