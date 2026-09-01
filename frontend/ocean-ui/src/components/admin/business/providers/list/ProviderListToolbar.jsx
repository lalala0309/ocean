import {
    ChevronDown,
    MapPin,
    RotateCcw,
    Search,
} from "lucide-react";

export default function ProviderListToolbar({
    keyword,
    onKeywordChange,

    selectedProvince,
    selectedWard,

    provinces,
    wards,

    onProvinceChange,
    onWardChange,

    onReset,
}) {
    return (
        <div className="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center">
            {/* Search */}
            <div className="relative min-w-0 flex-1">
                <Search
                    size={17}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                    value={keyword}
                    onChange={(event) =>
                        onKeywordChange(
                            event.target.value,
                        )
                    }
                    placeholder="Tìm nhà cung cấp, chủ sở hữu, email, SĐT..."
                    className="h-10 w-full rounded-lg border border-border bg-white pl-9 pr-3 text-sm text-text outline-none transition placeholder:text-text-secondary focus:border-primary focus:ring-2 focus:ring-primary/10"
                />
            </div>

            {/* Province */}
            <FilterSelect
                icon={<MapPin size={15} />}
                value={selectedProvince}
                onChange={onProvinceChange}
                options={provinces}
                allLabel="Tất cả tỉnh/thành"
            />

            {/* Ward */}
            <FilterSelect
                icon={<MapPin size={15} />}
                value={selectedWard}
                onChange={onWardChange}
                options={wards}
                allLabel="Tất cả xã/phường"
                disabled={selectedProvince === "ALL"}
            />

            <button
                type="button"
                onClick={onReset}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-sm text-text-secondary transition hover:bg-slate-50 hover:text-text"
            >
                <RotateCcw size={15} />
                Đặt lại
            </button>
        </div>
    );
}

function FilterSelect({
    icon,
    value,
    onChange,
    options,
    allLabel,
    disabled = false,
}) {
    return (
        <div className="relative">
            <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary">
                {icon}
            </div>

            <select
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
                disabled={disabled}
                className="h-10 min-w-[170px] appearance-none rounded-lg border border-border bg-white pl-9 pr-9 text-sm text-text outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-text-secondary"
            >
                <option value="ALL">
                    {allLabel}
                </option>

                {options.map((option) => (
                    <option
                        key={option}
                        value={option}
                    >
                        {option}
                    </option>
                ))}
            </select>

            <ChevronDown
                size={15}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
        </div>
    );
}
