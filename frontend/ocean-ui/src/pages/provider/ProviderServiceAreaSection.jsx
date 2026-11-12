
import { useEffect, useMemo, useState } from "react";
import {
    Check,
    ChevronDown,
    Loader2,
    MapPin,
    Pencil,
    Search,
    X,
} from "lucide-react";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import {
    getMyProviderServiceAreas,
    updateMyProviderServiceAreas,
} from "../../api/ProviderApi";

const makeKey = (provinceCode, communeCode) =>
    `${provinceCode}:${communeCode}`;

const getErrorMessage = (error) => {
    const data = error?.response?.data;

    if (typeof data === "string" && data.trim()) {
        return data;
    }

    return (
        data?.message ||
        data?.error ||
        "Không thể thực hiện yêu cầu. Vui lòng thử lại."
    );
};

export default function ProviderServiceAreaSection() {
    const [areas, setAreas] = useState([]);
    const [provinces, setProvinces] = useState([]);
    const [communes, setCommunes] = useState([]);

    const [selectedProvince, setSelectedProvince] = useState("");
    const [searchKeyword, setSearchKeyword] = useState("");

    const [draft, setDraft] = useState([]);

    const [editing, setEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingCommunes, setLoadingCommunes] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // ======================================================
    // LOAD INITIAL DATA
    // ======================================================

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
                setProvinces(
                    Array.isArray(provinceData) ? provinceData : []
                );

                setDraft(
                    activeAreas.map((item) => ({
                        provinceCode: String(item.provinceCode),
                        communeCode: String(item.communeCode),
                    }))
                );
            } catch (err) {
                if (!cancelled) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadData();

        return () => {
            cancelled = true;
        };
    }, []);

    // ======================================================
    // LOAD COMMUNES WHEN PROVINCE CHANGES
    // ======================================================

    useEffect(() => {
        let cancelled = false;

        if (!selectedProvince) {
            setCommunes([]);
            setLoadingCommunes(false);
            return;
        }

        const loadCommunes = async () => {
            try {
                setLoadingCommunes(true);
                setCommunes([]);

                const data = await getCommunesByProvince(
                    selectedProvince
                );

                if (!cancelled) {
                    setCommunes(
                        Array.isArray(data) ? data : []
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (!cancelled) {
                    setLoadingCommunes(false);
                }
            }
        };

        loadCommunes();

        return () => {
            cancelled = true;
        };
    }, [selectedProvince]);

    // ======================================================
    // EDIT STATE
    // ======================================================

    const startEditing = () => {
        setDraft(
            areas.map((item) => ({
                provinceCode: String(item.provinceCode),
                communeCode: String(item.communeCode),
            }))
        );

        setEditing(true);
        setError("");
        setSuccess("");
        setSearchKeyword("");
    };

    const cancelEditing = () => {
        setEditing(false);
        setDraft(
            areas.map((item) => ({
                provinceCode: String(item.provinceCode),
                communeCode: String(item.communeCode),
            }))
        );
        setError("");
    };

    const isSelected = (provinceCode, communeCode) =>
        draft.some(
            (item) =>
                makeKey(item.provinceCode, item.communeCode) ===
                makeKey(provinceCode, communeCode)
        );

    const toggleCommune = (communeCode) => {
        const provinceCode = selectedProvince;

        if (!provinceCode) return;

        const exists = isSelected(provinceCode, communeCode);

        if (exists) {
            setDraft((prev) =>
                prev.filter(
                    (item) =>
                        makeKey(
                            item.provinceCode,
                            item.communeCode
                        ) !== makeKey(provinceCode, communeCode)
                )
            );
        } else {
            setDraft((prev) => [
                ...prev,
                { provinceCode, communeCode },
            ]);
        }

        setError("");
        setSuccess("");
    };

    const removeArea = (provinceCode, communeCode) => {
        setDraft((prev) =>
            prev.filter(
                (item) =>
                    makeKey(
                        item.provinceCode,
                        item.communeCode
                    ) !== makeKey(provinceCode, communeCode)
            )
        );
    };

    // ======================================================
    // DISPLAY
    // ======================================================

    const displayedAreas = useMemo(() => {
        const existingMap = new Map(
            areas.map((item) => [
                makeKey(item.provinceCode, item.communeCode),
                item,
            ])
        );

        const provinceMap = new Map(
            provinces.map((item) => [
                String(item.code),
                item.name,
            ])
        );

        const currentCommuneMap = new Map(
            communes.map((item) => [
                String(item.code),
                item.name,
            ])
        );

        return draft.map((item) => {
            const existing = existingMap.get(
                makeKey(item.provinceCode, item.communeCode)
            );

            return {
                ...item,
                provinceName:
                    existing?.provinceName ||
                    provinceMap.get(item.provinceCode) ||
                    item.provinceCode,
                communeName:
                    existing?.communeName ||
                    currentCommuneMap.get(item.communeCode) ||
                    item.communeCode,
            };
        });
    }, [draft, areas, provinces, communes]);

    const groupedAreas = useMemo(() => {
        const groups = new Map();

        displayedAreas.forEach((item) => {
            const key = item.provinceCode;

            if (!groups.has(key)) {
                groups.set(key, {
                    provinceCode: key,
                    provinceName: item.provinceName,
                    communes: [],
                });
            }

            groups.get(key).communes.push(item);
        });

        return Array.from(groups.values());
    }, [displayedAreas]);

    const visibleCommunes = useMemo(() => {
        const keyword = searchKeyword
            .trim()
            .toLocaleLowerCase("vi");

        return communes.filter((item) =>
            (item.name || "")
                .toLocaleLowerCase("vi")
                .includes(keyword)
        );
    }, [communes, searchKeyword]);

    // ======================================================
    // SAVE
    // ======================================================

    const handleSave = async () => {
        if (draft.length === 0) {
            setError(
                "Vui lòng chọn ít nhất một phường/xã phục vụ."
            );
            return;
        }

        try {
            setSaving(true);
            setError("");
            setSuccess("");

            const payload = draft.map((item) => ({
                provinceCode: item.provinceCode,
                communeCode: item.communeCode,
            }));

            const response =
                await updateMyProviderServiceAreas(payload);

            const savedAreas = Array.isArray(response)
                ? response.filter((item) => item.isActive === true)
                : [];

            setAreas(savedAreas);
            setDraft(
                savedAreas.map((item) => ({
                    provinceCode: String(item.provinceCode),
                    communeCode: String(item.communeCode),
                }))
            );

            setEditing(false);
            setSuccess(
                "Cập nhật khu vực hoạt động thành công."
            );
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    // ======================================================
    // RENDER
    // ======================================================

    return (
        <section className="rounded-2xl border border-[#DDE5EC] bg-white p-5 shadow-sm">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E7EFF3] text-[#2F416D]">
                        <MapPin size={22} />
                    </div>

                    <div>
                        <h2 className="text-lg font-semibold text-[#2F416D]">
                            Khu vực hoạt động
                        </h2>
                        <p className="mt-1 text-sm text-[#587C8D]">
                            Quản lý các khu vực bạn nhận phục vụ tận nhà khách hàng.
                        </p>
                    </div>
                </div>

                {!editing && !loading && (
                    <button
                        type="button"
                        onClick={startEditing}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#2F416D] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#243456]"
                    >
                        <Pencil size={15} />
                        Chỉnh sửa khu vực
                    </button>
                )}
            </div>

            {error && (
                <div
                    role="alert"
                    className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {error}
                </div>
            )}

            {success && (
                <div
                    role="status"
                    className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
                >
                    {success}
                </div>
            )}

            {loading ? (
                <div className="flex items-center gap-2 py-6 text-sm text-[#587C8D]">
                    <Loader2 size={18} className="animate-spin" />
                    Đang tải khu vực hoạt động...
                </div>
            ) : (
                <>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-[#2F416D]">
                            {editing
                                ? "Khu vực đang được lựa chọn"
                                : "Khu vực đang phục vụ"}
                        </p>

                        <span className="rounded-full bg-[#F5EFEB] px-3 py-1 text-xs font-medium text-[#2F416D]">
                            {editing ? draft.length : areas.length} phường/xã
                        </span>
                    </div>

                    {groupedAreas.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-[#CBD9E6] bg-[#F8FAFC] px-4 py-6 text-center text-sm text-[#587C8D]">
                            Chưa có khu vực hoạt động nào được chọn.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {groupedAreas.map((group) => (
                                <div
                                    key={group.provinceCode}
                                    className="rounded-xl border border-[#DDE5EC] bg-[#FAFCFE] p-4"
                                >
                                    <div className="mb-3 flex items-center gap-2">
                                        <MapPin
                                            size={16}
                                            className="text-[#587C8D]"
                                        />
                                        <span className="text-sm font-semibold text-[#2F416D]">
                                            {group.provinceName}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                        {group.communes.map((item) => (
                                            <span
                                                key={makeKey(
                                                    item.provinceCode,
                                                    item.communeCode
                                                )}
                                                className="inline-flex items-center gap-2 rounded-full border border-[#CBD9E6] bg-white px-3 py-1.5 text-xs text-[#2F416D]"
                                            >
                                                <Check
                                                    size={13}
                                                    className="text-[#587C8D]"
                                                />
                                                {item.communeName}

                                                {editing && (
                                                    <button
                                                        type="button"
                                                        aria-label={`Bỏ ${item.communeName}`}
                                                        onClick={() =>
                                                            removeArea(
                                                                item.provinceCode,
                                                                item.communeCode
                                                            )
                                                        }
                                                        className="rounded-full p-0.5 text-[#587C8D] hover:bg-red-50 hover:text-red-600"
                                                    >
                                                        <X size={13} />
                                                    </button>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {editing && (
                        <div className="mt-5 space-y-4 rounded-xl border border-[#CBD9E6] bg-[#F5EFEB]/60 p-4">
                            <div>
                                <h3 className="text-sm font-semibold text-[#2F416D]">
                                    Thêm khu vực phục vụ
                                </h3>
                                <p className="mt-1 text-xs text-[#587C8D]">
                                    Chọn tỉnh/thành phố, sau đó tích các phường/xã bạn nhận phục vụ.
                                </p>
                            </div>

                            <div className="relative">
                                <select
                                    value={selectedProvince}
                                    onChange={(event) => {
                                        setSelectedProvince(
                                            event.target.value
                                        );
                                        setSearchKeyword("");
                                    }}
                                    className="w-full appearance-none rounded-xl border border-[#CBD9E6] bg-white px-4 py-3 pr-10 text-sm text-[#2F416D] outline-none focus:border-[#587C8D]"
                                >
                                    <option value="">
                                        Chọn tỉnh/thành phố
                                    </option>

                                    {provinces.map((province) => (
                                        <option
                                            key={province.code}
                                            value={province.code}
                                        >
                                            {province.name}
                                        </option>
                                    ))}
                                </select>

                                <ChevronDown
                                    size={17}
                                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#587C8D]"
                                />
                            </div>

                            {selectedProvince && (
                                <>
                                    <div className="relative">
                                        <Search
                                            size={16}
                                            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#587C8D]"
                                        />
                                        <input
                                            type="text"
                                            value={searchKeyword}
                                            onChange={(event) =>
                                                setSearchKeyword(
                                                    event.target.value
                                                )
                                            }
                                            placeholder="Tìm phường/xã..."
                                            className="w-full rounded-xl border border-[#CBD9E6] bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-[#587C8D]"
                                        />
                                    </div>

                                    <div className="max-h-64 overflow-y-auto rounded-xl border border-[#DDE5EC] bg-white p-2">
                                        {loadingCommunes ? (
                                            <div className="flex items-center gap-2 p-3 text-sm text-[#587C8D]">
                                                <Loader2
                                                    size={16}
                                                    className="animate-spin"
                                                />
                                                Đang tải phường/xã...
                                            </div>
                                        ) : visibleCommunes.length === 0 ? (
                                            <p className="p-3 text-sm text-[#587C8D]">
                                                Không tìm thấy phường/xã.
                                            </p>
                                        ) : (
                                            visibleCommunes.map((commune) => {
                                                const checked = isSelected(
                                                    selectedProvince,
                                                    String(commune.code)
                                                );

                                                return (
                                                    <label
                                                        key={commune.code}
                                                        className="flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-[#F5EFEB]"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() =>
                                                                toggleCommune(
                                                                    String(commune.code)
                                                                )
                                                            }
                                                            className="h-4 w-4 accent-[#2F416D]"
                                                        />

                                                        <span className="text-sm text-[#2F416D]">
                                                            {commune.name}
                                                        </span>
                                                    </label>
                                                );
                                            })
                                        )}
                                    </div>
                                </>
                            )}

                            <p className="text-xs leading-5 text-[#587C8D]">
                                Những khu vực bị bỏ chọn sẽ ngừng nhận yêu cầu đặt mới sau khi lưu. Các đơn đã tạo cần được xử lý theo quy định đặt dịch vụ hiện hành.
                            </p>

                            <div className="flex flex-wrap justify-end gap-2 border-t border-[#DDE5EC] pt-4">
                                <button
                                    type="button"
                                    onClick={cancelEditing}
                                    disabled={saving}
                                    className="rounded-xl border border-[#CBD9E6] bg-white px-5 py-2.5 text-sm font-medium text-[#2F416D] hover:bg-[#F3F8FC] disabled:opacity-50"
                                >
                                    Hủy
                                </button>

                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={saving || draft.length === 0}
                                    className="inline-flex items-center gap-2 rounded-xl bg-[#2F416D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#243456] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving && (
                                        <Loader2
                                            size={16}
                                            className="animate-spin"
                                        />
                                    )}
                                    {saving ? "Đang lưu..." : "Lưu thay đổi"}
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}
