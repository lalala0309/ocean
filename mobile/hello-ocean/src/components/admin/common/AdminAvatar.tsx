import {
    Image,
    Text,
    View,
} from "react-native";

type AdminAvatarSize =
    | "sm"
    | "md"
    | "lg";

type AdminAvatarProps = {
    name: string;
    imageUrl?: string | null;
    size?: AdminAvatarSize;
};

const sizeClasses: Record<
    AdminAvatarSize,
    {
        container: string;
        text: string;
    }
> = {
    sm: {
        container: "h-9 w-9 rounded-lg",
        text: "text-xs",
    },

    md: {
        container: "h-12 w-12 rounded-xl",
        text: "text-sm",
    },

    lg: {
        container: "h-16 w-16 rounded-2xl",
        text: "text-lg",
    },
};

export default function AdminAvatar({
    name,
    imageUrl,
    size = "md",
}: AdminAvatarProps) {
    const classes = sizeClasses[size];

    if (imageUrl) {
        return (
            <Image
                source={{
                    uri: imageUrl,
                }}
                resizeMode="cover"
                className={`${classes.container} bg-sky`}
            />
        );
    }

    return (
        <View
            className={`${classes.container} items-center justify-center bg-sky`}
        >
            <Text
                className={`${classes.text} font-black text-primary`}
            >
                {getInitials(name)}
            </Text>
        </View>
    );
}

function getInitials(name: string) {
    const words = name
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    if (words.length === 0) {
        return "?";
    }

    if (words.length === 1) {
        return words[0]
            .slice(0, 2)
            .toUpperCase();
    }

    return `${words[0][0]}${words[words.length - 1][0]
        }`.toUpperCase();
}
