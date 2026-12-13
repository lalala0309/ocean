import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, Text, TextInput, View, } from "react-native";
import { ArrowLeft, ChevronDown, ChevronRight, ImageOff, Search, X, } from "lucide-react-native";
import apiClient from "../../api/apiClient";
import UserLayout from "../../layouts/UserLayout";
export const NAVY = "#2F416D";
export const TEAL = "#587C8D";
export const CARD = "rounded-lg border border-[#DCE5F1] bg-white";
export function accountError(error: any, fallback: string): string {
    const data = error?.response?.data;
    return [data?.message, data?.error, data?.detail, error?.message]
        .find(value => typeof value === "string" && value.trim()) || fallback;
}
export function accountAssetUrl(value?: string | null): string | undefined {
    if (typeof value !== "string" || !value)
        return undefined;
    if (/^https?:\/\//i.test(value))
        return value;
    // API Gateway origin, không hard-code IP.
    const base = String(apiClient.defaults.baseURL || process.env.EXPO_PUBLIC_API_URL || "");
    const origin = base.match(/^https?:\/\/[^/]+/i)?.[0];
    return origin ? `${origin}/${value.replace(/^\/+/, "")}` : undefined;
}
export function amountNumber(value: any): number | null {
    if (value == null || value === "" || !["string", "number"].includes(typeof value))
        return null;
    return Number.isFinite(Number(value)) ? Number(value) : null;
}
export function money(value: any): string {
    const n = amountNumber(value);
    return n == null ? "—" : `${n.toLocaleString("vi-VN")}đ`;
}
export function dateValue(value: any): number {
    if (!value)
        return 0;
    const ms = apiDate(String(value).replace(" ", "T")).getTime();
    return Number.isFinite(ms) ? ms : 0;
}
export function dateTime(value: any): string {
    const ms = dateValue(value);
    return ms ? new Date(ms).toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }) : "—";
}
export function normalizeSearch(value: any): string {
    return String(value ?? "").normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d").replace(/Đ/g, "D")
        .toLowerCase().trim().replace(/\s+/g, " ");
}
export function validId(value: any): number | null {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}
export function ProfilePage({ title, onBack, children, keyboard = false }: {
    title: string;
    onBack: () => void;
    children: ReactNode;
    keyboard?: boolean;
}) {
    return (<UserLayout
        backgroundColor="#F2F4F7"
        keyboardAvoiding={keyboard}
    >
        <View
            style={{ flex: 1, minHeight: 0 }}
            className="bg-[#F2F4F7]"
        >
            <View className="h-12 shrink-0 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3">
                <Pressable
                    onPress={onBack}
                    hitSlop={10}
                    accessibilityLabel="Quay lại"
                >
                    <ArrowLeft
                        size={21}
                        color={NAVY}
                    />
                </Pressable>
                <Text className="flex-1 text-[18px] font-semibold text-[#2F416D]">
                    {title}
                </Text>
            </View>
            {children}
        </View>
    </UserLayout>);
}
export function Button({ label, onPress, disabled = false, busy = false, secondary = false, danger = false, icon: Icon }: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    busy?: boolean;
    secondary?: boolean;
    danger?: boolean;
    icon?: any;
}) {
    const color = secondary ? NAVY : "#FFFFFF";
    return (<Pressable
        accessibilityRole="button"
        disabled={disabled || busy}
        onPress={onPress}
        className={`min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-md px-3 py-2 ${secondary ? "border border-[#CBD9E6] bg-white" : danger ? "bg-red-600" : "bg-[#2F416D]"} ${disabled || busy ? "opacity-50" : ""}`}
        style={{ backgroundColor: secondary ? "#FFFFFF" : danger ? "#DC2626" : NAVY }}
    >
        {busy ? <ActivityIndicator
            size="small"
            color={color}
        /> : Icon ? <Icon
            size={15}
            color={color}
        /> : null}
        <Text
            style={{ color }}
            className="text-center text-[12px] font-semibold"
        >{label}</Text>
    </Pressable>);
}
export function Notice({ children, tone = "error" }: {
    children: ReactNode;
    tone?: "error" | "success" | "warning" | "neutral";
}) {
    const colors = {
        error: ["bg-red-50 border-red-200", "#B91C1C"],
        success: ["bg-emerald-50 border-emerald-200", "#047857"],
        warning: ["bg-amber-50 border-amber-200", "#92400E"],
        neutral: ["bg-[#F5EFEB] border-[#E9E0DA]", TEAL],
    }[tone];
    return (<View className={`rounded-md border p-2.5 ${colors[0]}`}>
        <Text
            style={{ color: colors[1] }}
            className="text-[12px] leading-[18px]"
        >{children}</Text>
    </View>);
}
export function InfoRow({ label, value }: {
    label: string;
    value: any;
}) {
    return (<View className="flex-row items-start justify-between gap-3 border-b border-slate-100 py-2">
        <Text className="max-w-[44%] text-[12px] text-[#587C8D]">{label}</Text>
        <Text className="flex-1 text-right text-[12px] font-medium text-[#2F416D]">
            {value == null || value === "" ? "—" : String(value)}
        </Text>
    </View>);
}
export function Photo({ url, size = 76, round = false }: {
    url?: string | null;
    size?: number;
    round?: boolean;
}) {
    const [failed, setFailed] = useState(false);
    const uri = accountAssetUrl(url);
    useEffect(() => setFailed(false), [uri]);
    return (<View
        style={{ width: size, height: size, borderRadius: round ? size / 2 : 6 }}
        className="shrink-0 items-center justify-center overflow-hidden bg-[#EDF2F6]"
    >
        {uri && !failed ? (<Image
            source={{ uri }}
            style={{ width: "100%", height: "100%" }}
            resizeMode="cover"
            onError={() => setFailed(true)}
        />) : (<ImageOff
            size={Math.min(24, size * 0.55)}
            color={TEAL}
        />)}
    </View>);
}
export function SearchBox({ value, onChange, placeholder }: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}) {
    return (<View
        className="h-10 flex-row items-center gap-2 rounded-md border border-[#CBD9E6] bg-white px-2.5"
    >
        <Search
            size={16}
            color={TEAL}
        />
        <TextInput
            className="min-w-0 flex-1 text-[12px] text-[#2F416D]"
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor="#94A3B8"
            returnKeyType="search"
            autoCorrect={false}
        />
        {!!value && (<Pressable
            onPress={() => onChange("")}
            hitSlop={8}
            accessibilityLabel="Xóa từ khóa"
        >
            <X
                size={16}
                color={TEAL}
            />
        </Pressable>)}
    </View>);
}
export function SettingsRow({ icon: Icon, title, description, onPress, expanded }: {
    icon: any;
    title: string;
    description?: string;
    onPress: () => void;
    expanded?: boolean;
}) {
    return (<Pressable
        onPress={onPress}
        accessibilityRole="button"
        className="flex-row items-center gap-2.5 border-b border-slate-100 px-3 py-3"
    >
        <View className="h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EDF2F6]">
            <Icon
                size={18}
                color={TEAL}
            />
        </View>
        <View className="min-w-0 flex-1">
            <Text className="text-[13px] font-semibold text-[#2F416D]">{title}</Text>
            {!!description && <Text className="mt-0.5 text-[11px] leading-4 text-[#587C8D]">{description}</Text>}
        </View>
        {expanded ? <ChevronDown
            size={16}
            color={TEAL}
        /> : <ChevronRight
            size={16}
            color={TEAL}
        />}
    </Pressable>);
}
export function EmptyState({ text }: {
    text: string;
}) {
    return (<View className={`${CARD} items-center px-3 py-10`}>
        <Text className="text-center text-[12px] text-[#587C8D]">{text}</Text>
    </View>);
}
export function ListSkeleton() {
    return (<View
        className="gap-2"
        accessibilityLabel="Đang tải danh sách"
    >
        {[0, 1, 2].map(n => (<View
            key={n}
            className={`${CARD} gap-2 p-3`}
        >
            <View className="h-4 w-2/3 rounded bg-slate-200" />
            <View className="flex-row gap-3">
                <View className="h-[76px] w-[76px] rounded-md bg-slate-100" />
                <View className="flex-1 gap-2">
                    <View className="h-4 w-full rounded bg-slate-200" />
                    <View className="h-3 w-2/3 rounded bg-slate-100" />
                    <View className="h-3 w-1/2 rounded bg-slate-100" />
                </View>
            </View>
        </View>))}
    </View>);
}
