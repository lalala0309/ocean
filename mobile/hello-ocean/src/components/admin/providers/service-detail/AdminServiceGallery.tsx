import {
    useState,
} from "react";
import {
    Image,
    Pressable,
    ScrollView,
    View,
} from "react-native";

import type {
    AdminServiceImage,
} from "../../../../types/admin/providerServiceDetail";

type Props = {
    images: AdminServiceImage[];
};

export default function AdminServiceGallery({
    images,
}: Props) {
    const [
        activeImage,
        setActiveImage,
    ] = useState(
        images[0]?.imageUrl ?? "",
    );

    if (!activeImage) {
        return (
            <View className="h-72 bg-background" />
        );
    }

    return (
        <View className="bg-white">
            <Image
                source={{
                    uri: activeImage,
                }}
                className="h-72 w-full bg-background"
                resizeMode="cover"
            />

            {images.length > 1 && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    contentContainerClassName="gap-2 px-4 py-3"
                >
                    {images.map(
                        (image) => {
                            const active =
                                activeImage ===
                                image.imageUrl;

                            return (
                                <Pressable
                                    key={
                                        image.imageId
                                    }
                                    onPress={() => {
                                        setActiveImage(
                                            image.imageUrl,
                                        );
                                    }}
                                    className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${active
                                        ? "border-primary"
                                        : "border-transparent"
                                        }`}
                                >
                                    <Image
                                        source={{
                                            uri: image.imageUrl,
                                        }}
                                        className="h-full w-full"
                                        resizeMode="cover"
                                    />
                                </Pressable>
                            );
                        },
                    )}
                </ScrollView>
            )}
        </View>
    );
}
