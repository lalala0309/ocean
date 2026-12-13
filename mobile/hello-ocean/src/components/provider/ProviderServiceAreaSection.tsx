import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    ChevronDown,
    ChevronUp,
    MapPin,
    Pencil,
    Plus,
    X,
} from "lucide-react-native";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import {
    getMyProviderServiceAreas,
    updateMyProviderServiceAreas,
} from "../../api/ProviderApi";

import type {
    ProviderServiceArea,
} from "../../api/ProviderApi";

import AreaSelectModal from "./AreaSelectModal";
import type { AreaOption } from "./AreaSelectModal";

// =====================================================
// KHU VỰC HOẠT ĐỘNG (giống ProviderServiceAreaSection.jsx của web)
// =====================================================

type DraftArea = {
    provinceCode: string;
    communeCode: string;
};

const makeKey = (provinceCode: string, communeCode: string) =>
    `${provinceCode}:${communeCode}`;

const getErrorMessage = (caught: any) => {
    const data = caught?.response?.data;

    if (typeof data === "string" && data.trim()) return data;

    return (
        data?.message ||
        data?.error ||
        "Không thể thực hiện yêu cầu. Vui lòng thử lại."
    );
};

const toDraft = (list: ProviderServiceArea[]): DraftArea[] =>
    list.map((item) => ({
        provinceCode: String(item.provinceCode),
        communeCode: String(item.communeCode),
    }));

export default function ProviderServiceAreaSection() {
    const [areas, setAreas] = useState<ProviderServiceArea[]>([]);
    const [provinces, setProvinces] = useState<AreaOption[]>([]);
    const [communes, setCommunes] = useState<AreaOption[]>([]);
    const [selectedProvince, setSelectedProvince] = useState("");
    const [draft, setDraft] = useState<DraftArea[]>([]);

    const [editing, setEditing] = useState(false);
    const [collapsed, setCollapsed] = useState(true);
    const [loading, setLoading] = useState(true);
    const [loadingCommunes, setLoadingCommunes] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [picker, setPicker] = useState<"province" | "commune" | null>(null);

    // Tên xã đã biết (giữ lại khi đổi sang tỉnh khác).
    const [communeNames, setCommuneNames] = useState<Record<string, string>>({});

    // ===== Tải khu vực hiện tại + danh sách tỉnh =====
    useEffect(() => {
        let cancelled = false;

        const loadData = async () => {
            try {
                setLoading(true);
                setError("");

                const [areaData, provinceData] = await Promise.all([
                    getMyProviderServiceAreas(),
                    getAllProvinces(),
                ]);

                if (cancelled) return;

                const activeAreas = Array.isArray(areaData)
                    ? areaData.filter((item) => item.isActive === true)
                    : [];

                setAreas(activeAreas);
                setProvinces(Array.isArray(provinceData) ? provinceData : []);
                setDraft(toDraft(activeAreas));
            } catch (caught) {
                if (!cancelled) setError(getErrorMessage(caught));
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void loadData();

        return () => {
            cancelled = true;
        };
    }, []);

    // ===== Đổi tỉnh thì tải danh sách xã =====
    useEffect(() => {
        let cancelled = false;

        if (!selectedProvince) {
            setCommunes([]);
            return;
        }

        const loadCommunes = async () => {
            try {
                setLoadingCommunes(true);
                setCommunes([]);

                const data = await getCommunesByProvince(selectedProvince);

                if (cancelled) return;

                const list: AreaOption[] = Array.isArray(data) ? data : [];

                setCommunes(list);
                setCommuneNames((prev) => {
                    const next = { ...prev };
                    list.forEach((item) => {
                        next[String(item.code)] = item.name;
                    });
                    return next;
                });
            } catch (caught) {
                if (!cancelled) setError(getErrorMessage(caught));
            } finally {
                if (!cancelled) setLoadingCommunes(false);
            }
        };

        void loadCommunes();

        return () => {
            cancelled = true;
        };
    }, [selectedProvince]);

    // ===== Bật / tắt sửa =====
    const startEditing = () => {
        setDraft(toDraft(areas));
        setEditing(true);
        setError("");
        setSuccess("");
    };

    const cancelEditing = () => {
        setEditing(false);
        setDraft(toDraft(areas));
        setError("");
    };

    const isSelected = (provinceCode: string, communeCode: string) =>
        draft.some(
            (item) =>
                makeKey(item.provinceCode, item.communeCode) ===
                makeKey(provinceCode, communeCode),
        );

    const toggleCommune = (communeCode: string) => {
        const provinceCode = selectedProvince;
        if (!provinceCode) return;

        if (isSelected(provinceCode, communeCode)) {
            setDraft((prev) =>
                prev.filter(
                    (item) =>
                        makeKey(item.provinceCode, item.communeCode) !==
                        makeKey(provinceCode, communeCode),
                ),
            );
        } else {
            setDraft((prev) => [...prev, { provinceCode, communeCode }]);
        }

        setError("");
        setSuccess("");
    };

    const removeArea = (provinceCode: string, communeCode: string) => {
        setDraft((prev) =>
            prev.filter(
                (item) =>
                    makeKey(item.provinceCode, item.communeCode) !==
                    makeKey(provinceCode, communeCode),
            ),
        );
    };

    // ===== Hiển thị theo nhóm tỉnh =====
    const groupedAreas = useMemo(() => {
        const existingMap = new Map(
            areas.map((item) => [
                makeKey(String(item.provinceCode), String(item.communeCode)),
                item,
            ]),
        );

        const provinceMap = new Map(
            provinces.map((item) => [String(item.code), item.name]),
        );

        const groups = new Map<
            string,
            { provinceCode: string; provinceName: string; communes: (DraftArea & { communeName: string })[] }
        >();

        draft.forEach((item) => {
            const existing = existingMap.get(makeKey(item.provinceCode, item.communeCode));

            const provinceName =
                existing?.provinceName ||
                provinceMap.get(item.provinceCode) ||
                item.provinceCode;

            const communeName =
                existing?.communeName ||
                communeNames[item.communeCode] ||
                item.communeCode;

            if (!groups.has(item.provinceCode)) {
                groups.set(item.provinceCode, {
                    provinceCode: item.provinceCode,
                    provinceName,
                    communes: [],
                });
            }

            groups.get(item.provinceCode)!.communes.push({ ...item, communeName });
        });

        return Array.from(groups.values());
    }, [draft, areas, provinces, communeNames]);

    const selectedProvinceName =
        provinces.find((item) => String(item.code) === selectedProvince)?.name || "";

    const selectedCommuneCodes = draft
        .filter((item) => item.provinceCode === selectedProvince)
        .map((item) => item.communeCode);

    // ===== Lưu (ghi đè cả danh sách, giống web) =====
    const handleSave = async () => {
        if (draft.length === 0) {
            setError("Vui lòng chọn ít nhất một phường/xã phục vụ.");
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const response = await updateMyProviderServiceAreas(
                draft.map((item) => ({
                    provinceCode: item.provinceCode,
                    communeCode: item.communeCode,
                })),
            );

            const savedAreas = Array.isArray(response)
                ? response.filter((item) => item.isActive === true)
                : [];

            setAreas(savedAreas);
            setDraft(toDraft(savedAreas));
            setEditing(false);
            setSuccess("Cập nhật khu vực hoạt động thành công.");
        } catch (caught) {
            setError(getErrorMessage(caught));
        } finally {
            setSaving(false);
        }
    };

    // ===== Giao diện =====
    return (
        <View className="mt-5 px-5">
            <View className="rounded-2xl border border-[#D9E6F2] bg-white p-4">
                <View className="mb-3 flex-row items-center">
                    <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                        <MapPin size={18} color="#2F416D" />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text className="text-[14px] font-bold text-[#2F416D]">
                            Khu vực hoạt động
                        </Text>

                        <Text className="mt-0.5 text-[10px] text-[#587C8D]">
                            Các phường/xã bạn nhận phục vụ tận nhà khách
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => setCollapsed((value) => !value)}
                        hitSlop={8}
                        className="mr-2 h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]"
                    >
                        {collapsed && !editing ? (
                            <ChevronDown size={18} color="#2F416D" />
                        ) : (
                            <ChevronUp size={18} color="#2F416D" />
                        )}
                    </Pressable>

                    {!editing && !loading && (
                        <Pressable
                            onPress={startEditing}
                            className="h-9 flex-row items-center rounded-xl bg-[#2F416D] px-3"
                        >
                            <Pencil size={13} color="#FFFFFF" />

                            <Text className="ml-1.5 text-[11px] font-bold text-white">
                                Sửa
                            </Text>
                        </Pressable>
                    )}
                </View>

                {!!error && (
                    <Text className="mb-3 rounded-xl bg-red-50 p-3 text-[11px] text-red-700">
                        {error}
                    </Text>
                )}

                {!!success && (
                    <Text className="mb-3 rounded-xl bg-emerald-50 p-3 text-[11px] text-emerald-700">
                        {success}
                    </Text>
                )}

                {collapsed && !editing ? null : loading ? (
                    <View className="flex-row items-center justify-center py-6">
                        <ActivityIndicator size="small" color="#2F416D" />

                        <Text className="ml-2 text-[11px] text-[#587C8D]">
                            Đang tải khu vực...
                        </Text>
                    </View>
                ) : (
                    <>
                        {/* CHỌN THÊM (khi đang sửa) */}
                        {editing && (
                            <View className="mb-3 rounded-xl bg-[#F7FAFC] p-3">
                                <Text className="mb-1.5 text-[10px] font-semibold text-[#587C8D]">
                                    Tỉnh/thành phố
                                </Text>

                                <Pressable
                                    onPress={() => setPicker("province")}
                                    className="h-10 flex-row items-center rounded-xl border border-[#D9E6F2] bg-white px-3"
                                >
                                    <Text
                                        className="flex-1 text-[12px]"
                                        style={{ color: selectedProvince ? "#2F416D" : "#94A3B8" }}
                                    >
                                        {selectedProvinceName || "Chọn tỉnh/thành phố"}
                                    </Text>

                                    <ChevronDown size={16} color="#8196A0" />
                                </Pressable>

                                <Pressable
                                    onPress={() => setPicker("commune")}
                                    disabled={!selectedProvince}
                                    className="mt-2 h-10 flex-row items-center justify-center rounded-xl border border-dashed border-[#2F416D]"
                                    style={{ opacity: selectedProvince ? 1 : 0.4 }}
                                >
                                    <Plus size={15} color="#2F416D" />

                                    <Text className="ml-1.5 text-[12px] font-semibold text-[#2F416D]">
                                        Chọn phường/xã phục vụ
                                        {selectedCommuneCodes.length > 0
                                            ? ` (${selectedCommuneCodes.length})`
                                            : ""}
                                    </Text>
                                </Pressable>
                            </View>
                        )}

                        {/* DANH SÁCH ĐANG CHỌN */}
                        {groupedAreas.length === 0 ? (
                            <Text className="py-3 text-center text-[11px] text-[#8196A0]">
                                Chưa có khu vực hoạt động.
                                {editing ? "" : " Bấm \"Sửa\" để thêm."}
                            </Text>
                        ) : (
                            groupedAreas.map((group) => (
                                <View key={group.provinceCode} className="mb-3">
                                    <Text className="mb-1.5 text-[11px] font-bold text-[#2F416D]">
                                        {group.provinceName} ({group.communes.length})
                                    </Text>

                                    <View className="flex-row flex-wrap gap-1.5">
                                        {group.communes.map((item) => (
                                            <View
                                                key={makeKey(item.provinceCode, item.communeCode)}
                                                className="flex-row items-center rounded-full border border-[#D9E6F2] bg-[#F5F9FC] py-1 pl-2.5 pr-2"
                                            >
                                                <Text className="text-[11px] text-[#2F416D]">
                                                    {item.communeName}
                                                </Text>

                                                {editing && (
                                                    <Pressable
                                                        onPress={() =>
                                                            removeArea(item.provinceCode, item.communeCode)
                                                        }
                                                        className="ml-1"
                                                        hitSlop={8}
                                                    >
                                                        <X size={13} color="#94A3B8" />
                                                    </Pressable>
                                                )}
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            ))
                        )}

                        {/* NÚT LƯU / HỦY */}
                        {editing && (
                            <View className="mt-2 flex-row gap-2">
                                <Pressable
                                    onPress={cancelEditing}
                                    disabled={saving}
                                    className="h-10 flex-1 items-center justify-center rounded-xl border border-[#D9E6F2]"
                                >
                                    <Text className="text-[12px] font-semibold text-[#587C8D]">
                                        Hủy
                                    </Text>
                                </Pressable>

                                <Pressable
                                    onPress={() => void handleSave()}
                                    disabled={saving}
                                    className="h-10 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D]"
                                    style={{ opacity: saving ? 0.6 : 1 }}
                                >
                                    {saving && <ActivityIndicator size="small" color="#FFFFFF" />}

                                    <Text className="ml-1.5 text-[12px] font-bold text-white">
                                        Lưu khu vực ({draft.length})
                                    </Text>
                                </Pressable>
                            </View>
                        )}
                    </>
                )}
            </View>

            <AreaSelectModal
                visible={picker === "province"}
                title="Chọn tỉnh/thành phố"
                options={provinces}
                selectedCodes={selectedProvince ? [selectedProvince] : []}
                onSelect={(code) => {
                    setSelectedProvince(code);
                    setPicker(null);
                }}
                onClose={() => setPicker(null)}
            />

            <AreaSelectModal
                visible={picker === "commune"}
                title={`Phường/xã · ${selectedProvinceName}`}
                options={communes}
                loading={loadingCommunes}
                multiple
                selectedCodes={selectedCommuneCodes}
                onSelect={toggleCommune}
                onClose={() => setPicker(null)}
            />
        </View>
    );
}
