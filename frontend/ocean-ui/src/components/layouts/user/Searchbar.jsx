
import { useEffect, useState } from "react";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
    getCachedProvinces as getAllProvinces,

    getCachedCommunesByProvince
        as getCommunesByProvince,

} from "../../api/areaSearchCache";

export default function SearchBar({ resultsPath = "/user/search-result",}) {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const [keyword, setKeyword] = useState(
        searchParams.get("q") || ""
    );

    const [provinceCode, setProvinceCode] = useState(
        searchParams.get("province") || ""
    );

    const [communeCode, setCommuneCode] = useState(
        searchParams.get("ward") || ""
    );

    const [provinces, setProvinces] = useState([]);
    const [communes, setCommunes] = useState([]);

    const [loadingProvinces, setLoadingProvinces] =
        useState(true);

    const [loadingCommunes, setLoadingCommunes] =
        useState(Boolean(provinceCode));

    const [error, setError] = useState("");

    // =========================================================
    // SYNCHRONIZE URL PARAMETERS
    // =========================================================

    const searchParamsKey =
        searchParams.toString();

    const [previousSearchParamsKey, setPreviousSearchParamsKey] =
        useState(searchParamsKey);

    if (
        previousSearchParamsKey !==
        searchParamsKey
    ) {

        setPreviousSearchParamsKey(
            searchParamsKey
        );

        setKeyword(
            searchParams.get("q") || ""
        );

        setProvinceCode(
            searchParams.get("province") || ""
        );

        setCommuneCode(
            searchParams.get("ward") || ""
        );
    }

        // =========================================================
    // COMMUNE STATE SYNCHRONIZATION
    // =========================================================

    const [previousProvinceCode, setPreviousProvinceCode] =
        useState(provinceCode);

    if (
        previousProvinceCode !==
        provinceCode
    ) {

        setPreviousProvinceCode(
            provinceCode
        );

        setCommunes([]);

        setLoadingCommunes(
            Boolean(provinceCode)
        );
    }

    // =========================================================
    // LOAD PROVINCES
    // =========================================================

    useEffect(() => {

        let active = true;

        getAllProvinces()

            .then((data) => {

                if (!active) {
                    return;
                }

                setProvinces(

                    Array.isArray(data)

                        ? data

                        : []
                );
            })

            .catch(() => {

                if (!active) {
                    return;
                }

                setError(
                    "Không thể tải danh sách tỉnh/thành phố."
                );
            })

            .finally(() => {

                if (active) {

                    setLoadingProvinces(false);
                }
            });

        return () => {

            active = false;
        };

    }, []);

    // =========================================================
    // LOAD COMMUNES BY PROVINCE
    // =========================================================

    useEffect(() => {

        if (!provinceCode) {
            return;
        }

        let active = true;

        getCommunesByProvince(
            provinceCode
        )

            .then((data) => {

                if (!active) {
                    return;
                }

                setCommunes(

                    Array.isArray(data)

                        ? data

                        : []
                );
            })

            .catch(() => {

                if (!active) {
                    return;
                }

                setError(
                    "Không thể tải phường/xã của tỉnh đã chọn."
                );
            })

            .finally(() => {

                if (active) {

                    setLoadingCommunes(false);
                }
            });

        return () => {

            active = false;
        };

    }, [provinceCode]);

    const handleSearch = (event) => {
        event.preventDefault();

        if (!resultsPath) {
            setError(
                "Chưa cấu hình đường dẫn trang kết quả tìm kiếm."
            );
            return;
        }

        if (loadingProvinces || loadingCommunes) return;

        const params = new URLSearchParams();

        const cleanKeyword = keyword.trim();

        if (cleanKeyword) {
            params.set("q", cleanKeyword);
        }

        if (provinceCode) {
            params.set("province", provinceCode);
        }

        if (provinceCode && communeCode) {
            params.set("ward", communeCode);
        }

        navigate(
            `${resultsPath}?${params.toString()}`
        );
    };

    const selectClass = `
        w-full appearance-none
        rounded-xl
        border border-white/20
        bg-[#2F416D]/35
        px-3 py-2.5 pr-9
        text-xs font-medium text-white
        outline-none
        transition-colors
        hover:bg-[#2F416D]/50
        focus:border-white/60
        disabled:cursor-not-allowed
        disabled:opacity-60
    `;

    return (
        <header className="w-full sticky top-0 z-50 select-none">
            <div className="bg-[#587C8D] px-4 py-3 shadow-md sm:px-6 xl:px-20">
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                    }}
                    className="
                        mx-auto flex max-w-7xl
                        flex-wrap items-center gap-2
                    "
                >
                    {/* Tìm dịch vụ */}
                    <div className="relative min-w-[200px] flex-[2]">
                        <Search
                            size={17}
                            className="
                                pointer-events-none
                                absolute left-3.5 top-1/2
                                -translate-y-1/2
                                text-white/70
                            "
                        />

                        <input
                            type="search"
                            value={keyword}
                            onChange={(e) =>
                                setKeyword(e.target.value)
                            }
                            placeholder="Tìm dịch vụ, nhà cung cấp..."
                            maxLength={100}
                            className="
                                w-full rounded-xl
                                border border-white/20
                                bg-[#2F416D]/35
                                py-2.5 pl-10 pr-4
                                text-sm text-white
                                placeholder:text-white/65
                                outline-none
                                transition-colors
                                focus:border-white/60
                                focus:bg-[#2F416D]/50
                            "
                        />
                    </div>

                    {/* Tỉnh / thành phố */}
                    <div className="relative min-w-[165px] flex-1">
                        <select
                            value={provinceCode}
                            disabled={loadingProvinces}
                            onChange={(e) => {
                                setProvinceCode(e.target.value);
                                setCommuneCode("");
                                setError("");
                            }}
                            className={selectClass}
                            aria-label="Chọn tỉnh hoặc thành phố"
                        >
                            <option value="" className="text-[#2F416D]">
                                Tất cả khu vực
                            </option>

                            {provinces.map((province) => (
                                <option
                                    key={province.code}
                                    value={province.code}
                                    className="text-[#2F416D]"
                                >
                                    {province.name}
                                </option>
                            ))}
                        </select>

                        <ChevronDown
                            size={15}
                            className="
                                pointer-events-none
                                absolute right-3 top-1/2
                                -translate-y-1/2
                                text-white/70
                            "
                        />
                    </div>

                    {/* Phường / xã */}
                    <div className="relative min-w-[165px] flex-1">
                        <select
                            value={communeCode}
                            disabled={
                                !provinceCode ||
                                loadingCommunes
                            }
                            onChange={(e) => {
                                setCommuneCode(e.target.value);
                                setError("");
                            }}
                            className={selectClass}
                            aria-label="Chọn phường hoặc xã"
                        >
                            <option value="" className="text-[#2F416D]">
                                {loadingCommunes
                                    ? "Đang tải phường/xã..."
                                    : provinceCode
                                        ? "Tất cả phường/xã"
                                        : "Chọn tỉnh trước"}
                            </option>

                            {communes.map((commune) => (
                                <option
                                    key={commune.code}
                                    value={commune.code}
                                    className="text-[#2F416D]"
                                >
                                    {commune.name}
                                </option>
                            ))}
                        </select>

                        <ChevronDown
                            size={15}
                            className="
                                pointer-events-none
                                absolute right-3 top-1/2
                                -translate-y-1/2
                                text-white/70
                            "
                        />
                    </div>

                    {/* Áp dụng */}
                    <button
                        type="button"
                        onClick={handleSearch}
                        disabled={
                            loadingProvinces ||
                            loadingCommunes
                        }
                        className="
                            inline-flex items-center
                            justify-center gap-2
                            rounded-xl bg-white
                            px-5 py-2.5
                            text-xs font-semibold
                            text-[#2F416D]
                            transition-all
                            hover:bg-[#F5EFEB]
                            active:scale-[0.98]
                            disabled:opacity-60
                        "
                    >
                        <MapPin size={15} />
                        Tìm kiếm
                    </button>
                </form>

                {error && (
                    <p
                        role="alert"
                        className="
                            mx-auto mt-2 max-w-7xl
                            text-xs text-white
                        "
                    >
                        {error}
                    </p>
                )}
            </div>
        </header>
    );
}
