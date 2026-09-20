import {
    resolveApiAssetUrl,
} from "../../../../../api/ProviderApi";

const ProviderAvatar = ({
    avatarUrl,
    name,
}) => {
    const fallback =
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
            name || "Provider"
        )}&background=CBD9E6&color=2F416D`;

    const src =
        avatarUrl
            ? resolveApiAssetUrl(
                avatarUrl
            )
            : fallback;

    return (
        <img
            src={src}
            alt={
                name ||
                "Nhà cung cấp"
            }
            onError={(event) => {
                event.currentTarget.onerror =
                    null;

                event.currentTarget.src =
                    fallback;
            }}
            className="
                h-10
                w-10
                shrink-0
                rounded-full
                border
                border-slate-200
                bg-slate-50
                object-cover
            "
        />
    );
};

export default ProviderAvatar;
