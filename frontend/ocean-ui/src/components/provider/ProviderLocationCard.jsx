import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    LocateFixed,
    MapPin,
    RefreshCw,
} from "lucide-react";

import RadarMap from "../map/RadarMap";

import {
    getProviderDashboardLocation,
    updateProviderAddressLocation,
} from "../../api/ProviderApi";

export default function ProviderLocationCard({
    userId,
}) {
    const mapInstanceRef = useRef(null);
    const [location, setLocation] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [updating, setUpdating] =
        useState(false);

    const [error, setError] =
        useState("");

    /*
     * RadarMap sử dụng:
     * [longitude, latitude]
     *
     * Không phải:
     * [latitude, longitude]
     */
    const radarLocation =
        useMemo(() => {
            const longitude =
                Number(
                    location?.longitude
                );

            const latitude =
                Number(
                    location?.latitude
                );

            if (
                !Number.isFinite(
                    longitude
                ) ||
                !Number.isFinite(
                    latitude
                )
            ) {
                return null;
            }

            return [
                longitude,
                latitude,
            ];
        }, [
            location,
        ]);

    const loadLocation =
        useCallback(async () => {
            if (!userId) {
                setError(
                    "Không tìm thấy tài khoản nhà cung cấp."
                );

                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                setError("");

                const data =
                    await getProviderDashboardLocation(
                        userId
                    );

                setLocation(
                    data ?? null
                );
            } catch (requestError) {
                console.error(
                    "Lỗi tải vị trí provider:",
                    requestError
                );

                setError(
                    requestError
                        ?.response
                        ?.data
                        ?.message ||
                    "Không thể tải vị trí."
                );
            } finally {
                setLoading(false);
            }
        }, [
            userId,
        ]);

    useEffect(() => {
        loadLocation();
    }, [
        loadLocation,
    ]);

    const handleRecenter = () => {
        if (
            !mapInstanceRef.current ||
            !window.ol ||
            !radarLocation
        ) {
            return;
        }

        const center =
            window.ol.proj.fromLonLat(
                radarLocation
            );

        mapInstanceRef.current
            .getView()
            .animate({
                center,
                zoom: 16,
                duration: 500,
            });
    };
    const handleReloadLocation =
    async () => {
        if (
            !userId ||
            updating
        ) {
            return;
        }

        try {
            setUpdating(true);
            setError("");

            if (
                location?.providerType ===
                "ORGANIZATION"
            ) {
                /*
                 * Provider tập thể:
                 * đồng bộ vị trí đăng nhập từ auth-service
                 * sang provider_addresses.
                 */
                const data =
                    await updateProviderAddressLocation(
                        userId
                    );

                if (
                    data &&
                    typeof data === "object" &&
                    data.latitude != null &&
                    data.longitude != null
                ) {
                    setLocation(data);
                } else {
                    await loadLocation();
                }
            } else {
                /*
                 * Provider cá nhân:
                 * không có provider_addresses,
                 * chỉ tải lại vị trí từ auth-service.
                 */
                await loadLocation();
            }
        } catch (requestError) {
            console.error(
                "Lỗi tải lại vị trí:",
                requestError
            );

            setError(
                requestError
                    ?.response
                    ?.data
                    ?.message ||
                requestError
                    ?.response
                    ?.data ||
                "Không thể tải lại vị trí."
            );
        } finally {
            setUpdating(false);
        }
    };

    if (loading) {
        return (
            <section className="relative h-[390px] overflow-hidden rounded-3xl border border-[#C8D9E6]/70 bg-white shadow-sm">
                <div className="flex h-full flex-col items-center justify-center">
                    <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#2F416D] border-t-transparent" />

                    <p className="mt-3 text-sm font-bold text-[#2F416D]">
                        Đang tải bản đồ
                    </p>
                </div>
            </section>
        );
    }

    if (!radarLocation) {
        return (
            <section className="relative h-[390px] overflow-hidden rounded-3xl border border-[#C8D9E6]/70 bg-[#F5EFEB] shadow-sm">
                <div className="absolute inset-0 opacity-40">
                    <div className="absolute left-1/2 top-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2F416D]/20" />

                    <div className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2F416D]/20" />

                    <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#2F416D]/20" />
                </div>

                <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-md">
                        <MapPin
                            size={25}
                            className="text-[#2F416D]"
                        />
                    </div>

                    <h3 className="mt-4 font-bold text-[#2F416D]">
                        Chưa xác định vị trí
                    </h3>

                    <p className="mt-1 max-w-[250px] text-sm text-[#587C8D]">
                        Cập nhật vị trí để hiển thị nhà cung cấp trên bản đồ.
                    </p>

                    {location?.providerType ===
                        "ORGANIZATION" && (
                        <button
                            type="button"
                            onClick={
                                handleReloadLocation
                            }
                            disabled={
                                updating
                            }
                            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2F416D] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#587C8D] disabled:opacity-60"
                        >
                            <LocateFixed
                                size={16}
                            />

                            {updating
                                ? "Đang cập nhật"
                                : "Xác định vị trí"}
                        </button>
                    )}

                    {error && (
                        <p className="mt-3 text-xs font-semibold text-red-500">
                            {error}
                        </p>
                    )}
                </div>
            </section>
        );
    }

    return (
        <section className="group relative h-[390px] overflow-hidden rounded-3xl border border-[#C8D9E6]/70 bg-white shadow-sm">
        <RadarMap
            userLocation={radarLocation}
            radiusKm={0.5}
            markers={[]}

            // Chỉ Dashboard ẩn nút mặc định
            showRecenterButton={false}

            onMapReady={(map) => {
                mapInstanceRef.current =
                    map;
            }}
        />

            {/* Lớp phủ nhẹ giúp chữ dễ đọc */}
            <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#13234A]/65 to-transparent" />

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-32 bg-gradient-to-t from-[#13234A]/75 to-transparent" />

            {/* Tiêu đề nổi */}
            <div className="pointer-events-none absolute left-4 right-4 top-4 z-20 flex items-start justify-between gap-3">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="relative flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />

                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        </span>

                        <p className="text-sm font-bold text-white">
                            Vị trí nhà cung cấp
                        </p>
                    </div>
                </div>

                <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur-md">
                    Đang hoạt động
                </span>
            </div>

            {/* Thông tin dưới bản đồ */}
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-20 flex items-end justify-between gap-3">
                <div className="min-w-0">
                    <p className="truncate text-base font-bold text-white">
                        {location?.shopName ||
                            "Nhà cung cấp Ocean"}
                    </p>

                    <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-white/75">
                        <MapPin size={13} />

                        <span>
                            Vị trí hiện tại
                        </span>
                    </div>
                </div>

                <div className="pointer-events-auto flex shrink-0 items-center gap-2">
                    {/* Nút định tâm */}
                    <button
                        type="button"
                        onClick={handleRecenter}
                        title="Định tâm bản đồ"
                        aria-label="Định tâm bản đồ"
                        className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/40 bg-white/95 text-[#2F416D] shadow-lg transition-all hover:scale-105 hover:bg-white hover:text-[#587C8D]"
                    >
                        <LocateFixed
                            size={19}
                        />
                    </button>

                    {/* Nút tải lại */}
                    <button
                        type="button"
                        onClick={
                            handleReloadLocation
                        }
                        disabled={
                            updating
                        }
                        title="Tải lại vị trí"
                        aria-label="Tải lại vị trí"
                        className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/40 bg-white/95 text-[#2F416D] shadow-lg transition-all hover:scale-105 hover:bg-white hover:text-[#587C8D] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        <RefreshCw
                            size={19}
                            className={
                                updating
                                    ? "animate-spin"
                                    : ""
                            }
                        />
                    </button>
                </div>
            </div>

            {error && (
                <div className="absolute bottom-20 left-4 right-4 z-30 rounded-xl bg-red-500/90 px-3 py-2 text-center text-xs font-semibold text-white backdrop-blur">
                    {error}
                </div>
            )}
        </section>
    );
}