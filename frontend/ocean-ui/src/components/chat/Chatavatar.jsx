import { Building2, Store, User, Users } from "lucide-react";
import { useState } from "react";
import { resolveApiUrl } from "../../api/apiClient";

const SIZE_CLASSES = { sm: "w-8 h-8", md: "w-10 h-10", lg: "w-11 h-11", xl: "w-20 h-20" };
const ICON_SIZES = { sm: 15, md: 18, lg: 20, xl: 34 };

// Key theo URL: ảnh mới được thử tải lại, ảnh lỗi không lặp request vô hạn.
function AvatarImage({ src, name, className, fallback, loading }) {
    const [failed, setFailed] = useState(false);
    if (failed) return fallback;
    return <img src={src} alt={name} className={className} loading={loading} decoding="async" onError={() => setFailed(true)} />;
}

export default function ChatAvatar({
    src, name = "U", providerType, roomType, size = "md", rounded = "full", loading = "eager",
}) {
    const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
    const iconSize = ICON_SIZES[size] || ICON_SIZES.md;
    const roundedClass = rounded === "xl" ? "rounded-2xl" : "rounded-full";
    let Icon = User;
    let bgClass = "bg-sky text-navy";
    if (roomType === "INTERNAL_STORE") {
        Icon = Users; bgClass = "bg-navy text-white";
    } else if (roomType === "OWNER_STAFF") {
        bgClass = "bg-teal text-white";
    } else if (providerType === "ORGANIZATION") {
        Icon = Building2; bgClass = "bg-navy text-white";
    } else if (providerType === "INDIVIDUAL") {
        Icon = Store; bgClass = "bg-teal text-white";
    }
    const fallback = (
        <div className={`${sizeClass} ${roundedClass} ${bgClass} flex shrink-0 items-center justify-center font-bold shadow-sm`} title={name} role="img" aria-label={name}>
            <Icon size={iconSize} aria-hidden="true" />
        </div>
    );
    const url = src ? resolveApiUrl(src) : "";
    return url ? <AvatarImage key={url} src={url} name={name} loading={loading} fallback={fallback} className={`${sizeClass} ${roundedClass} object-cover border border-sky shrink-0`} /> : fallback;
}
