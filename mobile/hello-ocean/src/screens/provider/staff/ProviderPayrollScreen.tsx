import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useNavigation,
} from "@react-navigation/native";

import {
    AlertCircle,
    ArrowLeft,
    Banknote,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Percent,
    ReceiptText,
    RefreshCw,
    Users,
    X,
} from "lucide-react-native";

import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    useAuth,
} from "../../../hooks/useAuth";

import {
    API_BASE_URL,
} from "../../../constants/env";

import {
    getProviderPayroll,
    getProviderPayrollEmployeeDetail,
    getProviderProfile,
    payProviderEmployeeCommission,
    updateProviderEmployee,
} from "../../../api/ProviderApi";

import type {
    PayrollEmployeeDetail,
    PayrollOverview,
    PayrollOverviewRow,
} from "../../../api/ProviderApi";

import {
    currentMonth,
    formatDateTime,
    formatMoney,
    getPayrollError,
    monthLabel,
    monthToRange,
    shiftMonth,
} from "../../../utils/payrollMonth";

// =====================================================
// MÀU (đặt màu nền trong style để chắc chắn hiện)
// =====================================================

const C = {
    primary: "#2F416D",
    secondary: "#475569",
    muted: "#64748B",
    page: "#F5EFEB",
    card: "#FFFFFF",
    border: "#D9E6F2",
    soft: "#EDF3F8",
    green: "#047857",
    greenSoft: "#EAF7F1",
    amber: "#92400E",
    amberSoft: "#FFF5E6",
    heroText: "#DCE5F3",
};

type MonthRange = {
    from: string;
    to: string;
};

// =====================================================
// HELPERS
// =====================================================

const getInitials = (name?: string | null) =>
    (name || "?")
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();

const resolveAvatarUrl = (url?: string | null) => {
    if (!url) return "";

    if (/^(https?:|file:|blob:)/i.test(url)) return url;

    return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

const paidRatio = (paid?: number | null, total?: number | null) => {
    const t = Number(total || 0);
    if (t <= 0) return 0;
    return Math.min(100, (Number(paid || 0) / t) * 100);
};

function Avatar({
    name,
    avatarUrl,
    size = 38,
}: {
    name?: string | null;
    avatarUrl?: string | null;
    size?: number;
}) {
    const [failed, setFailed] = useState(false);
    const src = resolveAvatarUrl(avatarUrl);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    return (
        <View
            className="items-center justify-center overflow-hidden rounded-full"
            style={{ width: size, height: size, backgroundColor: C.soft }}
        >
            {src && !failed ? (
                <Image
                    source={{ uri: src }}
                    style={{ width: size, height: size }}
                    onError={() => setFailed(true)}
                />
            ) : (
                <Text style={{ fontSize: 11, fontWeight: "700", color: C.primary }}>
                    {getInitials(name)}
                </Text>
            )}
        </View>
    );
}

function ProgressBar({
    percent,
    track,
    fill,
}: {
    percent: number;
    track: string;
    fill: string;
}) {
    return (
        <View
            className="overflow-hidden rounded-full"
            style={{ height: 5, backgroundColor: track }}
        >
            <View
                style={{
                    height: 5,
                    width: `${percent}%`,
                    backgroundColor: fill,
                    borderRadius: 999,
                }}
            />
        </View>
    );
}

function InfoChip({
    Icon,
    label,
    value,
}: {
    Icon: React.ElementType;
    label: string;
    value: string;
}) {
    return (
        <View
            className="flex-1 flex-row items-center rounded-xl px-3 py-2"
            style={{
                backgroundColor: C.card,
                borderWidth: 1,
                borderColor: C.border,
                minHeight: 62,
            }}
        >
            <View
                className="h-8 w-8 items-center justify-center rounded-lg"
                style={{ backgroundColor: C.soft }}
            >
                <Icon size={17} color={C.primary} />
            </View>

            <View className="ml-3 flex-1">
                <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    style={{ fontSize: 15, fontWeight: "600", color: C.primary }}
                >
                    {value}
                </Text>

                <Text style={{ marginTop: 4, fontSize: 10, fontWeight: "600", color: C.secondary }}>
                    {label}
                </Text>
            </View>
        </View>
    );
}

function StatusPill({ paid, paidText, unpaidText }: {
    paid: boolean;
    paidText: string;
    unpaidText: string;
}) {
    return (
        <View
            className="rounded-md px-2 py-1"
            style={{ backgroundColor: paid ? C.greenSoft : C.amberSoft }}
        >
            <Text
                style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: paid ? C.green : C.amber,
                }}
            >
                {paid ? paidText : unpaidText}
            </Text>
        </View>
    );
}

// =====================================================
// MÀN "BẢNG LƯƠNG" (CHỦ TỔ CHỨC)
// =====================================================

export default function ProviderPayrollScreen() {
    const navigation = useNavigation<any>();
    const { user } = useAuth();

    const [providerId, setProviderId] = useState<number | null>(null);
    const [month, setMonth] = useState(currentMonth());
    const [overview, setOverview] = useState<PayrollOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [detailEmployee, setDetailEmployee] =
        useState<PayrollOverviewRow | null>(null);


    const range = useMemo(() => monthToRange(month), [month]);
    const isCurrentMonth = month === currentMonth();

    // Lấy profileId (mã cửa hàng) từ hồ sơ, giống web.
    useEffect(() => {
        if (!user?.authId) return;

        let cancelled = false;

        const loadProfile = async () => {
            try {
                const profile = await getProviderProfile(Number(user.authId));

                if (cancelled) return;

                if (profile?.profileId) {
                    setProviderId(profile.profileId);
                } else {
                    setError("Không tìm thấy hồ sơ nhà cung cấp.");
                    setLoading(false);
                }
            } catch (caught: any) {
                if (!cancelled) {
                    setError(
                        getPayrollError(caught, "Không thể tải hồ sơ nhà cung cấp."),
                    );
                    setLoading(false);
                }
            }
        };

        void loadProfile();

        return () => {
            cancelled = true;
        };
    }, [user?.authId]);

    const loadOverview = useCallback(
        async (isRefresh = false) => {
            if (!providerId) return;

            try {
                if (isRefresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError("");

                const data = await getProviderPayroll(
                    providerId,
                    range.from,
                    range.to,
                );

                setOverview(data);
            } catch (caught: any) {
                setOverview(null);
                setError(getPayrollError(caught, "Không thể tải bảng lương."));
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [providerId, range],
    );

    useEffect(() => {
        void loadOverview();
    }, [loadOverview]);

    const rows = overview?.rows ?? [];

    const total = Number(overview?.totalCommission || 0);
    const totalPaid = Number(overview?.totalPaid || 0);
    const totalUnpaid = Number(overview?.totalUnpaid || 0);

    return (
        <ProviderLayout>
            <ProviderHeader />

            <ScrollView
                style={{ flex: 1, backgroundColor: C.page }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    paddingBottom: 32,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void loadOverview(true)}
                        tintColor={C.primary}
                    />
                }
            >
                {/* ===== TIÊU ĐỀ ===== */}
                <View className="mb-3 flex-row items-center">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        accessibilityLabel="Quay lại"
                        className="h-9 w-9 items-center justify-center rounded-xl"
                        style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                    >
                        <ArrowLeft size={18} color={C.primary} />
                    </Pressable>

                    <View className="ml-3 flex-1">
                        <Text style={{ fontSize: 19, fontWeight: "600", color: C.primary }}>
                            Bảng lương
                        </Text>

                        <Text style={{ marginTop: 2, fontSize: 11, color: C.secondary }}>
                            Hoa hồng nhân viên theo tháng hoàn thành đơn
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => void loadOverview(true)}
                        disabled={loading || refreshing || !providerId}
                        accessibilityLabel="Làm mới"
                        className="h-9 w-9 items-center justify-center rounded-xl"
                        style={{
                            backgroundColor: C.card,
                            borderWidth: 1,
                            borderColor: C.border,
                            opacity: loading || refreshing ? 0.5 : 1,
                        }}
                    >
                        <RefreshCw size={19} color={C.secondary} />
                    </Pressable>
                </View>

                {/* ===== THẺ CHÍNH ===== */}
                <View
                    className="mb-2 flex-row items-center justify-between rounded-xl p-1.5"
                    style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                >
                    <Pressable
                        onPress={() => setMonth(shiftMonth(month, -1))}
                        accessibilityLabel="Tháng trước"
                        className="h-9 w-9 items-center justify-center rounded-lg"
                        style={{ backgroundColor: C.soft }}
                    >
                        <ChevronLeft size={18} color={C.primary} />
                    </Pressable>

                    <Text style={{ fontSize: 13, fontWeight: "700", color: C.primary }}>
                        {monthLabel(month)}
                    </Text>

                    <Pressable
                        onPress={() => setMonth(shiftMonth(month, 1))}
                        disabled={isCurrentMonth}
                        accessibilityLabel="Tháng sau"
                        className="h-9 w-9 items-center justify-center rounded-lg"
                        style={{
                            backgroundColor: C.soft,
                            opacity: isCurrentMonth ? 0.35 : 1,
                        }}
                    >
                        <ChevronRight size={18} color={C.primary} />
                    </Pressable>
                </View>

                <View
                    className="rounded-2xl p-4"
                    style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                >
                    <View className="flex-row items-center" style={{ gap: 8 }}>
                        <View className="h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: C.soft }}>
                            <Banknote size={16} color={C.primary} />
                        </View>
                        <Text style={{ fontSize: 11, color: C.secondary, fontWeight: "500" }}>
                            Tổng hoa hồng phải trả
                        </Text>
                    </View>

                    {loading && !overview ? (
                        <View style={{ height: 36, justifyContent: "center" }}>
                            <ActivityIndicator size="small" color={C.primary} />
                        </View>
                    ) : (
                        <Text
                            numberOfLines={1}
                            adjustsFontSizeToFit
                            style={{ marginTop: 10, fontSize: 23, fontWeight: "700", color: C.primary }}
                        >
                            {overview ? formatMoney(total) : "—"}
                        </Text>
                    )}

                    <View className="mt-3">
                        <ProgressBar
                            percent={paidRatio(totalPaid, total)}
                            track={C.amberSoft}
                            fill={C.green}
                        />
                    </View>

                    <View className="mt-3 flex-row" style={{ gap: 8 }}>
                        {[
                            { label: "Đã trả", value: totalPaid, dot: C.green },
                            { label: "Chưa trả", value: totalUnpaid, dot: C.amber },
                        ].map((stat) => (
                            <View
                                key={stat.label}
                                className="flex-1 rounded-lg p-3"
                                style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                            >
                                <View className="flex-row items-center">
                                    <View
                                        style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: stat.dot }}
                                    />
                                    <Text style={{ marginLeft: 5, fontSize: 10, color: C.secondary }}>
                                        {stat.label}
                                    </Text>
                                </View>

                                <Text numberOfLines={1} adjustsFontSizeToFit style={{ marginTop: 5, fontSize: 12, fontWeight: "600", color: stat.dot }}>
                                    {overview ? formatMoney(stat.value) : "—"}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* ===== Ô SỐ LIỆU NHỎ ===== */}
                <View className="mt-3 flex-row" style={{ gap: 8 }}>
                    <InfoChip
                        Icon={ReceiptText}
                        label="Đơn có hoa hồng"
                        value={overview ? String(overview.totalOrders ?? 0) : "—"}
                    />

                    <InfoChip
                        Icon={Users}
                        label="Nhân viên"
                        value={overview ? String(rows.length) : "—"}
                    />
                </View>

                {!!error && (
                    <View
                        className="mt-3 flex-row items-center rounded-xl p-3"
                        style={{ backgroundColor: "#FFF1F2", borderWidth: 1, borderColor: "#FECDD3" }}
                    >
                        <AlertCircle size={15} color="#BE123C" />

                        <Text style={{ marginLeft: 8, flex: 1, fontSize: 11, color: "#BE123C" }}>
                            {error}
                        </Text>
                    </View>
                )}

                {/* ===== DANH SÁCH NHÂN VIÊN ===== */}
                <View className="mb-2 mt-4">
                    <Text style={{ fontSize: 13, fontWeight: "700", color: C.primary }}>
                        Hoa hồng theo nhân viên
                    </Text>

                    <Text style={{ marginTop: 2, fontSize: 11, color: C.muted }}>
                        Bấm vào một nhân viên để xem từng đơn, đổi tỷ lệ và ghi nhận đã trả
                    </Text>
                </View>

                {loading && !overview ? (
                    <View
                        className="flex-row items-center justify-center rounded-xl p-8"
                        style={{ backgroundColor: C.card }}
                    >
                        <ActivityIndicator size="small" color={C.primary} />

                        <Text style={{ marginLeft: 8, fontSize: 11, color: C.secondary }}>
                            Đang tải...
                        </Text>
                    </View>
                ) : rows.length === 0 ? (
                    <View
                        className="items-center rounded-xl p-8"
                        style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                    >
                        <View
                            className="h-12 w-12 items-center justify-center rounded-full"
                            style={{ backgroundColor: C.soft }}
                        >
                            <Users size={22} color={C.secondary} />
                        </View>

                        <Text style={{ marginTop: 10, fontSize: 11, fontWeight: "700", color: C.primary }}>
                            Chưa có hoa hồng trong {monthLabel(month).toLowerCase()}
                        </Text>

                        <Text style={{ marginTop: 4, textAlign: "center", fontSize: 11, color: C.muted }}>
                            Hoa hồng được ghi khi đơn có nhân viên phụ trách hoàn thành.
                        </Text>
                    </View>
                ) : (
                    rows.map((row) => {
                        const unpaid = Number(row.unpaidAmount || 0);

                        return (
                            <View
                                key={row.employeeId}
                                style={{
                                    backgroundColor: "#FFFFFF",
                                    borderWidth: 1,
                                    borderColor: "#D9E6F2",
                                    borderRadius: 14,
                                    marginBottom: 10,
                                    paddingHorizontal: 12,
                                    paddingVertical: 12,
                                }}
                            >
                                <Pressable
                                    onPress={() => setDetailEmployee(row)}
                                    accessibilityRole="button"
                                >
                                    <View className="flex-row items-center">
                                        <Avatar
                                            name={row.employeeName}
                                            avatarUrl={row.avatarUrl}
                                            size={40}
                                        />

                                        <View className="ml-3 flex-1">
                                            <Text
                                                numberOfLines={1}
                                                style={{ fontSize: 13, fontWeight: "600", color: C.primary }}
                                            >
                                                {row.employeeName || `Nhân viên #${row.employeeId}`}
                                            </Text>

                                            <Text style={{ marginTop: 2, fontSize: 11, color: C.muted }}>
                                                NV{String(row.employeeId).padStart(3, "0")} · {row.orderCount ?? 0} đơn · Tỷ lệ {Number(row.commissionRate ?? 0)}%
                                            </Text>
                                        </View>

                                        <ChevronRight size={16} color={C.muted} />
                                    </View>

                                    <View
                                        className="flex-row items-center justify-between"
                                        style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: C.border, gap: 8 }}
                                    >
                                        <Text style={{ flex: 1, fontSize: 11, color: C.secondary }}>
                                            Tiền đơn {formatMoney(row.totalBase)}
                                        </Text>

                                        <View className="flex-1 items-end">
                                            <Text style={{ fontSize: 10, color: C.muted }}>
                                                Hoa hồng
                                            </Text>
                                            <Text
                                                numberOfLines={1}
                                                adjustsFontSizeToFit
                                                minimumFontScale={0.7}
                                                style={{ fontSize: 15, fontWeight: "700", color: C.primary }}
                                            >
                                                {formatMoney(row.totalCommission)}
                                            </Text>
                                        </View>
                                    </View>
                                    <View className="mt-2 flex-row items-center">
                                        <StatusPill
                                            paid={unpaid <= 0}
                                            paidText="Đã trả hết"
                                            unpaidText={`Chưa trả ${formatMoney(unpaid)}`}
                                        />
                                    </View>
                                </Pressable>
                            </View>
                        );
                    })
                )}
            </ScrollView>

            {detailEmployee && providerId && (
                <PayrollDetailModal
                    providerId={providerId}
                    employee={detailEmployee}
                    month={month}
                    range={range}
                    onClose={() => setDetailEmployee(null)}
                    onChanged={() => loadOverview(true)}
                />
            )}
        </ProviderLayout>
    );
}

// =====================================================
// HỘP CHI TIẾT: từng đơn + nút "Đã trả" + đổi tỷ lệ
// =====================================================

function PayrollDetailModal({
    providerId,
    employee,
    month,
    range,
    onClose,
    onChanged,
}: {
    providerId: number;
    employee: PayrollOverviewRow;
    month: string;
    range: MonthRange;
    onClose: () => void;
    onChanged: () => Promise<void>;
}) {
    const [detail, setDetail] = useState<PayrollEmployeeDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [paying, setPaying] = useState(false);
    const [error, setError] = useState("");

    const [rateText, setRateText] = useState(
        String(Number(employee.commissionRate ?? 0)),
    );
    const [savingRate, setSavingRate] = useState(false);

    const loadDetail = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const data = await getProviderPayrollEmployeeDetail(
                providerId,
                employee.employeeId,
                range.from,
                range.to,
            );

            setDetail(data);
            setRateText(String(Number(data?.commissionRate ?? 0)));
        } catch (caught: any) {
            setError(getPayrollError(caught, "Không thể tải chi tiết."));
        } finally {
            setLoading(false);
        }
    }, [providerId, employee.employeeId, range]);

    useEffect(() => {
        void loadDetail();
    }, [loadDetail]);

    const unpaid = Number(detail?.unpaidAmount || 0);
    const employeeName = employee.employeeName || `Nhân viên #${employee.employeeId}`;

    // Web dùng window.confirm, mobile dùng Alert.
    const doPay = async () => {
        try {
            setPaying(true);

            await payProviderEmployeeCommission(
                providerId,
                employee.employeeId,
                range.from,
                range.to,
            );

            await loadDetail();
            await onChanged();
        } catch (caught: any) {
            Alert.alert(
                "Không thể ghi nhận",
                getPayrollError(caught, "Không thể ghi nhận đã trả."),
            );
        } finally {
            setPaying(false);
        }
    };

    const handlePay = () => {
        if (unpaid <= 0 || paying) return;

        Alert.alert(
            "Xác nhận đã trả",
            `Xác nhận đã trả ${formatMoney(unpaid)} hoa hồng ${monthLabel(month).toLowerCase()} cho ${employeeName}?\n\nThao tác này chỉ ghi nhận "Đã trả" trên hệ thống, không chuyển tiền thật.`,
            [
                { text: "Hủy", style: "cancel" },
                { text: "Đã trả", onPress: () => void doPay() },
            ],
        );
    };

    // Đổi tỷ lệ hoa hồng (web làm ở màn Nhân viên, cùng API).
    // Chỉ áp dụng cho các đơn hoàn thành SAU khi đổi.
    const handleSaveRate = async () => {
        const rate = Number(rateText.replace(",", "."));

        if (!rateText.trim() || !Number.isFinite(rate) || rate < 0 || rate > 100) {
            Alert.alert("Tỷ lệ không hợp lệ", "Nhập số từ 0 đến 100.");
            return;
        }

        try {
            setSavingRate(true);

            await updateProviderEmployee(employee.employeeId, {
                commissionRate: rate,
            });

            await loadDetail();
            await onChanged();

            Alert.alert(
                "Đã lưu",
                `Tỷ lệ mới ${rate}% áp dụng cho các đơn hoàn thành từ bây giờ.`,
            );
        } catch (caught: any) {
            Alert.alert(
                "Không thể lưu",
                getPayrollError(caught, "Không thể đổi tỷ lệ hoa hồng."),
            );
        } finally {
            setSavingRate(false);
        }
    };

    const items = detail?.items ?? [];

    const stats = [
        { label: "Số đơn", value: String(detail?.orderCount ?? 0), color: C.primary, bg: C.soft },
        { label: "Tổng hoa hồng", value: formatMoney(detail?.totalCommission), color: C.primary, bg: C.soft },
        { label: "Chưa trả", value: formatMoney(detail?.unpaidAmount), color: C.amber, bg: C.amberSoft },
        { label: "Đã trả", value: formatMoney(detail?.paidAmount), color: C.green, bg: C.greenSoft },
    ];

    return (
        <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === "ios" ? "padding" : undefined}
                style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(15,23,42,0.45)" }}
            >
                <View
                    style={{
                        height: "88%",
                        backgroundColor: C.page,
                        borderTopLeftRadius: 20,
                        borderTopRightRadius: 20,
                        overflow: "hidden",
                    }}
                >
                    {/* Thanh kéo */}
                    <View className="items-center pt-2" style={{ backgroundColor: C.card }}>
                        <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: "#CBD5E1" }} />
                    </View>

                    {/* ĐẦU HỘP */}
                    <View className="flex-row items-center px-4 pb-3 pt-2"
                        style={{ backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.border }}>
                        <Avatar
                            name={employee.employeeName}
                            avatarUrl={employee.avatarUrl}
                            size={40}
                        />

                        <View className="ml-3 flex-1">
                            <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: "600", color: C.primary }}>
                                {employeeName}
                            </Text>

                            <Text style={{ marginTop: 2, fontSize: 11, color: C.muted }}>
                                {monthLabel(month)} · Tỷ lệ hiện tại{" "}
                                {Number(detail?.commissionRate ?? employee.commissionRate ?? 0)}%
                            </Text>
                        </View>

                        <Pressable
                            onPress={onClose}
                            accessibilityLabel="Đóng"
                            className="h-9 w-9 items-center justify-center rounded-xl"
                            style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                        >
                            <X size={18} color={C.secondary} />
                        </Pressable>
                    </View>

                    {loading && !detail ? (
                        <View className="flex-row items-center justify-center p-10">
                            <ActivityIndicator size="small" color={C.primary} />

                            <Text style={{ marginLeft: 8, fontSize: 11, color: C.secondary }}>
                                Đang tải...
                            </Text>
                        </View>
                    ) : error ? (
                        <Text style={{ padding: 32, textAlign: "center", fontSize: 11, color: "#BE123C" }}>
                            {error}
                        </Text>
                    ) : (
                        <>
                            <ScrollView
                                style={{ flex: 1 }}
                                keyboardShouldPersistTaps="handled"
                                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 12 }}
                            >
                                {/* SỐ LIỆU 2x2 */}
                                <View className="flex-row flex-wrap justify-between">
                                    {stats.map((stat) => (
                                        <View
                                            key={stat.label}
                                            className="mb-2 rounded-xl p-3"
                                            style={{
                                                width: "48.5%",
                                                backgroundColor: C.card,
                                                borderWidth: 1,
                                                borderColor: C.border,
                                            }}
                                        >
                                            <Text style={{ fontSize: 10, fontWeight: "600", color: C.secondary }}>
                                                {stat.label}
                                            </Text>

                                            <Text
                                                numberOfLines={1}
                                                adjustsFontSizeToFit
                                                style={{ marginTop: 2, fontSize: 14, fontWeight: "700", color: stat.color }}
                                            >
                                                {stat.value}
                                            </Text>
                                        </View>
                                    ))}
                                </View>

                                {/* ĐỔI TỶ LỆ */}
                                <View
                                    className="mt-2 rounded-xl p-3"
                                    style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                                >
                                    <View className="flex-row items-center">
                                        <View
                                            className="h-9 w-9 items-center justify-center rounded-xl"
                                            style={{ backgroundColor: C.soft }}
                                        >
                                            <Percent size={15} color={C.secondary} />
                                        </View>

                                        <View className="ml-3 flex-1">
                                            <Text style={{ fontSize: 11, fontWeight: "700", color: C.primary }}>
                                                Tỷ lệ hoa hồng
                                            </Text>
                                            <Text style={{ fontSize: 11, color: C.muted }}>
                                                Áp dụng cho đơn hoàn thành sau khi lưu
                                            </Text>
                                        </View>

                                    </View>

                                    <View className="mt-3 flex-row items-center gap-2">
                                        <TextInput
                                            value={rateText}
                                            onChangeText={setRateText}
                                            keyboardType="decimal-pad"
                                            maxLength={6}
                                            style={{
                                                height: 38,
                                                flex: 1,
                                                minWidth: 60,
                                                borderRadius: 10,
                                                borderWidth: 1,
                                                borderColor: C.border,
                                                backgroundColor: "#F8FAFC",
                                                textAlign: "center",
                                                fontSize: 12,
                                                fontWeight: "700",
                                                color: C.primary,
                                            }}
                                        />

                                        <Pressable
                                            onPress={() => void handleSaveRate()}
                                            disabled={savingRate}
                                            className="h-10 items-center justify-center rounded-lg px-5"
                                            style={{ backgroundColor: C.primary, opacity: savingRate ? 0.5 : 1 }}
                                        >
                                            {savingRate ? (
                                                <ActivityIndicator size="small" color="#FFFFFF" />
                                            ) : (
                                                <Text style={{ fontSize: 11, fontWeight: "700", color: "#FFFFFF" }}>
                                                    Lưu
                                                </Text>
                                            )}
                                        </Pressable>
                                    </View>
                                </View>

                                {/* TỪNG ĐƠN */}
                                <Text style={{ marginTop: 14, marginBottom: 6, fontSize: 11, fontWeight: "600", color: C.primary }}>
                                    Từng đơn ({items.length})
                                </Text>

                                {items.length === 0 ? (
                                    <View
                                        className="items-center rounded-xl p-6"
                                        style={{ backgroundColor: C.card }}
                                    >
                                        <Banknote size={20} color={C.secondary} />
                                        <Text style={{ marginTop: 6, fontSize: 11, color: C.secondary }}>
                                            Không có đơn nào trong tháng này.
                                        </Text>
                                    </View>
                                ) : (
                                    items.map((item, index) => {
                                        const isPaid = item.payStatus === "PAID";

                                        return (
                                            <View
                                                key={item.commissionId ?? index}
                                                className="mb-2 flex-row items-center rounded-xl p-3"
                                                style={{ backgroundColor: C.card, borderWidth: 1, borderColor: C.border }}
                                            >
                                                <View
                                                    className="h-8 w-8 items-center justify-center rounded-lg"
                                                    style={{ backgroundColor: isPaid ? C.greenSoft : C.amberSoft }}
                                                >
                                                    {isPaid ? (
                                                        <CheckCircle2 size={15} color={C.green} />
                                                    ) : (
                                                        <Clock3 size={15} color={C.amber} />
                                                    )}
                                                </View>

                                                <View className="ml-3 flex-1">
                                                    <Text style={{ fontSize: 11, fontWeight: "700", color: C.primary }}>
                                                        Đơn #{item.bookingId}
                                                    </Text>
                                                    <Text style={{ marginTop: 1, fontSize: 11, color: C.muted }}>
                                                        {formatDateTime(item.completedAt)}
                                                    </Text>
                                                    <Text style={{ marginTop: 1, fontSize: 11, color: C.secondary }}>
                                                        {formatMoney(item.baseAmount)} × {Number(item.commissionRate ?? 0)}%
                                                    </Text>
                                                </View>

                                                <View className="items-end">
                                                    <Text style={{ fontSize: 13, fontWeight: "600", color: C.primary }}>
                                                        {formatMoney(item.commissionAmount)}
                                                    </Text>
                                                    <View className="mt-1">
                                                        <StatusPill paid={isPaid} paidText="Đã trả" unpaidText="Chưa trả" />
                                                    </View>
                                                </View>
                                            </View>
                                        );
                                    })
                                )}
                            </ScrollView>

                            {/* NÚT ĐÃ TRẢ */}
                            <View
                                className="px-4 pb-6 pt-2"
                                style={{ flexShrink: 0, backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.border }}
                            >
                                <Pressable
                                    onPress={handlePay}
                                    disabled={paying || unpaid <= 0}
                                    className="h-11 flex-row items-center justify-center rounded-xl"
                                    style={{
                                        backgroundColor: unpaid > 0 ? C.primary : C.greenSoft,
                                        opacity: paying ? 0.6 : 1,
                                    }}
                                >
                                    {paying ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <CheckCircle2 size={16} color={unpaid > 0 ? "#FFFFFF" : C.green} />
                                    )}

                                    <Text
                                        style={{
                                            marginLeft: 8,
                                            fontSize: 12,
                                            fontWeight: "700",
                                            color: unpaid > 0 ? "#FFFFFF" : C.green,
                                        }}
                                    >
                                        {unpaid > 0
                                            ? `Ghi nhận đã trả ${formatMoney(unpaid)}`
                                            : "Đã trả hết tháng này"}
                                    </Text>
                                </Pressable>

                                <Text style={{ marginTop: 8, textAlign: "center", fontSize: 11, color: C.muted }}>
                                    Chỉ ghi nhận "Đã trả" trên hệ thống, không chuyển tiền thật.
                                </Text>
                            </View>
                        </>
                    )}
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
}
