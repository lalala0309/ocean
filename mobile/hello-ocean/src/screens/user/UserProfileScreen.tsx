import * as ImagePicker from "expo-image-picker";
import { useIsFocused } from "@react-navigation/native";
import {
    ArrowLeft, Camera, Check, CalendarCheck, CalendarDays, ChevronRight,
    Eye, EyeOff, Heart, Headset, ClipboardList, LogOut, Mail, Pencil,
    Phone, RefreshCw, Settings, ShieldCheck, Star, UserRound, Wallet,
    ChartNoAxesColumn, X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
    ActivityIndicator, Alert, Image, Modal, Pressable, RefreshControl,
    ScrollView, Text, TextInput, View, KeyboardAvoidingView, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, updateProfile, uploadAvatar, uploadCover } from "../../api/UserApi";
import { getCustomerActivityStatistics } from "../../api/BookingApi";
import { getMyReviewCount } from "../../api/ReviewApi";
import { getFavoriteServices } from "../../api/FavoriteApi";
import { useAuth } from "../../hooks/useAuth";
import UserLayout from "../../layouts/UserLayout";
import NotificationBellButton from "../../components/user/header/NotificationBellButton";
import { useUserNotificationContext } from "../../contexts/UserNotificationContext";
import { API_BASE_URL } from "../../api/apiClient";

const NAVY = "#2F416D";
const TEAL = "#587C8D";
const CARD = "rounded-lg border border-[#DCE5F1] bg-white";
const API_URL = API_BASE_URL.trim().replace(/\/+$/, "");
const emptyProfile = {
    fullName: "", email: "", phone: "", gender: "", dateOfBirth: "",
    createdAt: "", avatarUrl: "", coverUrl: "", reputationScore: null as number | null,
};
type Profile = typeof emptyProfile;
const emptyStats = {
    completedBookings: null as number | null,
    totalSpending: null as number | null,
    totalReviews: null as number | null,
    totalFavorites: null as number | null,
};

function numberOrNull(value: unknown) {
    if (value == null || value === "" || !["number", "string"].includes(typeof value)) return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
}

function normalize(data: any): Profile {
    const genders: Record<string, string> = { MALE: "Nam", FEMALE: "Nữ", OTHER: "Khác", Nam: "Nam", "Nữ": "Nữ", "Khác": "Khác" };
    return {
        fullName: data?.fullName ?? "",
        email: data?.email ?? "",
        phone: data?.phone ?? "",
        gender: genders[data?.gender] ?? "",
        dateOfBirth: data?.dateOfBirth ?? "",
        createdAt: data?.createdAt ?? "",
        avatarUrl: data?.avatarUrl ?? "",
        coverUrl: data?.coverUrl ?? "",
        reputationScore: numberOrNull(data?.reputationScore),
    };
}

function imageUrl(path: string) {
    if (!path) return undefined;
    return /^https?:\/\//i.test(path) ? path : `${API_URL}/${path.replace(/^\/+/, "")}`;
}

function date(value: string) {
    if (!value) return "Chưa cập nhật";
    const d = new Date(value);
    return Number.isFinite(d.getTime()) ? d.toLocaleDateString("vi-VN") : value;
}

function maskEmail(value: string) {
    if (!value) return "Chưa cập nhật";
    const [name, domain] = value.split("@");
    return domain ? `${name.slice(0, 2)}${"*".repeat(Math.max(3, name.length - 2))}@${domain}` : "••••";
}

function maskPhone(value: string) {
    if (!value) return "Chưa cập nhật";
    return value.length > 6 ? `${value.slice(0, 3)}${"*".repeat(value.length - 6)}${value.slice(-3)}` : "••••";
}

function useProfile(withStats: boolean) {
    const { user, accessToken, logout, updateUser } = useAuth();
    const focused = useIsFocused();
    const [profile, setProfile] = useState<Profile>(emptyProfile);
    const [stats, setStats] = useState(emptyStats);
    const [loading, setLoading] = useState(true);
    const [statsLoading, setStatsLoading] = useState(false);
    const [statsError, setStatsError] = useState(false);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const version = useRef(0);
    const lock = useRef(false);
    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;
    const authId = user?.authId;
    const google = /googleusercontent\.com/i.test((user as any)?.avatarUrl ?? (user as any)?.avatar ?? "");

    async function load() {
        const current = ++version.current;
        const token = accessToken;
        if (!token) { setLoading(false); return; }
        setLoading(true);
        setError("");
        const statsTask = withStats ? loadStats(current) : Promise.resolve();
        try {
            const data = await getProfile(token);
            if (current === version.current && tokenRef.current === token) setProfile(normalize(data));
        } catch (e: any) {
            if (current === version.current) setError(e?.response?.data?.message ?? "Không thể tải hồ sơ.");
        } finally {
            if (current === version.current) setLoading(false);
        }
        await statsTask;
    }

    async function loadStats(current: number) {
        setStatsLoading(true);
        setStatsError(false);
        try {
            const [booking, review, favorite] = await Promise.allSettled([
                getCustomerActivityStatistics(),
                getMyReviewCount(),
                getFavoriteServices(),
            ]);
            if (current !== version.current) return;
            const b: any = booking.status === "fulfilled" ? booking.value : null;
            const r: any = review.status === "fulfilled" ? review.value : null;
            const f: any = favorite.status === "fulfilled" ? favorite.value : null;
            const list = [f, f?.content, f?.data, f?.data?.content].find(Array.isArray);
            const next = {
                completedBookings: numberOrNull(b?.completedBookings),
                totalSpending: numberOrNull(b?.totalSpending),
                totalReviews: numberOrNull(r?.totalReviews),
                totalFavorites: list ? list.length : null,
            };
            setStats(next);
            setStatsError(Object.values(next).some(v => v === null));
        } finally {
            if (current === version.current) setStatsLoading(false);
        }
    }

    useEffect(() => {
        setProfile(emptyProfile);
        setStats(emptyStats);
    }, [authId]);

    useEffect(() => {
        if (focused) void load();
        return () => { ++version.current; };
    }, [focused, accessToken, authId]);

    async function apply(next: Profile, token: string) {
        if (tokenRef.current !== token) return;
        setProfile(next);
        await updateUser({ fullName: next.fullName, email: next.email, avatarUrl: next.avatarUrl } as any);
    }

    async function pick(type: "avatar" | "cover") {
        if (!accessToken || lock.current || loading) return;
        if (type === "avatar" && google) {
            Alert.alert("Thông báo", "Tài khoản Google không thể thay đổi ảnh đại diện.");
            return;
        }
        const token = accessToken;
        lock.current = true;
        setBusy(true);
        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) { Alert.alert("Thông báo", "Vui lòng cấp quyền truy cập ảnh."); return; }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"], allowsEditing: true,
                aspect: type === "avatar" ? [1, 1] : [16, 9], quality: 0.8,
            });
            if (result.canceled || tokenRef.current !== token) return;
            const asset = result.assets[0];
            const file = { uri: asset.uri, name: asset.fileName ?? `${type}-${Date.now()}.jpg`, type: asset.mimeType ?? "image/jpeg" };
            const response = type === "avatar" ? await uploadAvatar(token, file) : await uploadCover(token, file);
            if (tokenRef.current !== token) return;
            const returned = type === "avatar" ? response?.avatarUrl : response?.coverUrl;
            const field = type === "avatar" ? "avatarUrl" : "coverUrl";
            if (returned) await apply({ ...profile, [field]: returned }, token);
            const fresh = normalize(await getProfile(token));
            await apply({ ...fresh, [field]: returned || fresh[field] }, token);
        } catch (e: any) {
            Alert.alert("Thông báo", e?.response?.data?.message ?? "Không thể cập nhật hoặc tải lại ảnh. Vui lòng thử lại.");
        } finally { lock.current = false; setBusy(false); }
    }

    async function save(form: Profile) {
        if (!accessToken || lock.current) return false;
        if (!form.fullName.trim()) { Alert.alert("Thông báo", "Vui lòng nhập họ và tên."); return false; }
        if (form.dateOfBirth && (!/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth) || !Number.isFinite(Date.parse(form.dateOfBirth)) || new Date(form.dateOfBirth).toISOString().slice(0, 10) !== form.dateOfBirth || Date.parse(form.dateOfBirth) > Date.now())) {
            Alert.alert("Thông báo", "Ngày sinh không hợp lệ."); return false;
        }
        const token = accessToken;
        lock.current = true;
        setBusy(true);
        try {
            const payload: any = {};
            const genders: Record<string, string> = { Nam: "MALE", "Nữ": "FEMALE", "Khác": "OTHER" };
            if (!google && form.fullName.trim() !== profile.fullName) payload.fullName = form.fullName.trim();
            if (form.phone.trim() !== profile.phone) payload.phone = form.phone.trim();
            if (form.gender !== profile.gender) payload.gender = genders[form.gender];
            if (form.dateOfBirth !== profile.dateOfBirth) payload.dateOfBirth = form.dateOfBirth;
            if (Object.keys(payload).length) await updateProfile(token, payload);
            await apply(normalize(await getProfile(token)), token);
            return tokenRef.current === token;
        } catch (e: any) {
            Alert.alert("Lỗi", e?.response?.data?.message ?? "Không thể cập nhật hồ sơ.");
            return false;
        } finally { lock.current = false; setBusy(false); }
    }
    return { profile, stats, loading, statsLoading, statsError, error, busy, google, load, pick, save, logout };
}

function Header({ title, onBack, onRefresh, onNotificationPress }: any) {
    return (
        <View className="h-14 flex-row items-center gap-2 border-b border-slate-200 bg-white px-3">
            {onBack && <Pressable onPress={onBack} hitSlop={8}><ArrowLeft size={22} color={NAVY} /></Pressable>}
            <Text className="flex-1 text-[18px] font-semibold text-[#2F416D]">{title}</Text>
            <Pressable onPress={onRefresh} hitSlop={8} accessibilityLabel="Tải lại"><RefreshCw size={19} color={TEAL} /></Pressable>
            <NotificationBellButton onPress={onNotificationPress} />
        </View>
    );
}

function Cover({ profile, busy, onPick }: any) {
    const uri = imageUrl(profile.coverUrl);
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    return (
        <View className="relative h-[140px] overflow-hidden rounded-t-lg bg-[#CBD9E6]">
            {uri && !failed ? <Image source={{ uri }} onError={() => setFailed(true)} className="h-full w-full" resizeMode="cover" /> : (
                <View className="flex-1 overflow-hidden bg-[#CBD9E6]">
                    <View className="absolute -bottom-20 -left-12 h-36 w-[130%] -rotate-6 rounded-[100px] bg-[#92AEBF]" />
                    <View className="absolute -bottom-24 -right-12 h-36 w-[130%] rotate-6 rounded-[100px] bg-[#587C8D]" />
                </View>
            )}
            <Pressable disabled={busy} onPress={() => onPick("cover")} accessibilityLabel="Đổi ảnh bìa" className="absolute right-3 top-3 h-8 w-8 items-center justify-center rounded-lg bg-white">
                <Camera size={17} color={NAVY} />
            </Pressable>
        </View>
    );
}

function Avatar({ profile, busy, google, onPick, onOpen }: any) {
    const uri = imageUrl(profile.avatarUrl);
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    return (
        <View className="relative h-20 w-20 shrink-0">
            <Pressable onPress={onOpen} disabled={!onOpen} className="h-full w-full items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#E2E8F0]">
                {uri && !failed ? <Image source={{ uri }} onError={() => setFailed(true)} className="h-full w-full" resizeMode="cover" /> : <UserRound size={36} color={TEAL} />}
            </Pressable>
            {!google && <Pressable disabled={busy} onPress={() => onPick("avatar")} accessibilityLabel="Đổi ảnh đại diện" className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full border border-[#CBD9E6] bg-white"><Camera size={15} color={NAVY} /></Pressable>}
        </View>
    );
}

function MenuRow({ icon: Icon, title, description, onPress, last }: any) {
    return (
        <Pressable onPress={onPress} className={`min-h-[55px] flex-row items-center gap-2.5 py-2 ${last ? "" : "border-b border-slate-100"}`}>
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-[#EDF2F6]"><Icon size={19} color={TEAL} /></View>
            <View className="min-w-0 flex-1">
                <Text className="text-[13px] font-semibold text-[#2F416D]">{title}</Text>
                <Text className="mt-0.5 text-[11px] text-[#64748B]">{description}</Text>
            </View>
            <ChevronRight size={16} color={TEAL} />
        </Pressable>
    );
}

// Register this named export as the UserProfile bottom tab.
export function UserProfileHomeScreen({ navigation }: any) {
    const p = useProfile(true);
    const { open: openNotifications } = useUserNotificationContext();
    const go = (screen: string) => navigation.navigate(screen);
    const pending = (title: string) => Alert.alert(title, "Màn hình này chưa được kết nối trong phiên bản hiện tại.");
    const items = [
        { icon: CalendarCheck, value: p.stats.completedBookings, label: "Đơn hoàn thành" },
        { icon: Wallet, value: p.stats.totalSpending == null ? null : `${p.stats.totalSpending.toLocaleString("vi-VN")}đ`, label: "Tổng chi tiêu" },
        { icon: Star, value: p.stats.totalReviews, label: "Đánh giá đã viết" },
        { icon: Heart, value: p.stats.totalFavorites, label: "Dịch vụ yêu thích" },
    ];
    return (
        <UserLayout backgroundColor="#F2F4F7" keyboardAvoiding={false}>
            <Header
                title="Tôi"
                onRefresh={() => void p.load()}
                onNotificationPress={() => openNotifications(navigation.getParent() ?? navigation)}
            />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 8, gap: 6, paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={p.loading} onRefresh={() => void p.load()} tintColor={NAVY} />}>
                {!!p.error && <Text className="p-2 text-[12px] text-red-600">{p.error}</Text>}
                <View className={CARD}>
                    <Cover profile={p.profile} busy={p.busy || p.loading} onPick={p.pick} />
                    <View className="-mt-9 flex-row items-end gap-3 px-3 pb-3">
                        <Avatar profile={p.profile} busy={p.busy || p.loading} google={p.google} onPick={p.pick} onOpen={() => go("UserProfileDetail")} />
                        <Pressable onPress={() => go("UserProfileDetail")} className="min-h-[44px] min-w-0 flex-1 flex-row items-center gap-1">
                            <View className="min-w-0 flex-1">
                                <Text numberOfLines={1} className="text-[16px] font-semibold text-[#2F416D]">{p.profile.fullName || (p.loading ? "Đang tải..." : "Người dùng Ocean")}</Text>
                                <Text className="mt-0.5 text-[11px] text-[#587C8D]">Xem và chỉnh sửa hồ sơ</Text>
                            </View>
                            <ChevronRight size={16} color={TEAL} />
                        </Pressable>
                    </View>
                </View>
                <View className={`${CARD} p-3`}>
                    <View className="mb-2 flex-row items-center gap-2"><ChartNoAxesColumn size={17} color={TEAL} /><Text className="text-[13px] font-semibold text-[#2F416D]">Hoạt động của bạn</Text></View>
                    <View className="gap-2">
                        {[items.slice(0, 2), items.slice(2, 4)].map((group, row) => (
                            <View key={row} className="flex-row gap-2">
                                {group.map(({ icon: Icon, label, value }, i) => (
                                    <View key={label} className="min-w-0 flex-1 flex-row items-center gap-2 rounded-md bg-[#F8FAFC] p-2">
                                        <View className={`h-8 w-8 items-center justify-center rounded-md ${i === 0 ? "bg-[#CBD9E6]" : "bg-[#F5EFEB]"}`}><Icon size={16} color={TEAL} /></View>
                                        <View className="min-w-0 flex-1">
                                            <Text className="text-[13px] font-semibold text-[#2F416D]" numberOfLines={1} adjustsFontSizeToFit>{value ?? (p.statsLoading ? "…" : "—")}</Text>
                                            <Text className="text-[10px] leading-[13px] text-[#64748B]">{label}</Text>
                                        </View>
                                    </View>
                                ))}
                            </View>
                        ))}
                    </View>
                    {p.statsError && <Pressable onPress={() => void p.load()}><Text className="mt-2 text-[11px] text-[#587C8D]">Một số thống kê chưa tải được · Thử lại</Text></Pressable>}
                </View>
                <View className={`${CARD} px-3`}>
                    <MenuRow icon={Wallet} title="Hoàn tiền" description="Theo dõi yêu cầu và lịch sử hoàn tiền" onPress={() => go("UserRefunds")} />
                    <MenuRow icon={ClipboardList} title="Khiếu nại" description="Theo dõi khiếu nại đã gửi" onPress={() => pending("Khiếu nại")} />
                    <MenuRow icon={Headset} title="Trung tâm hỗ trợ" description="Hướng dẫn và giải đáp thắc mắc" onPress={() => pending("Trung tâm hỗ trợ")} />
                    <MenuRow icon={Settings} title="Cài đặt tài khoản" description="Bảo mật và quyền riêng tư" onPress={() => pending("Cài đặt tài khoản")} last />
                </View>
                <Pressable onPress={() => Alert.alert("Đăng xuất", "Bạn muốn đăng xuất khỏi Ocean?", [{ text: "Hủy", style: "cancel" }, { text: "Đăng xuất", style: "destructive", onPress: () => void p.logout() }])} className={`${CARD} flex-row items-center justify-center gap-2 py-3`}>
                    <LogOut size={17} color="#DC2626" /><Text className="text-[13px] font-medium text-red-600">Đăng xuất</Text>
                </Pressable>
            </ScrollView>
        </UserLayout>
    );
}

function InfoRow({ icon: Icon, label, value, action }: any) {
    return (
        <View className="min-h-[38px] flex-row items-center gap-2 border-b border-slate-100 py-2">
            <Icon size={15} color={TEAL} />
            <Text className="text-[12px] text-[#64748B]">{label}</Text>
            <Text numberOfLines={1} className="min-w-0 flex-1 text-right text-[12px] font-medium text-[#2F416D]">{value || "Chưa cập nhật"}</Text>
            {action}
        </View>
    );
}

// Keep the existing default export for the UserProfileDetail stack route.
export default function UserProfileScreen({ navigation }: any) {
    const p = useProfile(false);
    const { open: openNotifications } = useUserNotificationContext();
    const [editing, setEditing] = useState(false);
    const [showPhone, setShowPhone] = useState(false);
    const [form, setForm] = useState<Profile>(emptyProfile);
    return (
        <UserLayout backgroundColor="#F2F4F7" keyboardAvoiding={false}>
            <Header
                title="Hồ sơ cá nhân"
                onBack={() => navigation.goBack()}
                onRefresh={() => void p.load()}
                onNotificationPress={() => openNotifications(navigation)}
            />
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 8, paddingBottom: 24 }}>
                <View className={CARD}>
                    <Cover profile={p.profile} busy={p.busy || p.loading} onPick={p.pick} />
                    <View className="-mt-10 items-center"><Avatar profile={p.profile} busy={p.busy || p.loading} google={p.google} onPick={p.pick} /></View>
                    <Text className="mt-2 text-center text-[18px] font-semibold text-[#2F416D]">{p.profile.fullName || "Người dùng Ocean"}</Text>
                    <View className="mt-1 flex-row items-center justify-center gap-1"><ShieldCheck size={14} color={TEAL} /><Text className="text-[11px] text-[#587C8D]">Thành viên Ocean</Text></View>
                    {p.loading ? <ActivityIndicator color={TEAL} className="p-5" /> : (
                        <View className="gap-2 p-3">
                            {!!p.error && <Text className="text-[12px] text-red-600">{p.error}</Text>}
                            <View className="flex-row items-center gap-2 rounded-md bg-[#F5EFEB] p-2.5"><ShieldCheck size={18} color={TEAL} /><Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">Điểm uy tín</Text><Text className="text-[15px] font-semibold text-[#2F416D]">{p.profile.reputationScore ?? "—"}/100</Text></View>
                            <View>
                                <InfoRow icon={Mail} label="Email" value={maskEmail(p.profile.email)} />
                                <InfoRow icon={Phone} label="Số điện thoại" value={showPhone ? p.profile.phone : maskPhone(p.profile.phone)} action={p.profile.phone ? <Pressable onPress={() => setShowPhone(v => !v)} hitSlop={8} accessibilityLabel="Ẩn hoặc hiện số điện thoại">{showPhone ? <EyeOff size={15} color={TEAL} /> : <Eye size={15} color={TEAL} />}</Pressable> : null} />
                                <InfoRow icon={UserRound} label="Giới tính" value={p.profile.gender} />
                                <InfoRow icon={CalendarDays} label="Ngày sinh" value={date(p.profile.dateOfBirth)} />
                                <InfoRow icon={CalendarDays} label="Ngày tham gia" value={date(p.profile.createdAt)} />
                            </View>
                            <Pressable disabled={p.busy || !!p.error} onPress={() => { setForm(p.profile); setEditing(true); }} className="mt-1 h-11 flex-row items-center justify-center gap-2 rounded-md bg-[#2F416D]"><Pencil size={15} color="white" /><Text className="text-[13px] font-semibold text-white">Chỉnh sửa hồ sơ</Text></Pressable>
                        </View>
                    )}
                </View>
            </ScrollView>
            <Modal visible={editing} transparent animationType="slide" onRequestClose={() => { if (!p.busy) setEditing(false); }}>
                <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                    <SafeAreaView edges={["top", "bottom"]} className="flex-1 justify-end bg-black/40">
                        <View className="max-h-[90%] rounded-t-2xl bg-white p-4" style={{ flexShrink: 1 }}>
                            <View className="mb-3 flex-row items-center justify-between border-b border-slate-100 pb-3"><Text className="text-[17px] font-semibold text-[#2F416D]">Chỉnh sửa hồ sơ</Text><Pressable disabled={p.busy} onPress={() => setEditing(false)}><X size={20} color={TEAL} /></Pressable></View>
                            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
                                <Field label="Họ và tên" value={form.fullName} editable={!p.google && !p.busy} onChangeText={(fullName: string) => setForm(v => ({ ...v, fullName }))} />
                                <Field label="Email" value={form.email} editable={false} />
                                <Text className="-mt-1 mb-3 text-[10px] text-[#64748B]">Email đăng nhập cần quy trình xác minh riêng để thay đổi.</Text>
                                <Field label="Số điện thoại" value={form.phone} editable={!p.busy} keyboardType="phone-pad" onChangeText={(phone: string) => setForm(v => ({ ...v, phone }))} />
                                <Text className="mb-1 text-[12px] font-medium text-[#2F416D]">Giới tính</Text>
                                <View className="mb-3 flex-row gap-2">
                                    {["Nam", "Nữ", "Khác"].map(g => <Pressable key={g} disabled={p.busy} onPress={() => setForm(v => ({ ...v, gender: g }))} className={`flex-1 items-center rounded-md border py-2.5 ${form.gender === g ? "border-[#2F416D] bg-[#2F416D]" : "border-[#CBD9E6] bg-white"}`}><Text className={`text-[12px] ${form.gender === g ? "text-white" : "text-[#2F416D]"}`}>{g}</Text></Pressable>)}
                                </View>
                                <Field label="Ngày sinh" value={form.dateOfBirth} placeholder="YYYY-MM-DD" editable={!p.busy} onChangeText={(dateOfBirth: string) => setForm(v => ({ ...v, dateOfBirth }))} />
                            </ScrollView>
                            <View className="mt-2 flex-row gap-2">
                                <Pressable disabled={p.busy} onPress={() => setEditing(false)} className="h-11 flex-1 items-center justify-center rounded-md border border-[#CBD9E6]"><Text className="text-[13px] text-[#587C8D]">Hủy</Text></Pressable>
                                <Pressable disabled={p.busy} onPress={async () => { if (await p.save(form)) setEditing(false); }} className="h-11 flex-[2] flex-row items-center justify-center gap-2 rounded-md bg-[#2F416D]">{p.busy ? <ActivityIndicator color="white" /> : <Check size={15} color="white" />}<Text className="text-[13px] font-semibold text-white">Lưu thay đổi</Text></Pressable>
                            </View>
                        </View>
                    </SafeAreaView>
                </KeyboardAvoidingView>
            </Modal>
        </UserLayout>
    );
}

function Field({ label, ...props }: any) {
    return (
        <View className="mb-3">
            <Text className="mb-1 text-[12px] font-medium text-[#2F416D]">{label}</Text>
            <TextInput {...props} placeholderTextColor="#94A3B8" className={`min-h-[42px] rounded-md border border-[#CBD9E6] px-3 text-[13px] text-[#2F416D] ${props.editable === false ? "bg-slate-100" : "bg-white"}`} />
        </View>
    );
}
