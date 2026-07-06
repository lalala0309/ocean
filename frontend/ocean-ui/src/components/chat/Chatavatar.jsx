// src/components/chat/ChatAvatar.jsx

import {
    Building2,
    Store,
    User,
    Users,
} from "lucide-react";

export default function ChatAvatar({
    src,
    name = "U",
    providerType,
    roomType,
    size = "md",
    rounded = "full",
}) {
    const sizeClass = {
        sm: "w-8 h-8",
        md: "w-10 h-10",
        lg: "w-11 h-11",
        xl: "w-20 h-20",
    }[size];

    const iconSize = {
        sm: 15,
        md: 18,
        lg: 20,
        xl: 34,
    }[size];

    const roundedClass = rounded === "xl" ? "rounded-2xl" : "rounded-full";

    if (src) {
        return (
            <img
                src={src}
                alt={name}
                className={`${sizeClass} ${roundedClass} object-cover border border-sky shrink-0`}
            />
        );
    }

    let Icon = User;
    let bgClass = "bg-sky text-navy";

    if (roomType === "INTERNAL_STORE") {
        Icon = Users;
        bgClass = "bg-navy text-white";
    } else if (roomType === "OWNER_STAFF") {
        Icon = User;
        bgClass = "bg-teal text-white";
    } else if (providerType === "ORGANIZATION") {
        Icon = Building2;
        bgClass = "bg-navy text-white";
    } else if (providerType === "INDIVIDUAL") {
        Icon = Store;
        bgClass = "bg-teal text-white";
    }

    return (
        <div
            className={`${sizeClass} ${roundedClass} ${bgClass} flex items-center justify-center shrink-0 font-bold shadow-sm`}
            title={name}
        >
            <Icon size={iconSize} />
        </div>
    );
}
