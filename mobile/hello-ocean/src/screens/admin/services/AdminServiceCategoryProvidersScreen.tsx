import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    Search,
    X,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminCategoryProviderItem from "../../../components/admin/services/categories/AdminCategoryProviderItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

import type {
    AdminCategoryProvider,
} from "../../../types/admin/serviceCategory";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminServiceCategoryProviders"
    >;

const mockProviders: AdminCategoryProvider[] =
    [
        {
            providerId: 201,

            providerName:
                "Minh Anh Home Care",

            ownerFullName:
                "Nguyễn Minh Anh",

            avatarUrl:
                "https://picsum.photos/seed/provider-cat-201/300/300",

            providerType:
                "ORGANIZATION",

            rating: 4.8,

            serviceCount: 12,
        },

        {
            providerId: 202,

            providerName:
                "Clean House",

            ownerFullName:
                "Trần Quốc Duy",

            avatarUrl:
                "https://picsum.photos/seed/provider-cat-202/300/300",

            providerType:
                "ORGANIZATION",

            rating: 4.7,

            serviceCount: 8,
        },

        {
            providerId: 203,

            providerName:
                "Nguyễn Hoàng Nam",

            ownerFullName: null,

            avatarUrl:
                "https://picsum.photos/seed/provider-cat-203/300/300",

            providerType:
                "INDIVIDUAL",

            rating: 4.9,

            serviceCount: 5,
        },

        {
            providerId: 204,

            providerName:
                "Điện lạnh Thành Công",

            ownerFullName:
                "Lê Thành Công",

            avatarUrl:
                "https://picsum.photos/seed/provider-cat-204/300/300",

            providerType:
                "ORGANIZATION",

            rating: 4.6,

            serviceCount: 10,
        },
    ];

export default function AdminServiceCategoryProvidersScreen({
    navigation,
    route,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const filteredProviders =
        useMemo(() => {
            const search =
                normalizeText(
                    keyword,
                );

            if (!search) {
                return mockProviders;
            }

            return mockProviders.filter(
                (provider) =>
                    normalizeText(
                        provider.providerName,
                    ).includes(
                        search,
                    ) ||
                    normalizeText(
                        provider.ownerFullName ??
                        "",
                    ).includes(
                        search,
                    ),
            );
        }, [keyword]);

    return (
        <AdminLayout>
            <AdminPageHeader
                title={
                    route.params
                        .categoryName
                }
                subtitle={`${mockProviders.length} nhà cung cấp`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-3 pb-10 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                <View className="mb-3">
                    <Text className="text-base font-semibold text-text">
                        Nhà cung cấp kinh doanh
                    </Text>

                    <Text className="mt-0.5 text-xs text-text-secondary">
                        Danh sách nhà cung cấp thuộc loại dịch vụ{" "}
                        {
                            route.params
                                .categoryName
                        }
                    </Text>
                </View>

                <View className="mb-3 flex-row items-center gap-2 rounded-xl border border-border bg-white px-3">
                    <Search
                        size={17}
                        color="#64748B"
                    />

                    <TextInput
                        value={keyword}
                        onChangeText={
                            setKeyword
                        }
                        placeholder="Tìm nhà cung cấp..."
                        placeholderTextColor="#94A3B8"
                        className="flex-1 py-3 text-sm text-text"
                    />

                    {!!keyword && (
                        <X
                            size={16}
                            color="#94A3B8"
                            onPress={() => {
                                setKeyword("");
                            }}
                        />
                    )}
                </View>

                {filteredProviders.length ===
                    0 ? (
                    <View className="items-center rounded-xl border border-border bg-white px-4 py-8">
                        <Text className="text-sm font-semibold text-text">
                            Chưa có nhà cung cấp
                        </Text>

                        <Text className="mt-1 text-center text-xs text-text-secondary">
                            Loại dịch vụ này chưa có nhà cung cấp kinh doanh.
                        </Text>
                    </View>
                ) : (
                    <View className="overflow-hidden rounded-xl border border-border bg-white">
                        {filteredProviders.map(
                            (
                                provider,
                                index,
                            ) => (
                                <AdminCategoryProviderItem
                                    key={
                                        provider.providerId
                                    }
                                    provider={
                                        provider
                                    }
                                    showDivider={
                                        index <
                                        filteredProviders.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminProviderDetail",
                                            {
                                                providerId:
                                                    provider.providerId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>
        </AdminLayout>
    );
}

function normalizeText(
    value: string,
) {
    return value
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            "",
        );
}
