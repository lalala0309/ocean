import {
    Text,
    View,
} from "react-native";

type Props = {
    title: string;

    subtitle?: string;

    align?: "left" | "center";

    titleNumberOfLines?: number;

    subtitleNumberOfLines?: number;
};

export default function UserHeaderTitle({
    title,
    subtitle,

    align = "left",

    titleNumberOfLines = 1,
    subtitleNumberOfLines = 1,
}: Props) {
    const centered =
        align ===
        "center";

    return (
        <View
            className={
                centered
                    ? "items-center"
                    : "pl-2"
            }
        >
            <Text
                numberOfLines={
                    titleNumberOfLines
                }
                className={`text-[17px] font-bold leading-[24px] text-[#172033] ${
                    centered
                        ? "text-center"
                        : ""
                }`}
            >
                {title}
            </Text>

            {!!subtitle && (
                <Text
                    numberOfLines={
                        subtitleNumberOfLines
                    }
                    className={`mt-0.5 text-[9px] leading-[13px] text-[#587C8D] ${
                        centered
                            ? "text-center"
                            : ""
                    }`}
                >
                    {subtitle}
                </Text>
            )}
        </View>
    );
}