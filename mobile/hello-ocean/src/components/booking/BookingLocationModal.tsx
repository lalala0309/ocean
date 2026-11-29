import React, { useEffect, useRef, useState } from "react";
import { Animated, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import OceanOsmMap from "../user/map/OceanOsmMap";
import * as Location from "expo-location";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Check, ChevronRight, CircleHelp, MapPin, Navigation2, Search, X } from "lucide-react-native";
import { autocompleteAddress, getPlaceDetail, reverseGeocode, type AddressSuggestion } from "../../api/GeocodingApi";
export type BookingLocation = {
    latitude: number;
    longitude: number;
    serviceAddress: string;
    addressNote: string;
};
type Point = Pick<BookingLocation, "latitude" | "longitude">;
type Props = {
    open: boolean;
    initialLocation?: BookingLocation | null;
    onClose: () => void;
    onConfirm: (location: BookingLocation) => void;
};
const GPS_KEY = "userLocation";
const DEFAULT_CENTER: Point = { latitude: 21.02851, longitude: 105.85244 };
const validPoint = (p: Point | null | undefined): p is Point => p != null && p.latitude != null && p.longitude != null && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)) && Math.abs(Number(p.latitude)) <= 90 && Math.abs(Number(p.longitude)) <= 180;
const normalize = (p: Point): Point => ({ latitude: Number(p.latitude), longitude: Number(p.longitude) });
const addressOf = (d: {
    formattedAddress?: string | null;
    address?: string | null;
    description?: string | null;
    name?: string | null;
} | null | undefined) => String(d?.formattedAddress || d?.address || d?.description || d?.name || "").trim();
const samePoint = (a: Point | null, b: Point | null) => !!a && !!b && a.latitude === b.latitude && a.longitude === b.longitude;
function distance(a: Point, b: Point) { const r = Math.PI / 180; const h = Math.sin((b.latitude - a.latitude) * r / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin((b.longitude - a.longitude) * r / 2) ** 2; return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(h))); }
async function readGps(): Promise<Point | null> { try {
    const p = JSON.parse(await AsyncStorage.getItem(GPS_KEY) || "null");
    return validPoint(p) ? normalize(p) : null;
}
catch {
    return null;
} }
function Skeleton() { const opacity = useRef(new Animated.Value(.4)).current; useEffect(() => { const a = Animated.loop(Animated.sequence([Animated.timing(opacity, { toValue: 1, duration: 650, useNativeDriver: true, isInteraction: false }), Animated.timing(opacity, { toValue: .4, duration: 650, useNativeDriver: true, isInteraction: false })])); a.start(); return () => a.stop(); }, [opacity]); return <Animated.View style={{ opacity }} className="gap-2 py-2"><View className="h-3 w-full rounded bg-slate-200"/><View className="h-3 w-[65%] rounded bg-slate-200"/></Animated.View>; }
function Picker({ initialLocation, onClose, onConfirm }: Omit<Props, "open">) {
    const initial = validPoint(initialLocation) ? normalize(initialLocation) : null;
    const [point, setPoint] = useState<Point | null>(initial);
    const [address, setAddress] = useState(initialLocation?.serviceAddress || "");
    const [note, setNote] = useState(initialLocation?.addressNote || "");
    const [gps, setGps] = useState<Point | null>(null);
    const [gpsAddress, setGpsAddress] = useState("");
    const [gpsCached, setGpsCached] = useState(false);
    const [query, setQuery] = useState("");
    const [focused, setFocused] = useState(false);
    const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
    const [searching, setSearching] = useState(false);
    const [resolving, setResolving] = useState(false);
    const [locating, setLocating] = useState(false);
    const [loadingPlace, setLoadingPlace] = useState(false);
    const [error, setError] = useState("");
    const [searchError, setSearchError] = useState("");
    const [help, setHelp] = useState(false);
    const [availableHeight, setAvailableHeight] = useState(700);
    const compact = availableHeight < 460;
    const mounted = useRef(true);
    const selected = useRef<Point | null>(initial);
    const gpsRef = useRef<Point | null>(null);
    const gpsAddressRef = useRef("");
    const selectionVersion = useRef(0);
    const gpsVersion = useRef(0);
    const searchVersion = useRef(0);
    const reverse = useRef<AbortController | null>(null);
    const search = useRef<AbortController | null>(null);
    const detail = useRef<AbortController | null>(null);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const queryRef = useRef("");
    const closeSearch = () => { ++searchVersion.current; search.current?.abort(); if (timer.current)
        clearTimeout(timer.current); setFocused(false); setSuggestions([]); setSearching(false); setSearchError(""); Keyboard.dismiss(); };
    const cancelSelection = () => { ++selectionVersion.current; reverse.current?.abort(); detail.current?.abort(); setResolving(false); setLoadingPlace(false); };
    const selectPoint = async (p: Point, known = "") => {
        if (!validPoint(p) || !mounted.current)
            return;
        cancelSelection();
        const version = selectionVersion.current;
        const next = normalize(p);
        selected.current = next;
        setPoint(next);
        setAddress(known.trim());
        setError("");
        closeSearch();
        if (known.trim()) {
            if (samePoint(gpsRef.current, next)) {
                gpsAddressRef.current = known.trim();
                setGpsAddress(known.trim());
            }
            return;
        }
        const controller = new AbortController();
        reverse.current = controller;
        setResolving(true);
        try {
            const result = await reverseGeocode({ ...next, signal: controller.signal });
            if (!mounted.current || controller.signal.aborted || version !== selectionVersion.current)
                return;
            const text = addressOf(result);
            setAddress(text);
            if (!text)
                setError("Không tìm được địa chỉ tại vị trí này. Hãy thử chọn điểm gần đó.");
            if (samePoint(gpsRef.current, next)) {
                gpsAddressRef.current = text;
                setGpsAddress(text);
            }
        }
        catch {
            if (mounted.current && !controller.signal.aborted && version === selectionVersion.current)
                setError("Không lấy được địa chỉ. Vui lòng thử lại.");
        }
        finally {
            if (mounted.current && version === selectionVersion.current)
                setResolving(false);
        }
    };
    const requestGps = async (automatic = false) => {
        const id = ++gpsVersion.current;
        const start = selectionVersion.current;
        const active = () => mounted.current && id === gpsVersion.current;
        setLocating(true);
        setError("");
        let timeout: ReturnType<typeof setTimeout> | undefined;
        try {
            const permission = await Location.requestForegroundPermissionsAsync();
            if (!active())
                return;
            if (permission.status !== "granted")
                throw new Error("Chưa cấp quyền vị trí.");
            if (!await Location.hasServicesEnabledAsync())
                throw new Error("Vui lòng bật định vị.");
            const result = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), new Promise<never>((_, reject) => { timeout = setTimeout(() => reject(new Error("Hết thời gian định vị.")), 12000); })]);
            if (!active())
                return;
            const candidate = normalize(result.coords);
            if (!validPoint(candidate))
                throw new Error("GPS không hợp lệ.");
            const previous = gpsRef.current;
            const accuracy = result.coords.accuracy;
            const fallback = !!previous && accuracy != null && (accuracy > 500 || (distance(previous, candidate) > 1000 && accuracy > 100));
            const accepted = fallback && previous ? previous : candidate;
            gpsRef.current = accepted;
            setGps(accepted);
            setGpsCached(fallback);
            if (!fallback) {
                gpsAddressRef.current = "";
                setGpsAddress("");
                void AsyncStorage.setItem(GPS_KEY, JSON.stringify(accepted)).catch(() => { });
            }
            if (start === selectionVersion.current && (!automatic || !initial)) {
                await selectPoint(accepted, gpsAddressRef.current);
                if (fallback && active())
                    setError("Đang dùng GPS gần nhất do vị trí mới chưa đủ chính xác. Hãy kiểm tra lại ghim.");
            }
        }
        catch {
            if (!active())
                return;
            const previous = gpsRef.current;
            if (previous && start === selectionVersion.current) {
                setGpsCached(true);
                await selectPoint(previous, gpsAddressRef.current);
                if (active())
                    setError("GPS chưa cập nhật. Hãy kiểm tra vị trí gần nhất trên bản đồ.");
            }
            else if (start === selectionVersion.current)
                setError("Không lấy được GPS. Bạn vẫn có thể tìm kiếm hoặc chọn trên bản đồ.");
        }
        finally {
            if (timeout)
                clearTimeout(timeout);
            if (active())
                setLocating(false);
        }
    };
    useEffect(() => { mounted.current = true; const start = selectionVersion.current; void (async () => { const saved = await readGps(); if (!mounted.current)
        return; if (saved) {
        gpsRef.current = saved;
        setGps(saved);
        setGpsCached(true);
    } if (!initial && start === selectionVersion.current) {
        if (saved) {
            void selectPoint(saved);
        }
        void requestGps(true);
    }
    else if (initial && !initialLocation?.serviceAddress && start === selectionVersion.current) {
        void selectPoint(initial);
    } })(); return () => { mounted.current = false; ++gpsVersion.current; ++selectionVersion.current; ++searchVersion.current; reverse.current?.abort(); detail.current?.abort(); search.current?.abort(); if (timer.current)
        clearTimeout(timer.current); }; }, []);

    const fetchSuggestions = async (text: string): Promise<AddressSuggestion[]> => { const version = ++searchVersion.current; search.current?.abort(); const controller = new AbortController(); search.current = controller; setSearching(true); setSearchError(""); try {
        const items = await autocompleteAddress({ input: text, latitude: selected.current?.latitude, longitude: selected.current?.longitude, signal: controller.signal });
        if (!mounted.current || controller.signal.aborted || version !== searchVersion.current || queryRef.current.trim() !== text)
            return [];
        const result = Array.isArray(items) ? items : [];
        setSuggestions(result);
        return result;
    }
    catch {
        if (mounted.current && !controller.signal.aborted && version === searchVersion.current)
            setSearchError("Không tìm được địa chỉ. Vui lòng thử lại.");
        return [];
    }
    finally {
        if (mounted.current && version === searchVersion.current)
            setSearching(false);
    } };
    const changeQuery = (text: string) => { queryRef.current = text; setQuery(text); setFocused(true); ++searchVersion.current; search.current?.abort(); if (timer.current)
        clearTimeout(timer.current); setSuggestions([]); setSearchError(""); setSearching(false); if (loadingPlace) {
        cancelSelection();
    } if (text.trim().length >= 2) {
        setSearching(true);
        timer.current = setTimeout(() => { void fetchSuggestions(text.trim()); }, 350);
    } };
    const chooseSuggestion = async (item: AddressSuggestion) => { if (!item.placeId)
        return; closeSearch(); cancelSelection(); const version = selectionVersion.current; const controller = new AbortController(); detail.current = controller; setLoadingPlace(true); setError(""); try {
        const data = await getPlaceDetail(item.placeId, controller.signal);
        if (!mounted.current || controller.signal.aborted || version !== selectionVersion.current)
            return;
        if (!validPoint(data))
            throw new Error("Không tìm thấy tọa độ địa điểm.");
        const text = item.description || addressOf(data) || item.mainText || "";
        queryRef.current = text;
        setQuery(text);
        await selectPoint(data, addressOf(data) || item.description || item.mainText || "");
    }
    catch (e) {
        if (mounted.current && !controller.signal.aborted && version === selectionVersion.current)
            setError(e instanceof Error ? e.message : "Không thể tìm thấy vị trí địa điểm.");
    }
    finally {
        if (mounted.current && version === selectionVersion.current)
            setLoadingPlace(false);
    } };
    const submitSearch = async () => { const text = queryRef.current.trim(); if (text.length < 2 || loadingPlace)
        return; if (timer.current)
        clearTimeout(timer.current); setFocused(true); const items = await fetchSuggestions(text); if (!mounted.current || queryRef.current.trim() !== text)
        return; const first = items.find(i => i.placeId); if (first)
        void chooseSuggestion(first); };
    const backToGps = () => { closeSearch(); if (gpsRef.current) {
        void selectPoint(gpsRef.current, gpsAddressRef.current);
    }
    else
        void requestGps(); };
    useEffect(() => {
        const subscription = Keyboard.addListener("keyboardDidHide", () => {
            setFocused(false);
            setSuggestions([]);
        });
        return () => subscription.remove();
    }, []);
    const canConfirm = validPoint(point) && !!address.trim() && address.trim().length <= 500 && !resolving && !loadingPlace;
    return (
        <SafeAreaView edges={["top", "bottom", "left", "right"]} style={{ flex: 1, backgroundColor: "white" }}>
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={{ flex: 1, minHeight: 0 }}
            >
                <View
                    style={{ flex: 1, minHeight: 0, overflow: "hidden" }}
                    onLayout={event => setAvailableHeight(event.nativeEvent.layout.height)}
                >
                    {/* HEADER */}
                    <View className="shrink-0 flex-row items-center border-b border-slate-200 px-3 py-2.5">
                        <MapPin size={20} color="#2F416D" />
                        <View className="ml-2 min-w-0 flex-1">
                            <Text className="text-[15px] font-bold text-[#2F416D]" numberOfLines={2}>
                                Chọn vị trí thực hiện dịch vụ
                            </Text>
                            <Text className="text-[11px] text-[#587C8D]" numberOfLines={1}>
                                Tìm địa chỉ hoặc chọn trên bản đồ
                            </Text>
                        </View>
                        <Pressable onPress={onClose} accessibilityLabel="Đóng" hitSlop={10} className="shrink-0 p-1">
                            <X size={22} color="#64748B" />
                        </Pressable>
                    </View>

                    {/* SEARCH + GPS. On small layouts this section may shrink. */}
                    <View className="px-3 py-2" style={{ flexShrink: 1, minHeight: 0 }}>
                        <View className="shrink-0 rounded-lg border border-[#D9E6F2] bg-white">
                            <Pressable onPress={backToGps} className="flex-row items-center px-3 py-2">
                                <Navigation2 size={17} color="#587C8D" />
                                <View className="ml-2 min-w-0 flex-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">Vị trí của bạn</Text>
                                    {locating ? <Skeleton /> : (
                                        <Text className="text-[11px] text-[#587C8D]" numberOfLines={compact ? 1 : 2}>
                                            {gpsAddress || (gps ? (gpsCached ? "Vị trí GPS gần nhất" : "Nhấn để trở về vị trí GPS") : "Sử dụng vị trí hiện tại")}
                                        </Text>
                                    )}
                                </View>
                                <ChevronRight size={16} color="#94A3B8" />
                            </Pressable>
                            <View className="mx-3 h-px bg-slate-200" />
                            <View className="flex-row items-center px-3 py-1">
                                <Search size={17} color="#587C8D" />
                                <TextInput
                                    value={query}
                                    onChangeText={changeQuery}
                                    onFocus={() => {
                                        setFocused(true);
                                        if (queryRef.current.trim().length >= 2) changeQuery(queryRef.current);
                                    }}
                                    onSubmitEditing={() => void submitSearch()}
                                    placeholder="Tìm đường, địa chỉ, địa điểm..."
                                    placeholderTextColor="#94A3B8"
                                    returnKeyType="search"
                                    autoCorrect={false}
                                    className="ml-2 min-h-[40px] min-w-0 flex-1 text-[13px] text-[#2F416D]"
                                />
                                {!!query && (
                                    <Pressable onPress={() => { changeQuery(""); closeSearch(); }} hitSlop={8}>
                                        <X size={16} color="#94A3B8" />
                                    </Pressable>
                                )}
                                <Pressable
                                    disabled={query.trim().length < 2 || loadingPlace}
                                    onPress={() => void submitSearch()}
                                    className="ml-2 h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2F416D]"
                                >
                                    <Search size={17} color="white" />
                                </Pressable>
                            </View>
                        </View>
                        {focused && query.trim().length >= 2 && (
                            <ScrollView
                                keyboardShouldPersistTaps="handled"
                                nestedScrollEnabled
                                showsVerticalScrollIndicator={false}
                                style={{ maxHeight: compact ? Math.max(48, Math.min(120, availableHeight * 0.28)) : 140, flexGrow: 0, flexShrink: 1 }}
                                className="mt-1 rounded-lg border border-slate-200"
                            >
                                {searching ? <View className="p-3"><Skeleton /><Skeleton /></View> :
                                    searchError ? <Text className="p-3 text-[12px] text-red-600">{searchError}</Text> :
                                    suggestions.length === 0 ? <Text className="p-3 text-[12px] text-slate-500">Không tìm thấy địa chỉ.</Text> :
                                    suggestions.map((item, i) => (
                                        <Pressable key={`${item.placeId}-${i}`} onPress={() => void chooseSuggestion(item)} className="flex-row items-center border-b border-slate-100 px-3 py-2.5">
                                            <MapPin size={16} color="#587C8D" />
                                            <View className="ml-2 min-w-0 flex-1">
                                                <Text className="text-[13px] font-semibold text-[#2F416D]" numberOfLines={2}>{item.mainText || item.description}</Text>
                                                {!!item.secondaryText && <Text className="text-[11px] text-[#587C8D]" numberOfLines={2}>{item.secondaryText}</Text>}
                                            </View>
                                            <ChevronRight size={14} color="#94A3B8" />
                                        </Pressable>
                                    ))}
                            </ScrollView>
                        )}
                    </View>

                    {/* MAP: no fixed minimum height; stays mounted while keyboard is open. */}
                    <View className="relative flex-1 overflow-hidden bg-slate-100" style={{ minHeight: 0 }}>
                        <OceanOsmMap
                            center={point || DEFAULT_CENTER}
                            zoom={point ? 17 : 13}
                            point={point}
                            picking
                            onPick={p => void selectPoint(p)}
                            onDragStart={() => {
                                cancelSelection();
                                setAddress("");
                                setResolving(true);
                            }}
                        />
                        {!compact && (
                            <View className="absolute bottom-4 right-3 items-end gap-2">
                                {help && (
                                    <View className="max-w-[230px] rounded-lg border border-slate-200 bg-white p-3">
                                        <Text className="text-[12px] leading-5 text-[#2F416D]">Nhấn vào bản đồ hoặc nhấn giữ và kéo ghim để chọn vị trí.</Text>
                                    </View>
                                )}
                                <Pressable accessibilityLabel="Hướng dẫn" onPress={() => setHelp(v => !v)} className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white">
                                    <CircleHelp size={21} color="#2F416D" />
                                </Pressable>
                                <Pressable accessibilityLabel="Về vị trí GPS" disabled={locating} onPress={backToGps} className="h-11 w-11 items-center justify-center rounded-full bg-[#2F416D]">
                                    <Navigation2 size={20} color="white" />
                                </Pressable>
                            </View>
                        )}
                    </View>

                    {/* FOOTER. Address can scroll; confirmation stays outside the scroll view. */}
                    <View className="border-t border-slate-200 bg-white px-3 py-2" style={{ flexShrink: 1, minHeight: 0, maxHeight: compact ? Math.max(70, availableHeight * 0.46) : Math.max(130, availableHeight * 0.40) }}>
                        {!(compact && focused) && (
                            <ScrollView
                                keyboardShouldPersistTaps="handled"
                                nestedScrollEnabled
                                showsVerticalScrollIndicator={false}
                                style={{ flexGrow: 0, flexShrink: 1, minHeight: 0 }}
                            >
                                <View className="flex-row items-start">
                                    <MapPin size={20} color="#F97316" />
                                    <View className="ml-2 min-w-0 flex-1">
                                        <Text className="text-[13px] font-semibold text-[#2F416D]">Địa chỉ đang chọn</Text>
                                        {resolving || loadingPlace ? <Skeleton /> : (
                                            <Text className="mt-1 text-[12px] leading-4 text-[#587C8D]">
                                                {address || "Chọn vị trí trên bản đồ để tiếp tục"}
                                            </Text>
                                        )}
                                        {!!error && <Text className="mt-1 text-[11px] text-amber-700">{error}</Text>}
                                        {address.length > 500 && <Text className="text-[11px] text-red-600">Địa chỉ vượt quá 500 ký tự.</Text>}
                                        {!!error && point && !resolving && !loadingPlace && (
                                            <Pressable onPress={() => void selectPoint(point)} className="py-2">
                                                <Text className="text-[12px] text-[#2F416D]">Thử lại</Text>
                                            </Pressable>
                                        )}
                                    </View>
                                </View>
                                <TextInput
                                    value={note}
                                    onChangeText={setNote}
                                    maxLength={300}
                                    placeholder="Hướng dẫn tìm nhà (không bắt buộc)"
                                    placeholderTextColor="#94A3B8"
                                    returnKeyType="done"
                                    onFocus={() => { setFocused(false); setSuggestions([]); }}
                                    className="mt-2 min-h-[40px] rounded-lg border border-slate-200 px-3 text-[12px] text-[#2F416D]"
                                />
                            </ScrollView>
                        )}
                        {compact && focused ? (
                            <Pressable onPress={closeSearch} className="h-10 shrink-0 items-center justify-center rounded-lg border border-slate-200">
                                <Text className="text-[12px] font-semibold text-[#2F416D]">Đóng tìm kiếm</Text>
                            </Pressable>
                        ) : (
                            <Pressable
                                disabled={!canConfirm}
                                accessibilityRole="button"
                                accessibilityState={{ disabled: !canConfirm }}
                                onPress={() => {
                                    if (canConfirm && point) {
                                        Keyboard.dismiss();
                                        onConfirm({ ...point, serviceAddress: address.trim(), addressNote: note.trim() });
                                    }
                                }}
                                className={`mt-2 h-11 shrink-0 flex-row items-center justify-center rounded-lg ${canConfirm ? "bg-[#2F416D]" : "bg-slate-200"}`}
                            >
                                <Check size={17} color={canConfirm ? "white" : "#94A3B8"} />
                                <Text className={`ml-2 text-[13px] font-semibold ${canConfirm ? "text-white" : "text-slate-400"}`}>Xác nhận địa chỉ</Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}
export default function BookingLocationModal({ open, ...props }: Props) { return <Modal visible={open} animationType="slide" presentationStyle="fullScreen" onRequestClose={props.onClose}>{open && <Picker {...props}/>}</Modal>; }
