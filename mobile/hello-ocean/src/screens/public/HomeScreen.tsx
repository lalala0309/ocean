import { Ionicons } from "@expo/vector-icons";
import type {
    NativeStackNavigationProp,
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import React, { useState } from "react";
import {
    Image,
    type ImageSourcePropType,
    Pressable,
    Text,
    View,
} from "react-native";

import PublicLayout from "../../layouts/PublicLayout";

import type { PublicStackParamList } from "../../navigation/types";
import { colors } from "../../theme/colors";

type Props = NativeStackScreenProps<PublicStackParamList, "Home">;
type BenefitType = "customer" | "provider";

type FeatureProps = {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    description: string;
};

type StepProps = {
    number: string;
    title: string;
    description: string;
};

type BenefitContentProps = {
    image: ImageSourcePropType;
    title: string;
    description: string;
    items: string[];
};

export default function HomeScreen({ navigation }: Props) {
    const [activeBenefit, setActiveBenefit] =
        useState<BenefitType>("customer");

    const benefitContent: BenefitContentProps =
        activeBenefit === "customer"
            ? {
                image: require("../../assets/images/forCustomer.png"),
                title: "Trải nghiệm dịch vụ tiện nghi tại nhà",
                description:
                    "Ocean giúp bạn tìm kiếm nhà cung cấp phù hợp, minh bạch về giá và thuận tiện khi đặt lịch.",
                items: [
                    "Đặt dịch vụ trong thời gian ngắn",
                    "Giá được công khai trước khi thực hiện",
                    "Hỗ trợ xử lý khiếu nại và tranh chấp",
                ],
            }
            : {
                image: require("../../assets/images/forProvider.png"),
                title: "Tạo nguồn thu nhập ổn định",
                description:
                    "Ocean giúp nhà cung cấp số hóa công việc và tiếp cận khách hàng có nhu cầu thực tế.",
                items: [
                    "Tiếp cận khách hàng liên tục",
                    "Chủ động lựa chọn thời gian làm việc",
                    "Quản lý lịch hẹn và thu nhập thuận tiện",
                ],
            };

    return (
        <PublicLayout navigation={navigation}>
            <HeroSection navigation={navigation} />

            <FeaturesSection />

            <HowItWorksSection />

            <BenefitsSection
                activeBenefit={activeBenefit}
                setActiveBenefit={setActiveBenefit}
                content={benefitContent}
            />

            <CallToActionSection
                navigation={navigation}
            />
        </PublicLayout>
    );
}

function HeroSection({
    navigation,
}: {
    navigation: NativeStackNavigationProp<PublicStackParamList>;
}) {
    return (
        <View className="bg-white px-5 pt-[34px]">
            <Text className="mt-[10px] text-[30px] font-black leading-[35px] text-text">
                Kinh doanh dịch vụ cùng{" "}
                <Text className="text-teal">
                    Nền tảng Ocean
                </Text>
            </Text>

            <Text className="mt-4 text-base leading-[25px] text-text-secondary">
                Kết nối khách hàng và hàng trăm nhà cung cấp dịch vụ
                uy tín trong một nền tảng duy nhất.
            </Text>

            <View className="mt-[4px] h-[350px] overflow-hidden">
                <Image
                    source={require("../../assets/images/index.png")}
                    className="h-full w-full"
                    resizeMode="contain"
                />
            </View>
            <View className="gap-2 mb-5">
                <Pressable
                    className="min-h-[54px] flex-row items-center justify-center gap-2.5 rounded-2xl bg-primary px-[18px] active:scale-[0.98] active:opacity-80"
                    onPress={() =>
                        navigation.navigate("ServiceRegistration")
                    }
                >
                    <Text className="text-[15px] font-extrabold text-white">
                        Đăng ký kinh doanh
                    </Text>

                    <Ionicons
                        name="arrow-forward"
                        size={18}
                        color={colors.white}
                    />
                </Pressable>

                <Pressable
                    className="min-h-[54px] flex-row items-center justify-center gap-2.5 rounded-2xl border-[1.5px] border-sky bg-white px-[18px] active:scale-[0.98] active:opacity-80"
                    onPress={() =>
                        navigation.navigate("ServiceCatalog")
                    }
                >
                    <Ionicons
                        name="search-outline"
                        size={18}
                        color={colors.primary}
                    />

                    <Text className="text-[15px] font-extrabold text-primary">
                        Khám phá dịch vụ
                    </Text>
                </Pressable>
            </View>


        </View>
    );
}

function SectionHeading({
    eyebrow,
    title,
    description,
}: {
    eyebrow: string;
    title: string;
    description?: string;
}) {
    return (
        <View className="mb-7 items-center">
            <Text className="mb-2 text-[11px] font-black tracking-[0.5px] text-teal">
                {eyebrow}
            </Text>

            <Text className="text-center text-[27px] font-black leading-[34px] text-primary">
                {title}
            </Text>

            {description ? (
                <Text className="mt-2.5 max-w-[340px] text-center text-sm leading-[21px] text-text-secondary">
                    {description}
                </Text>
            ) : null}
        </View>
    );
}

function FeaturesSection() {
    return (
        <View className="bg-[#EEF4F7] px-5 py-[54px]">
            <SectionHeading
                eyebrow="LỢI THẾ OCEAN"
                title="Vì sao đối tác chọn chúng tôi?"
                description="Hệ sinh thái giúp tối ưu quy trình vận hành và tiếp cận khách hàng hiệu quả."
            />

            <View className="gap-[14px]">
                <FeatureCard
                    icon="phone-portrait-outline"
                    title="Nhanh chóng & Linh hoạt"
                    description="Nhận yêu cầu và kết nối dịch vụ phù hợp trong thời gian ngắn."
                />
                <FeatureCard
                    icon="shield-checkmark-outline"
                    title="Minh bạch & Uy tín"
                    description="Quy trình xác nhận hai chiều giúp xây dựng hồ sơ năng lực đáng tin cậy."
                />
                <FeatureCard
                    icon="calendar-outline"
                    title="Tiện lợi tối đa"
                    description="Quản lý lịch hẹn, khách hàng và thu nhập trong cùng một ứng dụng."
                />
            </View>
        </View>
    );
}

function FeatureCard({
    icon,
    title,
    description,
}: FeatureProps) {
    return (
        <View className="flex-row gap-[15px] rounded-[22px] border border-[#DCE6EB] bg-white p-[18px] shadow-sm">
            <View className="h-[50px] w-[50px] items-center justify-center rounded-2xl bg-[#E4EDF1]">
                <Ionicons
                    name={icon}
                    size={24}
                    color={colors.primary}
                />
            </View>

            <View className="flex-1">
                <Text className="text-base font-extrabold leading-[21px] text-primary">
                    {title}
                </Text>

                <Text className="mt-[5px] text-[13px] leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </View>
    );
}

function HowItWorksSection() {
    return (
        <View className="bg-white px-5 py-[54px]">
            <SectionHeading
                eyebrow="QUY TRÌNH ĐƠN GIẢN"
                title="Cách Ocean vận hành"
                description="Chỉ với ba bước để kết nối nhu cầu của khách hàng với nhà cung cấp."
            />

            <View className="gap-[14px]">
                <StepCard
                    number="01"
                    title="Tìm và đặt dịch vụ"
                    description="Lựa chọn dịch vụ theo giá, đánh giá và vị trí."
                />
                <StepCard
                    number="02"
                    title="Thực hiện và kiểm tra"
                    description="Nhà cung cấp xác nhận và thực hiện theo lịch hẹn."
                />
                <StepCard
                    number="03"
                    title="Thanh toán và đánh giá"
                    description="Thanh toán minh bạch và để lại phản hồi sau dịch vụ."
                />
            </View>
        </View>
    );
}

function StepCard({ number, title, description }: StepProps) {
    return (
        <View className="flex-row items-center gap-[15px] rounded-[20px] border border-border bg-white p-[18px]">
            <View className="h-[46px] w-[46px] items-center justify-center rounded-full bg-primary">
                <Text className="text-[13px] font-black text-white">
                    {number}
                </Text>
            </View>

            <View className="flex-1">
                <Text className="text-base font-extrabold text-primary">
                    {title}
                </Text>

                <Text className="mt-1 text-[13px] leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </View>
    );
}

function BenefitsSection({
    activeBenefit,
    setActiveBenefit,
    content,
}: {
    activeBenefit: BenefitType;
    setActiveBenefit: React.Dispatch<
        React.SetStateAction<BenefitType>
    >;
    content: BenefitContentProps;
}) {
    return (
        <View className="bg-cream/60 px-5 py-[54px]">
            <SectionHeading
                eyebrow="GIÁ TRỊ CỘNG ĐỒNG"
                title="Lợi ích dành cho mọi người"
            />

            <View className="flex-row rounded-2xl bg-[#E4EDF1] p-[5px]">
                <BenefitTab
                    active={activeBenefit === "customer"}
                    icon="person-outline"
                    label="Khách hàng"
                    onPress={() => setActiveBenefit("customer")}
                />

                <BenefitTab
                    active={activeBenefit === "provider"}
                    icon="briefcase-outline"
                    label="Nhà cung cấp"
                    onPress={() => setActiveBenefit("provider")}
                />
            </View>

            <View className="mt-[18px] overflow-hidden rounded-3xl bg-white">
                <Image
                    source={content.image}
                    className="h-[210px] w-full bg-[#E4EDF1]"
                    resizeMode="cover"
                />

                <View className="p-5">
                    <Text className="text-[21px] font-black leading-7 text-teal">
                        {content.title}
                    </Text>

                    <Text className="mt-2.5 text-sm leading-[22px] text-text-secondary">
                        {content.description}
                    </Text>

                    <View className="mt-[18px] gap-3">
                        {content.items.map((item) => (
                            <View
                                key={item}
                                className="flex-row items-center gap-2.5"
                            >
                                <View className="h-6 w-6 items-center justify-center rounded-full bg-[#DFF5EA]">
                                    <Ionicons
                                        name="checkmark"
                                        size={14}
                                        color={colors.success}
                                    />
                                </View>

                                <Text className="flex-1 text-[13px] font-semibold leading-[19px] text-slate-700">
                                    {item}
                                </Text>
                            </View>
                        ))}
                    </View>
                </View>
            </View>
        </View>
    );
}

function BenefitTab({
    active,
    icon,
    label,
    onPress,
}: {
    active: boolean;
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
}) {
    return (
        <Pressable
            className={`min-h-[43px] flex-1 flex-row items-center justify-center gap-[7px] rounded-xl ${active ? "bg-teal" : ""
                }`}
            onPress={onPress}
        >
            <Ionicons
                name={icon}
                size={17}
                color={
                    active
                        ? colors.white
                        : colors.textSecondary
                }
            />

            <Text
                className={`text-[13px] font-extrabold ${active
                    ? "text-white"
                    : "text-text-secondary"
                    }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

function CallToActionSection({
    navigation,
}: {
    navigation: NativeStackNavigationProp<PublicStackParamList>;
}) {
    return (
        <View className="bg-white px-5 py-12">
            <View className="items-center rounded-[28px] bg-teal px-[22px] py-[34px]">
                <View className="h-[54px] w-[54px] items-center justify-center rounded-[18px] bg-white">
                    <Ionicons
                        name="rocket-outline"
                        size={28}
                        color={colors.primary}
                    />
                </View>

                <Text className="mt-[18px] text-center text-[26px] font-black leading-[33px] text-white">
                    Sẵn sàng bứt phá doanh số?
                </Text>

                <Text className="mt-2.5 text-center text-sm leading-[22px] text-[#E5EEF2]">
                    Tham gia cộng đồng Ocean để tiếp cận những yêu cầu
                    dịch vụ phù hợp quanh bạn.
                </Text>

                <Pressable
                    className="mt-[22px] min-h-[52px] w-full flex-row items-center justify-center gap-[9px] rounded-[15px] bg-white active:opacity-80"
                    onPress={() =>
                        navigation.navigate("ServiceRegistration")
                    }
                >
                    <Text className="text-[15px] font-extrabold text-primary">
                        Đăng ký kinh doanh
                    </Text>

                    <Ionicons
                        name="arrow-forward"
                        size={18}
                        color={colors.primary}
                    />
                </Pressable>
            </View>
        </View>
    );
}
