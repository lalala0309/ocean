import { User } from "lucide-react";
import { useState } from "react";

// Dùng cùng className avatar cũ để không thay đổi kích thước/layout.
// Tách key URL để khi ảnh được cập nhật có thể tải lại, không lặp onError.
function Avatar({ src, alt, className, loading }) {
    const [failed, setFailed] = useState(false);
    if (!src || failed) return <span role="img" aria-label={alt || "Avatar"} className={`${className || ""} inline-flex items-center justify-center bg-sky text-navy overflow-hidden`}><User size={16} aria-hidden="true" /></span>;
    return <img src={src} alt={alt || "Avatar"} className={className} loading={loading} decoding="async" onError={() => setFailed(true)} />;
}
export default function ChatSafeAvatar(props) {
    return <Avatar key={props.src || "empty"} {...props} />;
}
