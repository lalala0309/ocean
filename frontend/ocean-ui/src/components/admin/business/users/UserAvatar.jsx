import {
    useState,
} from "react";

import {
    resolveApiAssetUrl,
} from "../../../../api/ProviderApi";

const UserAvatar = ({
    avatarUrl,
    name,
    size = "md",
}) => {
    const [imageError, setImageError] =
        useState(false);

    const sizeClasses = {
        sm: "h-8 w-8",
        md: "h-10 w-10",
        lg: "h-16 w-16",
    };

    const fallbackUrl =
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
            name || "User"
        )}&background=CBD9E6&color=2F416D`;

    const imageUrl =
        !imageError && avatarUrl
            ? resolveApiAssetUrl(
                avatarUrl
            )
            : fallbackUrl;

    return (
        <img
            src={imageUrl}
            alt={name || "Người dùng"}
            onError={() =>
                setImageError(true)
            }
            className={`
                shrink-0
                rounded-full
                border
                border-slate-200
                bg-white
                object-cover
                ${sizeClasses[size] ||
                sizeClasses.md
                }
            `}
        />
    );
};

export default UserAvatar;
