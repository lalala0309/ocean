import ProviderTableRow from "./ProviderTableRow";

export default function ProviderListTable({
    providers,
    onProviderClick,
}) {
    return (
        <div className="overflow-hidden rounded-xl border border-border bg-white">
            <div className="grid grid-cols-[minmax(260px,2fr)_minmax(170px,1.2fr)_minmax(150px,1fr)_minmax(130px,.8fr)_minmax(120px,.7fr)] gap-4 border-b border-border bg-slate-50 px-5 py-3">
                <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Nhà cung cấp
                </span>

                <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Danh mục & khu vực
                </span>

                <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Hiệu suất
                </span>

                <span className="text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Loại
                </span>

                <span className="text-right text-xs font-medium uppercase tracking-wide text-text-secondary">
                    Trạng thái
                </span>
            </div>

            <div className="divide-y divide-border">
                {providers.map((provider) => (
                    <ProviderTableRow
                        key={provider.providerId}
                        provider={provider}
                        onClick={() => onProviderClick(provider)}
                    />
                ))}
            </div>
        </div>
    );
}
