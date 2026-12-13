import {
    businessCalendarDate,
    businessDayKey,
    BUSINESS_TIMESTAMP_OFFSET,
    apiDate,
    paymentDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, AppState, Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import * as Location from "expo-location";
import OceanOsmMap from "../../components/user/map/OceanOsmMap";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ArrowLeft, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock, CreditCard, MapPin, Store, Wallet, Zap, AlertCircle, UserRound, PenLine, ReceiptText, Info } from "lucide-react-native";
import { API_BASE_URL } from "../../api/apiClient";
import { getProviderCurrentOpenStatus } from "../../api/ProviderApi";
import NotificationBellButton from "../../components/user/header/NotificationBellButton";
import { createBooking, getBookingDetail, getCustomerReputation, getPaymentByBookingId, getProviderAvailableSlots, getInstantAvailability, getIndividualScheduledAvailability, getOrganizationScheduledAvailability, checkProviderServiceArea, getProviderServiceAreas } from "../../api/BookingApi";
import { getCurrentBookingTerms, type BookingTerms } from "../../api/BookingTermsApi";
import { reverseGeocode } from "../../api/GeocodingApi";
import BookingLocationModal, { type BookingLocation } from "../../components/booking/BookingLocationModal";
import BookingTermsModal from "../../components/booking/BookingTermsModal";
import PaymentQrModal from "../../components/payment/PaymentQrModal";
import { useAuth } from "../../hooks/useAuth";
import UserLayout from "../../layouts/UserLayout";
import type { UserStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<UserStackParamList, "UserBookingCreate">;

type BookingType = "INSTANT" | "SCHEDULED";

type PaymentMethod = "CASH" | "SEPAY";

type Reputation = {
    reputationScore?: number;
    codAllowed?: boolean;
    bookingBlocked?: boolean;
    bookingBlockedUntil?: string | null;
};

type CheckState = {
    key: string;
    state: "idle" | "loading" | "allowed" | "blocked" | "error";
    message?: string;
};

type Area = {
    provinceCode?: string;
    provinceName?: string;
    communeCode?: string;
    communeName?: string;
    active?: boolean;
    isActive?: boolean;
};

const C = "#2F416D";

const idle: CheckState = {
    key: "", state: "idle"
};

const pad = (n: number) => String(n).padStart(2, "0");

const dateKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const clock = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;

const slots = Array.from({
    length: 31
}, (_, i) => clock(480 + i * 30));

const mins = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
};

const validId = (n: unknown) => Number.isSafeInteger(Number(n)) && Number(n) > 0;

const errorText = (e: any, fallback: string) => String(e?.response?.data?.message || e?.response?.data?.detail || e?.response?.data?.error || e?.message || fallback);

const money = (n: number) => `${n.toLocaleString("vi-VN")}đ`;

function price(v: unknown) {
    if (v == null || v === "")
        return 0;
    const s = String(v).trim();
    const n = typeof v === "number" ? v : /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : Number(s.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? n : 0;
}

function validLocation(p: BookingLocation | null): p is BookingLocation {
    return !!p && p.latitude != null && p.longitude != null && Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180 && !!p.serviceAddress.trim() && p.serviceAddress.trim().length <= 500;
}

function validSlot(day: string, time: string, duration: number) {
    return !!day && slots.includes(time) && Number.isInteger(duration) && duration > 0 && mins(time) + duration <= 1440 && apiDate(`${day}T${time}:00`, BUSINESS_TIMESTAMP_OFFSET).getTime() > Date.now();
}

function imageUrl(path?: string) {
    if (!path)
        return undefined;
    if (/^https?:\/\//i.test(path))
        return path;
    const base = API_BASE_URL;
    return base ? `${base}/${path.replace(/^\/+/, "")}` : undefined;
}

function Skeleton({ rows = 2 }: {
    rows?: number;
}) {
    const opacity = useRef(new Animated.Value(.45)).current;
    useEffect(() => {
        const a = Animated.loop(Animated.sequence([Animated.timing(opacity, {
                toValue: 1,
                duration: 700,
                useNativeDriver: true,
                isInteraction: false
            }), Animated.timing(opacity, {
                toValue: .45,
                duration: 700,
                useNativeDriver: true,
                isInteraction: false
            })]));
        a.start();
        return () => a.stop();
    }, [opacity]);
    return <Animated.View
        style={{
            opacity
        }}
        className="gap-2 py-2"
    >
        {Array.from({
            length: rows
        }, (_, i) => <View
            key={i}
            className={`h-3 rounded bg-slate-200 ${i % 2 ? "w-[65%]" : "w-full"}`}
        />)}
    </Animated.View>;
}

function Section({ title, children, icon: Icon }: {
    title: string;
    children: React.ReactNode;
    icon?: typeof CalendarDays;
}) {
    return <View className="border-b border-[#E6EDF3] bg-white px-3 py-3">
        <View className="mb-2.5 flex-row items-center gap-2">
            {Icon && <Icon
                size={16}
                color={C}
            />}
            <Text className="flex-1 text-[14px] font-bold text-[#2F416D]">
                {title}
            </Text>
        </View>
        {children}
    </View>;
}

function Row({ label, value, red = false }: {
    label: string;
    value: string;
    red?: boolean;
}) {
    return <View className="flex-row items-start justify-between gap-3 py-1.5">
        <Text className="text-[12px] text-[#64748B]">
            {label}
        </Text>
        <Text className={`flex-1 text-right text-[12px] ${red ? "text-red-500" : "text-[#2F416D]"}`}>
            {value}
        </Text>
    </View>;
}

function Button({ label, onPress, disabled = false, secondary = false }: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    secondary?: boolean;
}) {
    return <Pressable
        accessibilityRole="button"
        accessibilityState={{
            disabled
        }}
        disabled={disabled}
        onPress={onPress}
        className={`min-h-[44px] items-center justify-center rounded-lg px-3 py-2 ${disabled ? "bg-slate-200" : secondary ? "border border-[#CBD9E6] bg-white" : "bg-[#2F416D]"}`}
    >
        <Text className={`text-center text-[13px] font-semibold ${disabled ? "text-slate-400" : secondary ? "text-[#2F416D]" : "text-white"}`}>
            {label}
        </Text>
    </Pressable>;
}

function Message({ text, ok = false }: {
    text?: string;
    ok?: boolean;
}) {
    return text ? <Text className={`mt-2 text-[12px] leading-5 ${ok ? "text-emerald-700" : "text-amber-700"}`}>
        {text}
    </Text> : null;
}

function ServiceAreas({ providerId, outside }: {
    providerId: number;
    outside: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [all, setAll] = useState(false);
    const [rows, setRows] = useState<Area[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    useEffect(() => {
        setOpen(outside);
        setAll(false);
    }, [outside, providerId]);
    useEffect(() => {
        setRows(null);
        setError("");
    }, [providerId]);
    useEffect(() => {
        if (!open || !validId(providerId))
            return;
        const controller = new AbortController();
        setLoading(true);
        setError("");
        getProviderServiceAreas(providerId, controller.signal).then((data: Area[]) => {
            if (!controller.signal.aborted)
                setRows(data.filter(a => a.active === true || a.isActive === true));
        }).catch(() => {
            if (!controller.signal.aborted)
                setError("Không tải được khu vực phục vụ.");
        }).finally(() => {
            if (!controller.signal.aborted)
                setLoading(false);
        });
        return () => controller.abort();
    }, [open, providerId, retry]);
    const groups = useMemo(() => {
        const result = new Map<string, {
            name: string;
            items: Map<string, string>;
        }>();
        (rows || []).forEach(a => {
            if (!a.provinceCode || !a.communeCode)
                return;
            const k = String(a.provinceCode);
            if (!result.has(k))
                result.set(k, {
                    name: a.provinceName || k, items: new Map()
                });
            result.get(k)!.items.set(String(a.communeCode), a.communeName || String(a.communeCode));
        });
        return Array.from(result.entries());
    }, [rows]);
    const count = groups.reduce((n, [, g]) => n + g.items.size, 0);
    let remaining = all ? Infinity : 6;
    return <View className="mt-2 border-t border-[#E6EDF3] pt-2">
        <Pressable
            onPress={() => {
            setOpen(v => !v);
            setAll(false);
        }}
            className="flex-row items-center gap-2 py-2"
        >
            <MapPin
                size={16}
                color={C}
            />
            <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">Khu vực phục vụ</Text>
            <Text className="text-[11px] text-[#64748B]">
                {open ? "Thu gọn" : "Xem"}
            </Text>
            <ChevronDown
                size={15}
                color={C}
            />
        </Pressable>
        {open && <View>
            {loading ? <Skeleton rows={3}/> : error ? <>
                <Message text={error}/>
                <Button
                    secondary
                    label="Thử lại"
                    onPress={() => setRetry(v => v + 1)}
                />
            </> : <>
                {count === 0 && <Message text="Chưa có khu vực phục vụ đang hoạt động."/>}
                {groups.map(([k, g]) => {
                    const items = Array.from(g.items.entries()).slice(0, remaining);
                    remaining -= items.length;
                    return items.length ? <View
                    key={k}
                    className="mb-2"
                >
                    <Text className="mb-1 text-[12px] text-[#2F416D]">
                        {g.name}
                    </Text>
                    <View className="flex-row flex-wrap gap-1">
                        {items.map(([id, name]) => <Text
                            key={id}
                            className="rounded bg-slate-100 px-2 py-1 text-[11px] text-[#475569]"
                        >
                            {name}
                        </Text>)}
                    </View>
                </View> : null;
                })}
                {count > 6 && <Button
                    secondary
                    label={all ? "Thu gọn danh sách" : `Xem thêm ${count - 6} khu vực`}
                    onPress={() => setAll(v => !v)}
                />}
            </>}
        </View>}
    </View>;
}

export default function BookingPageScreen({ navigation, route }: Props) {
    const { user } = useAuth();
    const focused = useIsFocused();
    const insets = useSafeAreaInsets();
    const p = route.params;
    const providerId = Number(p.providerId), providerUserId = Number(p.providerUserId), providerType = String(p.providerType || "").toUpperCase(), duration = Number(p.durationMinutes);
    const original = price(p.packagePrice), discounted = price(p.finalPrice), hasDiscount = !!p.hasDiscount && p.finalPrice != null && original > discounted && discounted >= 0, total = hasDiscount ? discounted : original;
    const [name, setName] = useState(user?.fullName || ""), [phone, setPhone] = useState(user?.phone || ""), [email, setEmail] = useState(user?.email || "");
    useEffect(() => {
        setName(user?.fullName || "");
        setPhone(user?.phone || "");
        setEmail(user?.email || "");
    }, [user?.authId, user?.fullName, user?.phone, user?.email]);
    const [type, setType] = useState<BookingType>("INSTANT"), [day, setDay] = useState(""), [time, setTime] = useState("");
    const [month, setMonth] = useState(() => new Date(businessCalendarDate().getFullYear(), businessCalendarDate().getMonth(), 1));
    const [note, setNote] = useState(p.note || ""), [method, setMethod] = useState<PaymentMethod>("CASH");
    const [location, setLocation] = useState<BookingLocation | null>(null), [locationOpen, setLocationOpen] = useState(false), [gpsLoading, setGpsLoading] = useState(true), [gpsError, setGpsError] = useState("");
    const locationRevision = useRef(0);
    const [area, setArea] = useState<CheckState>(idle), [areaRetry, setAreaRetry] = useState(0);
    const [slotData, setSlotData] = useState<{
        key: string;
        state: "idle" | "loading" | "ready" | "error";
        values: string[];
    }>({
        key: "",
        state: "idle",
        values: []
    });
    const [slotRetry, setSlotRetry] = useState(0), [schedule, setSchedule] = useState<CheckState>(idle), [scheduleRetry, setScheduleRetry] = useState(0);
    const [reputation, setReputation] = useState<Reputation | null>(null), [repLoading, setRepLoading] = useState(true), [repError, setRepError] = useState(""), [repRetry, setRepRetry] = useState(0);
    const [terms, setTerms] = useState<BookingTerms | null>(null), [termsLoading, setTermsLoading] = useState(true), [termsError, setTermsError] = useState(""), [termsRetry, setTermsRetry] = useState(0), [termsOpen, setTermsOpen] = useState(false), [agreed, setAgreed] = useState(false);
    const [submitting, setSubmitting] = useState(false), submitLock = useRef(false);
    const [result, setResult] = useState<{
        bookingId: number;
        status: string;
        totalPrice?: number;
    } | null>(null), [paymentOpen, setPaymentOpen] = useState(false), [paymentStatus, setPaymentStatus] = useState(""), [liveStatus, setLiveStatus] = useState("");
    const [paymentDeadline, setPaymentDeadline] = useState<number | null>(null);
    const [paymentClock, setPaymentClock] = useState(Date.now);
    const [imageError, setImageError] = useState(false);
    const uri = imageUrl(p.serviceImage);
    useEffect(() => {
        setImageError(false);
    }, [uri]);
    // Chỉ dùng GPS mới có địa chỉ xác minh; không ghi đè lựa chọn thủ công.
    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        const revision = locationRevision.current;
        setGpsLoading(true);
        (async () => {
            try {
                const permission = await Location.requestForegroundPermissionsAsync();
                if (!active || revision !== locationRevision.current)
                    return;
                if (permission.status !== "granted")
                    throw new Error("Chưa có quyền định vị. Hãy chọn địa chỉ.");
                const point = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.High
                });
                if (!active || revision !== locationRevision.current)
                    return;
                const { latitude, longitude } = point.coords;
                const data = await reverseGeocode({
                    latitude,
                    longitude,
                    signal: controller.signal
                });
                if (!active || revision !== locationRevision.current)
                    return;
                const candidate = {
                    latitude,
                    longitude,
                    serviceAddress: String(data.formattedAddress || data.address || data.name || "").trim(),
                    addressNote: ""
                };
                if (!validLocation(candidate))
                    throw new Error("Chưa xác định được địa chỉ. Hãy chọn trên bản đồ.");
                setLocation(candidate);
            }
            catch (e) {
                if (active && revision === locationRevision.current)
                    setGpsError(errorText(e, "Không lấy được vị trí."));
            }
            finally {
                if (active)
                    setGpsLoading(false);
            }
        })();
        return () => {
            active = false;
            controller.abort();
        };
    }, []);
    useEffect(() => {
        let active = true;
        setRepLoading(true);
        setRepError("");
        setReputation(null);
        (async () => {
            try {
                if (!validId(user?.authId))
                    throw new Error("Không tìm thấy tài khoản.");
                const r = await getCustomerReputation(Number(user?.authId));
                if (!r || typeof r.codAllowed !== "boolean" || typeof r.bookingBlocked !== "boolean")
                    throw new Error("Dữ liệu quyền đặt dịch vụ không hợp lệ.");
                if (active) {
                    setReputation(r);
                    if (!r.codAllowed)
                        setMethod("SEPAY");
                }
            }
            catch (e) {
                if (active)
                    setRepError(errorText(e, "Không thể kiểm tra quyền đặt dịch vụ."));
            }
            finally {
                if (active)
                    setRepLoading(false);
            }
        })();
        return () => {
            active = false;
        };
    }, [user?.authId, repRetry]);
    useEffect(() => {
        const controller = new AbortController();
        setTermsLoading(true);
        setTermsError("");
        setAgreed(false);
        setTerms(null);
        getCurrentBookingTerms(controller.signal).then(t => {
            if (controller.signal.aborted)
                return;
            if (t?.type !== "BOOKING_NOW" || !t.version || !t.content?.trim())
                throw new Error("Điều khoản không hợp lệ.");
            setTerms(t);
        }).catch(e => {
            if (!controller.signal.aborted)
                setTermsError(errorText(e, "Không tải được điều khoản."));
        }).finally(() => {
            if (!controller.signal.aborted)
                setTermsLoading(false);
        });
        return () => controller.abort();
    }, [user?.authId, providerId, p.serviceId, p.packageId, termsRetry]);
    // Kiểm tra khả dụng độc lập với lựa chọn hình thức đặt.
    const instantKey = `${providerType}|${providerId}|${providerUserId}|${duration}`;
    const [instant, setInstant] = useState<CheckState>(idle);
    const [instantRetry, setInstantRetry] = useState(0);
    useEffect(() => {
        let active = true;
        let busy = false;
        setInstant({
            key: instantKey, state: "loading"
        });
        if (!focused || result || !validId(providerId) || !Number.isInteger(duration) || duration <= 0)
            return;
        const refresh = async () => {
            if (!active || busy || AppState.currentState !== "active" || submitLock.current)
                return;
            busy = true;
            try {
                let allowed = false;
                let message = "Nhà cung cấp hiện không nhận đặt ngay. Vui lòng đặt lịch trước.";
                if (providerType === "INDIVIDUAL") {
                    const response = await getInstantAvailability(providerId, duration);
                    allowed = response?.available === true;
                    message = response?.reason || message;
                }
                else if (providerType === "ORGANIZATION" && validId(providerUserId)) {
                    const response = await getProviderCurrentOpenStatus(providerUserId);
                    allowed = response === true || response === "true";
                    message = "Nhà cung cấp hiện đã đóng cửa. Vui lòng đặt lịch trước.";
                }
                else {
                    throw new Error("Không xác định được nhà cung cấp.");
                }
                if (!active)
                    return;
                setInstant({
                    key: instantKey, state: allowed ? "allowed" : "blocked", message: allowed ? undefined : message
                });
                if (!allowed)
                    setType(current => current === "INSTANT" ? "SCHEDULED" : current);
            }
            catch {
                if (!active)
                    return;
                setInstant({
                    key: instantKey, state: "error", message: "Không thể kiểm tra khả năng đặt ngay. Vui lòng thử lại hoặc đặt lịch trước."
                });
                setType(current => current === "INSTANT" ? "SCHEDULED" : current);
            }
            finally {
                busy = false;
            }
        };
        void refresh();
        const timer = setInterval(refresh, providerType === "INDIVIDUAL" ? 15000 : 30000);
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active")
                void refresh();
        });
        return () => {
            active = false;
            clearInterval(timer);
            subscription.remove();
        };
    }, [focused, instantKey, instantRetry, result?.bookingId]);
    const instantAllowed = instant.key === instantKey && instant.state === "allowed";
    const areaKey = validLocation(location) ? `${providerId}|${location.latitude}|${location.longitude}` : "";
    useEffect(() => {
        if (!areaKey || !location || !validId(providerId)) {
            setArea(idle);
            return;
        }
        const controller = new AbortController();
        setArea({
            key: areaKey, state: "loading"
        });
        checkProviderServiceArea({
            providerId,
            latitude: location.latitude,
            longitude: location.longitude,
            signal: controller.signal
        }).then(r => {
            if (!controller.signal.aborted)
                setArea({
                    key: areaKey,
                    state: r?.serviceable === true ? "allowed" : "blocked",
                    message: r?.serviceable === true ? "Địa chỉ này thuộc khu vực phục vụ." : r?.message || "Nhà cung cấp chưa phục vụ tại địa chỉ này."
                });
        }).catch(e => {
            if (!controller.signal.aborted)
                setArea({
                    key: areaKey,
                    state: "error",
                    message: errorText(e, "Không thể kiểm tra địa chỉ.")
                });
        });
        return () => controller.abort();
    }, [areaKey, areaRetry]);
    const slotKey = `${providerUserId}|${day}|${duration}|${providerType}`;
    useEffect(() => {
        if (type !== "SCHEDULED" || !day || providerType !== "ORGANIZATION" || !validId(providerUserId) || !Number.isInteger(duration) || duration <= 0) {
            setSlotData({
                key: "",
                state: "idle",
                values: []
            });
            return;
        }
        const controller = new AbortController();
        setSlotData({
            key: slotKey,
            state: "loading",
            values: []
        });
        getProviderAvailableSlots({
            providerUserId,
            date: day,
            durationMinutes: duration,
            signal: controller.signal
        }).then(r => {
            if (!Array.isArray(r?.availableSlots))
                throw new Error("Dữ liệu giờ không hợp lệ.");
            if (!controller.signal.aborted)
                setSlotData({
                    key: slotKey,
                    state: "ready",
                    values: r.availableSlots.map((s: any) => String(s).slice(0, 5))
                });
        }).catch(() => {
            if (!controller.signal.aborted)
                setSlotData({
                    key: slotKey,
                    state: "error",
                    values: []
                });
        });
        return () => controller.abort();
    }, [type, slotKey, slotRetry]);
    const scheduledTime = type === "SCHEDULED" && day && time ? `${day}T${time}:00` : null;
    const scheduleKey = `${providerId}|${providerUserId}|${providerType}|${scheduledTime}|${duration}`;
    useEffect(() => {
        if (type !== "SCHEDULED" || !scheduledTime || !validSlot(day, time, duration)) {
            setSchedule(idle);
            return;
        }
        if (providerType !== "INDIVIDUAL" && providerType !== "ORGANIZATION") {
            setSchedule({
                key: scheduleKey,
                state: "blocked",
                message: "Thiếu loại nhà cung cấp. Vui lòng quay lại trang dịch vụ."
            });
            return;
        }
        if (providerType === "ORGANIZATION" && !validId(providerUserId)) {
            setSchedule({
                key: scheduleKey,
                state: "blocked",
                message: "Thiếu tài khoản nhà cung cấp."
            });
            return;
        }
        const controller = new AbortController();
        setSchedule({
            key: scheduleKey, state: "loading"
        });
        (async () => {
            try {
                const r = providerType === "INDIVIDUAL" ? await getIndividualScheduledAvailability({
                    providerId,
                    scheduledTime,
                    durationMinutes: duration,
                    signal: controller.signal
                }) : await getOrganizationScheduledAvailability({
                    providerUserId,
                    scheduledTime,
                    durationMinutes: duration,
                    signal: controller.signal
                });
                const ok = providerType === "INDIVIDUAL" ? r?.available === true : r === true;
                if (!controller.signal.aborted)
                    setSchedule({
                        key: scheduleKey,
                        state: ok ? "allowed" : "blocked",
                        message: ok ? (providerType === "INDIVIDUAL" ? "Chưa phát hiện lịch xác nhận trùng giờ. Nhà cung cấp sẽ xác nhận sau." : "Khung giờ khả dụng.") : r?.reason || "Khung giờ không khả dụng."
                    });
            }
            catch (e) {
                if (!controller.signal.aborted)
                    setSchedule({
                        key: scheduleKey,
                        state: "error",
                        message: errorText(e, "Không kiểm tra được lịch.")
                    });
            }
        })();
        return () => controller.abort();
    }, [type, scheduleKey, scheduleRetry]);
    const calendar = useMemo(() => {
        const y = month.getFullYear(), m = month.getMonth();
        return [...Array((new Date(y, m, 1).getDay() + 6) % 7).fill(null), ...Array.from({
                length: new Date(y, m + 1, 0).getDate()
            }, (_, i) => i + 1)] as (number | null)[];
    }, [month]);
    const orgSlotOk = slotData.key === slotKey && slotData.state === "ready" && slotData.values.includes(time);
    useEffect(() => {
        if (type !== "SCHEDULED" || !time)
            return;
        if (!validSlot(day, time, duration) || (providerType === "ORGANIZATION" && slotData.key === slotKey && slotData.state === "ready" && !orgSlotOk))
            setTime("");
    }, [type, day, time, duration, providerType, slotData, slotKey, orgSlotOk]);
    const scheduleOk = type === "INSTANT" || (!!scheduledTime && validSlot(day, time, duration) && schedule.key === scheduleKey && schedule.state === "allowed" && (providerType !== "ORGANIZATION" || orgSlotOk));
    const validData = validId(p.serviceId) && validId(providerId) && validId(p.packageId) && Number.isInteger(duration) && duration > 0 && total > 0;
    const termsOk = agreed && !!terms?.version && !termsLoading && !termsError;
    const canSubmit = !!name.trim() && !!phone.trim() && !!email.trim() && validId(user?.authId) && validData && ["INDIVIDUAL", "ORGANIZATION"].includes(providerType) && validLocation(location) && area.key === areaKey && area.state === "allowed" && termsOk && scheduleOk && (type !== "INSTANT" || instantAllowed) && !!reputation && !repLoading && !repError && !reputation.bookingBlocked && (method !== "CASH" || reputation.codAllowed === true) && !submitting && !result;
    // Cập nhật đồng hồ theo thời gian thực, không gọi API mỗi giây.
    useEffect(() => {
        if (!result || method !== "SEPAY" || !focused) return;

        const tick = () => setPaymentClock(Date.now());
        tick();
        const timer = setInterval(tick, 1000);
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active") tick();
        });

        return () => {
            clearInterval(timer);
            subscription.remove();
        };
    }, [result?.bookingId, method, focused]);

    // Poll kết quả thanh toán khi đang ở màn hình; dừng khi background/rời trang.
    useEffect(() => {
        if (!result || method !== "SEPAY" || !focused || paymentOpen)
            return;
        let active = true, busy = false;
        const sync = async () => {
            if (!active || busy || AppState.currentState !== "active")
                return;
            busy = true;
            try {
                const payment = await getPaymentByBookingId(result.bookingId);
                if (active) {
                    const s = String(payment?.status || "").toUpperCase();
                    if (s) setPaymentStatus(s);

                    // Dùng thời hạn giao dịch do máy chủ trả về.
                    const deadline = payment?.expiredAt
                        ? paymentDate(String(payment.expiredAt).replace(" ", "T")).getTime()
                        : NaN;

                    setPaymentDeadline(Number.isFinite(deadline) ? deadline : null);
                    setPaymentClock(Date.now());
                }
            }
            catch {
            }
            try {
                const b = await getBookingDetail(result.bookingId);
                if (active && b?.status)
                    setLiveStatus(String(b.status).toUpperCase());
            }
            catch {
            }
            finally {
                busy = false;
            }
        };
        void sync();
        const id = setInterval(sync, 4000);
        const sub = AppState.addEventListener("change", s => {
            if (s === "active")
                void sync();
        });
        return () => {
            active = false;
            clearInterval(id);
            sub.remove();
        };
    }, [result?.bookingId, method, focused, paymentOpen]);
    const confirmLocation = (value: BookingLocation) => {
        if (!validLocation(value)) {
            Alert.alert("Địa chỉ không hợp lệ");
            return;
        }
        ++locationRevision.current;
        setLocation(value);
        setGpsLoading(false);
        setGpsError("");
        setLocationOpen(false);
    };
    const submit = async () => {
        if (!canSubmit || submitLock.current || !location || !terms || !user?.authId)
            return;
        submitLock.current = true;
        setSubmitting(true);
        try {
            if (type === "INSTANT" && providerType === "INDIVIDUAL") {
                const r = await getInstantAvailability(providerId, duration);
                if (r?.available !== true) {
                    setInstant({
                        key: instantKey, state: "blocked", message: r?.reason || "Nhà cung cấp đang bận."
                    });
                    setType("SCHEDULED");
                    throw new Error(r?.reason || "Nhà cung cấp không thể nhận đặt ngay. Vui lòng đặt lịch.");
                }
            }
            if (type === "INSTANT" && providerType === "ORGANIZATION") {
                const open = await getProviderCurrentOpenStatus(providerUserId);
                if (open !== true && open !== "true") {
                    setInstant({
                        key: instantKey, state: "blocked", message: "Nhà cung cấp hiện đã đóng cửa."
                    });
                    setType("SCHEDULED");
                    throw new Error("Nhà cung cấp hiện đã đóng cửa. Vui lòng đặt lịch trước.");
                }
            }
            const freshReputation = await getCustomerReputation(Number(user.authId));
            if (typeof freshReputation?.codAllowed !== "boolean" || typeof freshReputation?.bookingBlocked !== "boolean") {
                throw new Error("Không xác minh được quyền đặt dịch vụ.");
            }
            setReputation(freshReputation);
            if (freshReputation.bookingBlocked)
                throw new Error("Tài khoản đang bị tạm khóa đặt dịch vụ.");
            if (method === "CASH" && !freshReputation.codAllowed) {
                setMethod("SEPAY");
                throw new Error("Bạn không còn đủ điều kiện thanh toán tiền mặt. Vui lòng kiểm tra lại phương thức thanh toán.");
            }
            if (type === "SCHEDULED") {
                if (!scheduledTime || !validSlot(day, time, duration))
                    throw new Error("Thời gian đặt lịch không còn hợp lệ.");
                if (providerType === "INDIVIDUAL") {
                    const r = await getIndividualScheduledAvailability({
                        providerId,
                        scheduledTime,
                        durationMinutes: duration
                    });
                    if (r?.available !== true)
                        throw new Error(r?.reason || "Khung giờ không còn khả dụng.");
                }
                else {
                    if (!validId(providerUserId))
                        throw new Error("Thiếu tài khoản nhà cung cấp.");
                    const ok = await getOrganizationScheduledAvailability({
                        providerUserId,
                        scheduledTime,
                        durationMinutes: duration
                    });
                    if (!ok)
                        throw new Error("Khung giờ không còn khả dụng.");
                    const r = await getProviderAvailableSlots({
                        providerUserId,
                        date: day,
                        durationMinutes: duration
                    });
                    if (!Array.isArray(r?.availableSlots) || !r.availableSlots.some((s: any) => String(s).slice(0, 5) === time))
                        throw new Error("Khung giờ vừa chọn không còn khả dụng.");
                }
            }
            const checked = await checkProviderServiceArea({
                providerId,
                latitude: location.latitude,
                longitude: location.longitude
            });
            if (checked?.serviceable !== true)
                throw new Error(checked?.message || "Địa chỉ ngoài khu vực phục vụ.");
            const freshTerms = await getCurrentBookingTerms();
            if (freshTerms?.type !== "BOOKING_NOW" || !freshTerms.version?.trim() || !freshTerms.content?.trim()) {
                setAgreed(false);
                setTerms(null);
                setTermsError("Điều khoản hiện tại không hợp lệ. Vui lòng tải lại.");
                throw new Error("Không thể xác minh điều khoản hiện tại.");
            }
            if (freshTerms.type !== terms.type || String(freshTerms.version) !== String(terms.version) || freshTerms.content !== terms.content) {
                setTerms(freshTerms);
                setAgreed(false);
                setTermsOpen(true);
                throw new Error("Điều khoản đã thay đổi. Vui lòng đọc và xác nhận lại.");
            }
            const data = await createBooking({
                customerId: Number(user.authId),
                customerName: name.trim(),
                customerPhone: phone.trim(),
                providerId,
                serviceId: Number(p.serviceId),
                packageId: Number(p.packageId),
                serviceCategoryName: p.serviceCategoryName,
                bookingType: type,
                scheduledTime,
                latitude: location.latitude,
                longitude: location.longitude,
                serviceAddress: location.serviceAddress.trim(),
                addressNote: location.addressNote || "",
                note,
                serviceName: p.serviceName,
                packageName: p.packageName,
                durationMinutes: duration,
                basePrice: original,
                hasDiscount,
                discountScope: hasDiscount ? p.discountScope ?? null : null,
                discountType: hasDiscount ? p.discountType ?? null : null,
                discountValue: hasDiscount ? price(p.discountValue) : 0,
                discountAmount: original - total,
                finalPrice: total,
                extraFee: 0,
                totalPrice: total,
                paymentMethod: method,
                termsAccepted: true,
                termsVersion: terms.version
            });
            if (!validId(data?.bookingId))
                throw new Error("Booking Service chưa trả về mã đơn hợp lệ. Kiểm tra lịch sử trước khi thử lại.");
            setResult({
                bookingId: Number(data.bookingId), status: String(data.status || "PENDING"), totalPrice: data.totalPrice != null && Number.isFinite(Number(data.totalPrice)) ? Number(data.totalPrice) : undefined
            });
            setLiveStatus(String(data.status || "PENDING").toUpperCase());
            setPaymentStatus(String(data.paymentStatus || (method === "SEPAY" ? "UNPAID" : "")).toUpperCase());
        }
        catch (e) {
            Alert.alert("Không thể xác nhận đặt dịch vụ", errorText(e, "Vui lòng kiểm tra lịch sử đơn trước khi thử lại."));
        }
        finally {
            submitLock.current = false;
            setSubmitting(false);
        }
    };
    const paid = ["PAID", "SUCCESS"].includes(paymentStatus), expired = ["EXPIRED", "FAILED", "CANCELLED", "REFUNDED"].includes(paymentStatus), closed = ["CANCELLED", "REJECTED", "BOOM"].includes(liveStatus);
    const paymentRemaining = paymentDeadline === null
        ? null
        : Math.max(0, Math.ceil((paymentDeadline - paymentClock) / 1000));
    const deadlineReached = paymentRemaining === 0;
    const paymentUnavailable = expired || closed || (!paid && deadlineReached);
    const showPay = method === "SEPAY" && !paid && !paymentUnavailable &&
        ["UNPAID", "PENDING", "PENDING_PAYMENT"].includes(paymentStatus);
    const countdownLabel = paymentRemaining === null
        ? "--:--"
        : `${String(Math.floor(paymentRemaining / 60)).padStart(2, "0")}:${String(paymentRemaining % 60).padStart(2, "0")}`;
    const countdownColor = paymentRemaining !== null && paymentRemaining <= 60
        ? "#DC2626"
        : "#D97706";

    const openPayment = () => {
        if (!showPay || paymentDeadline === null || paymentDeadline <= Date.now()) {
            setPaymentClock(Date.now());
            return;
        }
        setPaymentOpen(true);
    };
    if (result)
        return <UserLayout backgroundColor="#F5F8FC">
            <View className="flex-1">
                <View className="h-12 flex-row items-center border-b border-slate-200 bg-white px-3">
                    <Text className="flex-1 text-[17px] font-semibold text-[#2F416D]">Kết quả đặt dịch vụ</Text>
                    <Text className="mr-3 text-[12px] text-[#64748B]">#{result.bookingId}</Text>
                    <NotificationBellButton />
                </View>
                <ScrollView className="flex-1">
                    <View className="items-center bg-white px-4 py-5">
                        {paymentUnavailable ? <AlertCircle
                            size={32}
                            color="#DC2626"
                        /> : paid || method === "CASH" ? <Check
                            size={32}
                            color="#059669"
                        /> : <Clock
                            size={32}
                            color={C}
                        />}
                        <Text className="mt-2 text-[18px] font-bold text-[#2F416D]">
                            {paymentUnavailable ? "Đơn không còn khả dụng để thanh toán" : paid ? "Thanh toán thành công" : method === "SEPAY" ? "Đơn đã được tạo" : "Đặt dịch vụ thành công"}
                        </Text>
                        <Text className="mt-2 text-center text-[12px] leading-5 text-[#64748B]">
                            {paymentUnavailable ? "Xem lịch sử để kiểm tra trạng thái mới nhất." : showPay ? "Vui lòng thanh toán trong thời hạn của đơn." : "Theo dõi trạng thái đơn trong lịch sử đặt dịch vụ."}
                        </Text>
                    </View>
                    <Section
                        title="Thông tin đơn"
                        icon={ReceiptText}
                    >
                        <Row
                            label="Dịch vụ"
                            value={p.serviceName}
                        />
                        <Row
                            label="Gói dịch vụ"
                            value={p.packageName}
                        />
                        <Row
                            label="Khách hàng"
                            value={name}
                        />
                        <Row
                            label="Số điện thoại"
                            value={phone}
                        />
                        <Row
                            label="Email"
                            value={email}
                        />
                        <Row
                            label="Hình thức"
                            value={type === "INSTANT" ? "Đặt ngay" : "Đặt lịch"}
                        />
                        {scheduledTime && <Row
                            label="Thời gian"
                            value={`${day} · ${time}`}
                        />}
                        <Row
                            label="Địa chỉ"
                            value={location?.serviceAddress || ""}
                        />
                        {!!location?.addressNote && <Row
                            label="Hướng dẫn tìm nhà"
                            value={location.addressNote}
                        />}
                        {!!note && <Row
                            label="Ghi chú"
                            value={note}
                        />}
                        <Row
                            label="Tổng thanh toán"
                            value={money(result.totalPrice ?? total)}
                            red
                        />
                        <Row
                            label="Tình trạng đơn"
                            value={({
                PENDING_PAYMENT: "Chờ thanh toán", PENDING: "Chờ nhà cung cấp xác nhận", ASSIGNED: "Đã phân công", ON_THE_WAY: "Đang di chuyển", ARRIVAL_CONFIRMING: "Chờ xác nhận đã gặp", ARRIVED: "Đã đến", START_WORK_CONFIRMING: "Chờ xác nhận bắt đầu", IN_PROGRESS: "Đang thực hiện", COMPLETION_CONFIRMING: "Chờ xác nhận hoàn thành", CANCELLED: "Đã hủy", REJECTED: "Đã từ chối", BOOM: "Đơn không còn hiệu lực", CONFIRMED: "Đã xác nhận", COMPLETED: "Hoàn thành"
            } as Record<string, string>)[liveStatus] || liveStatus || "Đang kiểm tra"}
                        />
                        <Row
                            label="Thanh toán"
                            value={method === "CASH" ? "Thanh toán khi hoàn thành" : paid ? "Đã thanh toán" : expired ? ({
                EXPIRED: "Đã hết hạn", FAILED: "Thất bại", CANCELLED: "Đã hủy", REFUNDED: "Đã hoàn tiền"
            } as Record<string, string>)[paymentStatus] : ["PENDING", "UNPAID", "PENDING_PAYMENT"].includes(paymentStatus) ? "Chờ thanh toán" : "Đang kiểm tra"}
                        />
                    </Section>
                </ScrollView>
                <View
                    className="gap-2 border-t border-slate-200 bg-white px-3"
                    style={{
                paddingTop: 12,
                paddingBottom: Math.max(insets.bottom, 12),
            }}
                >
                    {/* Thời gian thanh toán còn lại */}
                    {showPay && (
                        <View className="flex-row items-center justify-center gap-1.5 pb-1">
                            <Clock
                                size={15}
                                color={countdownColor}
                            />

                            <Text
                                className="text-[12px] font-semibold"
                                style={{
                                    color: countdownColor,
                                    fontVariant: ["tabular-nums"],
                                }}
                            >
                                {paymentRemaining === null
                                    ? "Đang kiểm tra thời hạn thanh toán..."
                                    : `Thời gian thanh toán còn lại: ${countdownLabel}`}
                            </Text>
                        </View>
                    )}

                    {/* Thông báo hết hạn thanh toán */}
                    {method === "SEPAY" &&
                        !paid &&
                        !expired &&
                        !closed &&
                        deadlineReached && (
                            <Text className="text-center text-[12px] font-semibold text-red-600">
                                Đã hết thời gian thanh toán
                            </Text>
                        )}

                    {/* Các nút thao tác */}
                    <View className="flex-row items-center gap-2">
                        <View className="flex-1">
                            <Button
                                secondary
                                label="Xem chi tiết đơn đặt"
                                onPress={() =>
                                    navigation.replace("UserBookingDetail", {
                                        bookingId: result.bookingId,
                                    })
                                }
                            />
                        </View>

                        {showPay && (
                            <View className="flex-1">
                                <Button
                                    label="Thanh toán ngay"
                                    disabled={paymentRemaining === null}
                                    onPress={openPayment}
                                />
                            </View>
                        )}
                    </View>
                </View>
                <PaymentQrModal
                    open={paymentOpen}
                    bookingId={result.bookingId}
                    onClose={() => setPaymentOpen(false)}
                    onPaid={() => {
                setPaymentStatus("PAID");
                setPaymentOpen(false);
            }}
                />
            </View>
        </UserLayout>;
    return <UserLayout backgroundColor="#F5F8FC">
        <View className="flex-1">
            <View className="h-12 flex-row items-center gap-2 border-b border-slate-200 bg-white px-3">
                <Pressable
                    disabled={submitting}
                    hitSlop={10}
                    onPress={() => navigation.goBack()}
                >
                    <ArrowLeft
                        size={21}
                        color={C}
                    />
                </Pressable>
                <Text className="flex-1 text-[17px] font-semibold text-[#2F416D]">Đặt dịch vụ</Text>
                {!submitting && <NotificationBellButton />}
            </View>
            <ScrollView
                className="flex-1"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                pointerEvents={submitting ? "none" : "auto"}
            >
                <View className="border-b border-slate-200 bg-white px-3 py-3">
                    <View className="mb-2 flex-row items-center gap-2">
                        <Store
                            size={15}
                            color="#587C8D"
                        />
                        <Text className="text-[12px] text-[#64748B]">
                            {p.providerName || "Nhà cung cấp"}
                        </Text>
                    </View>
                    <View className="flex-row gap-3">
                        {uri && !imageError ? <Image
                            source={{
                uri
            }}
                            onError={() => setImageError(true)}
                            className="h-20 w-20 rounded-md bg-slate-100"
                            resizeMode="cover"
                        /> : <View className="h-20 w-20 items-center justify-center rounded-md bg-slate-100">
                            <Store
                                size={24}
                                color="#94A3B8"
                            />
                        </View>}
                        <View className="flex-1">
                            <Text className="text-[14px] font-semibold leading-5 text-[#2F416D]">
                                {p.serviceName}
                            </Text>
                            <Text className="mt-1 text-[12px] text-[#64748B]">{p.packageName} · {duration || "--"} phút</Text>
                            {!!p.packageDescription && <Text
                                numberOfLines={2}
                                className="mt-1 text-[11px] text-[#8292AB]"
                            >
                                {p.packageDescription}
                            </Text>}
                            <View className="mt-2 flex-row justify-end gap-2">
                                {hasDiscount && <Text className="text-[11px] text-slate-400 line-through">
                                    {money(original)}
                                </Text>}
                                <Text className="text-[15px] font-bold text-red-500">
                                    {money(total)}
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>
                <Section
                    title="Hình thức đặt dịch vụ"
                    icon={CalendarDays}
                >
                    <View className="flex-row gap-1 rounded-lg bg-[#F1F4F8] p-1">
                        {(["INSTANT", "SCHEDULED"] as const).map(v => <Pressable
                            disabled={submitting || (v === "INSTANT" && !instantAllowed)}
                            key={v}
                            onPress={() => {
                if (type !== v) {
                    setType(v);
                    setTime("");
                }
            }}
                            className={`min-h-[40px] flex-1 flex-row items-center justify-center gap-2 rounded-md ${type === v ? "bg-[#2F416D]" : ""} ${v === "INSTANT" && !instantAllowed ? "opacity-50" : ""}`}
                        >
                            {v === "INSTANT" ? <Zap
                                size={16}
                                color={type === v ? "white" : C}
                            /> : <CalendarDays
                                size={16}
                                color={type === v ? "white" : C}
                            />}
                            <Text className={`text-[12px] font-semibold ${type === v ? "text-white" : "text-[#2F416D]"}`}>
                                {v === "INSTANT" ? "Đặt ngay" : "Đặt lịch trước"}
                            </Text>
                        </Pressable>)}
                    </View>
                    {instant.key !== instantKey || instant.state === "loading" ? <Skeleton /> : <Message text={instant.message}/>}
                    {instant.state === "error" && <Button
                        secondary
                        label="Kiểm tra lại khả dụng"
                        onPress={() => setInstantRetry(v => v + 1)}
                    />}
                    {type === "INSTANT" ? <View className="mt-2 flex-row items-center gap-1.5">
                        <Info
                            size={13}
                            color="#587C8D"
                        />
                        <Text className="flex-1 text-[11px] text-[#64748B]">Yêu cầu thực hiện dịch vụ sớm nhất.</Text>
                    </View> : <View className="mt-3">
                        <View className="flex-row items-center justify-between">
                            <Pressable
                                disabled={dateKey(month) <= dateKey(new Date(businessCalendarDate().getFullYear(), businessCalendarDate().getMonth(), 1)) || submitting}
                                onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                                className="p-2"
                            >
                                <ChevronLeft
                                    size={18}
                                    color={C}
                                />
                            </Pressable>
                            <Text className="text-[13px] text-[#2F416D]">Tháng {month.getMonth() + 1}, {month.getFullYear()}</Text>
                            <Pressable
                                disabled={submitting}
                                onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                                className="p-2"
                            >
                                <ChevronRight
                                    size={18}
                                    color={C}
                                />
                            </Pressable>
                        </View>
                        <View className="flex-row flex-wrap">
                            {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map(d => <View
                                key={d}
                                style={{
                    width: "14.2857%"
                }}
                                className="items-center py-2"
                            >
                                <Text className="text-[11px] text-slate-400">
                                    {d}
                                </Text>
                            </View>)}
                            {calendar.map((d, i) => {
                const key = d ? dateKey(new Date(month.getFullYear(), month.getMonth(), d)) : "";
                const disabled = !d || key < businessDayKey() || submitting;
                return <View
                                key={i}
                                style={{
                        width: "14.2857%"
                    }}
                                className="items-center py-0.5"
                            >
                                <Pressable
                                    disabled={disabled}
                                    onPress={() => {
                        setDay(key);
                        setTime("");
                    }}
                                    className={`h-9 w-9 items-center justify-center rounded-full ${day === key && d ? "bg-[#2F416D]" : ""}`}
                                >
                                    <Text className={`text-[12px] ${disabled ? "text-slate-300" : day === key ? "text-white" : "text-[#2F416D]"}`}>
                                        {d || ""}
                                    </Text>
                                </Pressable>
                            </View>;
            })}
                        </View>
                        <Text className="mb-2 mt-3 text-[13px] font-semibold text-[#2F416D]">Giờ bắt đầu</Text>
                        {providerType === "ORGANIZATION" && day && slotData.state === "loading" ? <Skeleton rows={4}/> : <View className="flex-row flex-wrap">
                            {slots.map(t => {
                    const disabled = submitting || !validSlot(day, t, duration) || (providerType === "ORGANIZATION" && !(slotData.key === slotKey && slotData.state === "ready" && slotData.values.includes(t)));
                    return <View
                                key={t}
                                style={{
                            width: "25%"
                        }}
                                className="p-1"
                            >
                                <Pressable
                                    disabled={disabled}
                                    onPress={() => setTime(t)}
                                    className={`items-center rounded-md border py-2.5 ${disabled ? "border-slate-100 bg-slate-50" : time === t ? "border-[#2F416D] bg-[#2F416D]" : "border-slate-200"}`}
                                >
                                    <Text className={`text-[12px] ${disabled ? "text-slate-300" : time === t ? "text-white" : "text-[#2F416D]"}`}>
                                        {t}
                                    </Text>
                                </Pressable>
                            </View>;
                })}
                        </View>}
                        {providerType === "ORGANIZATION" && day && slotData.state === "error" && <Button
                            secondary
                            label="Tải lại khung giờ"
                            onPress={() => setSlotRetry(v => v + 1)}
                        />}
                        {!!scheduledTime && <View className="mt-2 rounded-md bg-[#F1F5F9] px-3 py-2">
                            <View className="flex-row items-center gap-2">
                                <Clock
                                    size={15}
                                    color={C}
                                />
                                <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">{time} – {mins(time) + duration === 1440 ? "00:00 hôm sau" : clock(mins(time) + duration)}</Text>
                                <Text className="text-[11px] text-[#64748B]">{duration} phút</Text>
                            </View>
                            <Text className="mt-1 text-[11px] text-[#587C8D]">Thời gian dự kiến · {day.split("-").reverse().join("/")}</Text>
                        </View>}
                        {schedule.state === "loading" ? <Skeleton /> : <Message
                            text={schedule.key === scheduleKey ? schedule.message : undefined}
                            ok={schedule.state === "allowed"}
                        />}
                        {schedule.state === "error" && <Button
                            secondary
                            label="Kiểm tra lại lịch"
                            onPress={() => setScheduleRetry(v => v + 1)}
                        />}
                    </View>}
                </Section>
                <Section
                    title="Thông tin liên hệ"
                    icon={UserRound}
                >
                    {[{
                label: "Họ và tên",
                value: name,
                set: setName,
                kind: "default" as const
            }, {
                label: "Số điện thoại",
                value: phone,
                set: setPhone,
                kind: "phone-pad" as const
            }, {
                label: "Email",
                value: email,
                set: setEmail,
                kind: "email-address" as const
            }].map(x => <View
                        key={x.label}
                        className="mb-2"
                    >
                        <Text className="mb-1 text-[11px] text-[#64748B]">
                            {x.label}
                        </Text>
                        <TextInput
                            editable={!submitting}
                            value={x.value}
                            onChangeText={x.set}
                            keyboardType={x.kind}
                            autoCapitalize="none"
                            className="min-h-[40px] rounded-md border border-[#DCE5F1] px-3 text-[13px] text-[#2F416D]"
                        />
                    </View>)}
                </Section>
                <Section
                    title="Địa điểm thực hiện"
                    icon={MapPin}
                >
                    {validLocation(location) ? (<Pressable
                        disabled={submitting}
                        onPress={() => setLocationOpen(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Thay đổi địa điểm thực hiện dịch vụ"
                        className="relative h-36 overflow-hidden rounded-md bg-slate-100 active:opacity-90"
                    >
                        {/* Không giữ WebView xem trước khi mở bản đồ chọn địa chỉ. */}
                        {focused && !locationOpen ? (
                            <View
                                pointerEvents="none"
                                style={{ flex: 1 }}
                            >
                                <OceanOsmMap
                                    center={{
                                        latitude: location.latitude,
                                        longitude: location.longitude,
                                    }}
                                    gps={{
                                        latitude: location.latitude,
                                        longitude: location.longitude,
                                    }}
                                    zoom={16}
                                    interactive={false}
                                />
                            </View>
                        ) : (
                            <View className="flex-1 items-center justify-center">
                                <MapPin size={24} color={C} />
                            </View>
                        )}
                    </Pressable>) : gpsLoading ? (<Pressable
                        disabled={submitting}
                        onPress={() => setLocationOpen(true)}
                        className="h-28 justify-center rounded-md bg-slate-50 px-3"
                    >
                        <Skeleton rows={3}/>
                    </Pressable>) : null}
                    <View className="mt-2 flex-row items-start gap-2">
                        <MapPin
                            size={17}
                            color={C}
                        />
                        <Text className="flex-1 text-[12px] leading-5 text-[#475569]">
                            {location?.serviceAddress || (gpsLoading ? "Đang xác định địa chỉ..." : "Chưa chọn địa chỉ.")}
                        </Text>
                        <Pressable
                            disabled={submitting}
                            onPress={() => setLocationOpen(true)}
                        >
                            <Text className="text-[12px] text-blue-600">
                                {location ? "Thay đổi" : "Chọn địa chỉ"}
                            </Text>
                        </Pressable>
                    </View>
                    {!location && <Message text={gpsError}/>}
                    {!!location?.addressNote && <Message
                        text={`Hướng dẫn tìm nhà: ${location.addressNote}`}
                        ok
                    />}
                    {areaKey && (area.key !== areaKey || area.state === "loading") ? <Skeleton /> : <Message
                        text={area.key === areaKey ? area.message : undefined}
                        ok={area.state === "allowed"}
                    />}
                    {area.state === "error" && <Button
                        secondary
                        label="Kiểm tra lại địa chỉ"
                        onPress={() => setAreaRetry(v => v + 1)}
                    />}
                    <ServiceAreas
                        providerId={providerId}
                        outside={!!areaKey && area.key === areaKey && area.state === "blocked"}
                    />
                </Section>
                <Section
                    title="Ghi chú (không bắt buộc)"
                    icon={PenLine}
                >
                    <TextInput
                        editable={!submitting}
                        multiline
                        maxLength={300}
                        value={note}
                        onChangeText={setNote}
                        textAlignVertical="top"
                        placeholder="Nhập lưu ý cho nhà cung cấp..."
                        placeholderTextColor="#94A3B8"
                        className="min-h-[70px] rounded-md border border-[#DCE5F1] p-2 text-[13px] text-[#2F416D]"
                    />
                    <Text className="mt-1 text-right text-[10px] text-slate-400">{note.length}/300</Text>
                </Section>
                <Section
                    title="Phương thức thanh toán"
                    icon={Wallet}
                >
                    {repLoading ? <Skeleton rows={4}/> : <>
                        {([{
                    id: "CASH",
                    label: "Thanh toán khi hoàn thành",
                    desc: "Trả tiền mặt sau khi dịch vụ hoàn tất",
                    Icon: Wallet
                }, {
                    id: "SEPAY",
                    label: "Chuyển khoản ngân hàng",
                    desc: "Quét mã QR và chuyển khoản qua SePay",
                    Icon: CreditCard
                }] as const).map(({ id, label, desc, Icon }) => {
                const disabled = submitting || (id === "CASH" && reputation?.codAllowed !== true);
                return <Pressable
                            disabled={disabled}
                            key={id}
                            onPress={() => setMethod(id)}
                            className={`mb-2 flex-row items-center gap-3 rounded-md border p-3 ${disabled ? "border-slate-100 opacity-50" : method === id ? "border-[#587C8D] bg-[#F5F8FC]" : "border-slate-200"}`}
                        >
                            <Icon
                                size={18}
                                color={C}
                            />
                            <View className="flex-1">
                                <Text className="text-[13px] font-semibold text-[#2F416D]">
                                    {label}
                                </Text>
                                <Text className="mt-0.5 text-[11px] text-[#64748B]">
                                    {desc}
                                </Text>
                            </View>
                            <View className={`h-4 w-4 items-center justify-center rounded-full border ${method === id ? "border-[#2F416D]" : "border-slate-300"}`}>
                                {method === id && <View className="h-2 w-2 rounded-full bg-[#2F416D]"/>}
                            </View>
                        </Pressable>;
            })}
                    </>}
                    <Message text={repError}/>
                    {!!repError && <Button
                        secondary
                        label="Kiểm tra lại"
                        onPress={() => setRepRetry(v => v + 1)}
                    />}
                    {reputation?.codAllowed === false && <Message text={`Điểm uy tín ${reputation.reputationScore ?? "--"}/100. Bạn cần ít nhất 70 điểm để thanh toán tiền mặt.`}/>}
                    {reputation?.bookingBlocked && <Message text={`Tài khoản đang bị tạm khóa đặt dịch vụ${reputation.bookingBlockedUntil ? ` đến ${apiDate(reputation.bookingBlockedUntil).toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE })}` : ""}.`}/>}
                </Section>
                <Section
                    title="Chi tiết thanh toán"
                    icon={ReceiptText}
                >
                    <Row
                        label="Giá gốc"
                        value={money(original)}
                    />
                    <Row
                        label="Khuyến mãi"
                        value={hasDiscount ? `-${money(original - total)}` : money(0)}
                    />
                    <Row
                        label="Tổng thanh toán"
                        value={money(total)}
                        red
                    />
                    {termsLoading ? <Skeleton /> : <Pressable
                        disabled={submitting}
                        onPress={() => setTermsOpen(true)}
                        className="mt-3 flex-row items-start gap-2 border-t border-slate-100 pt-3"
                    >
                        <View className={`h-5 w-5 items-center justify-center rounded border ${termsOk ? "border-[#2F416D] bg-[#2F416D]" : "border-slate-300"}`}>
                            {termsOk && <Check
                                size={15}
                                color="white"
                            />}
                        </View>
                        <Text className="flex-1 text-[12px] leading-5 text-[#64748B]">Tôi đã đọc và đồng ý với <Text className="text-blue-600 underline">điều khoản đặt dịch vụ</Text> của Ocean.</Text>
                    </Pressable>}
                    <Message text={termsError}/>
                    {!!termsError && <Button
                        secondary
                        label="Tải lại điều khoản"
                        onPress={() => setTermsRetry(v => v + 1)}
                    />}
                    {!validData && <Message text="Thông tin dịch vụ, giá hoặc thời lượng không hợp lệ."/>}
                    {!["INDIVIDUAL", "ORGANIZATION"].includes(providerType) && <Message text="Thiếu loại nhà cung cấp. Vui lòng quay lại trang dịch vụ."/>}
                </Section>
            </ScrollView>
            <View
                className="flex-row items-center gap-3 border-t border-slate-200 bg-white px-3"
                style={{
            paddingTop: 12,
            paddingBottom: Math.max(insets.bottom, 12),
        }}
            >
                <View className="flex-1">
                    <Text className="text-[11px] text-[#64748B]">Tổng thanh toán</Text>
                    <Text className="mt-1 text-[18px] font-bold text-red-500">
                        {money(total)}
                    </Text>
                </View>
                <View className="flex-[1.45]">
                    <Button
                        label={submitting ? "Đang gửi yêu cầu..." : "Xác nhận đặt dịch vụ"}
                        disabled={!canSubmit}
                        onPress={() => void submit()}
                    />
                </View>
            </View>
            <BookingLocationModal
                open={locationOpen}
                initialLocation={location}
                onClose={() => setLocationOpen(false)}
                onConfirm={confirmLocation}
            />
            <BookingTermsModal
                open={termsOpen}
                terms={terms}
                loading={termsLoading}
                error={termsError}
                accepted={termsOk}
                onClose={() => setTermsOpen(false)}
                onRetry={() => setTermsRetry(v => v + 1)}
                onAgree={() => {
            if (terms?.version && terms.content && !termsLoading && !termsError) {
                setAgreed(true);
                setTermsOpen(false);
            }
        }}
            />
        </View>
    </UserLayout>;
}
