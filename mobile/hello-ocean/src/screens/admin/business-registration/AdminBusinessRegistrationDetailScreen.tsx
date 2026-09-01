import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import type {
    LucideIcon,
} from "lucide-react-native";
import {
    BadgeCheck,
    Building2,
    CalendarDays,
    Check,
    CircleUserRound,
    Clock3,
    FileBadge,
    FileCheck2,
    FileText,
    IdCard,
    KeyRound,
    Mail,
    MapPin,
    MessageSquareText,
    Phone,
    ShieldCheck,
    Store,
    UserRound,
    X,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import AdminSection from "../../../components/admin/AdminSection";
import AdminBadge from "../../../components/admin/common/AdminBadge";
import AdminConfirmDialog from "../../../components/admin/common/AdminConfirmDialog";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminBusinessRegistrationDetail"
    >;

type ProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

type RegistrationStatus =
    | "PENDING"
    | "NEED_SUPPLEMENT"
    | "APPROVED"
    | "REJECTED";

type ConfirmAction =
    | "APPROVE"
    | null;

type RegistrationTimelineItem = {
    id: number;
    title: string;
    description: string;
    time: string;
    completed: boolean;
};

type BusinessRegistrationDetail = {
    requestId: number;
    ownerAuthId: number;

    username: string;
    accountRole: string;
    accountCreatedAt: string;
    emailVerified: boolean;

    fullName: string;
    email: string;
    phone: string;
    dateOfBirth: string;
    gender: string;

    address: string;
    ward: string;
    district: string;
    province: string;
    latitude: number;
    longitude: number;

    shopName: string;
    shopPhone: string;
    providerType: ProviderType;

    serviceCategoryId: number;
    serviceCategoryName: string;

    status: RegistrationStatus;
    createdAt: string;
    reviewedAt?: string | null;
    rejectReason?: string | null;
    supplementReason?: string | null;

    identityNumber: string;
    identityFrontUrl: string;
    identityBackUrl: string;
    selfieUrl: string;

    experienceYears?: number | null;
    experienceDescription?: string | null;
    certificateUrl?: string | null;

    representativeName?: string | null;
    representativePosition?: string | null;

    businessName?: string | null;
    businessLicenseNumber?: string | null;
    businessLicenseUrl?: string | null;
    taxCode?: string | null;
    licenseIssuedDate?: string | null;
    licenseIssuedBy?: string | null;
    registeredBusinessLine?: string | null;

    adminNote?: string | null;

    timeline: RegistrationTimelineItem[];
};

const mockRequests: BusinessRegistrationDetail[] = [
    {
        requestId: 101,
        ownerAuthId: 7,

        username: "minhanh",
        accountRole: "PROVIDER_INDIVIDUAL",
        accountCreatedAt: "2026-08-01T09:15:00",
        emailVerified: true,

        fullName: "Trần Minh Anh",
        email: "minhanh@gmail.com",
        phone: "0912345678",
        dateOfBirth: "20/03/2000",
        gender: "Nữ",

        address: "123 Nguyễn Văn Cừ",
        ward: "Phường An Khánh",
        district: "Quận Ninh Kiều",
        province: "Thành phố Cần Thơ",
        latitude: 10.034295,
        longitude: 105.77271,

        shopName: "Minh Anh Home Care",
        shopPhone: "0912345678",
        providerType: "INDIVIDUAL",

        serviceCategoryId: 3,
        serviceCategoryName:
            "Vệ sinh gia đình",

        status: "PENDING",
        createdAt:
            "2026-08-04T08:35:00",
        reviewedAt: null,
        rejectReason: null,
        supplementReason: null,

        identityNumber:
            "092200012345",
        identityFrontUrl:
            "https://picsum.photos/seed/cccd-front-101/900/560",
        identityBackUrl:
            "https://picsum.photos/seed/cccd-back-101/900/560",
        selfieUrl:
            "https://picsum.photos/seed/selfie-101/700/900",

        experienceYears: 4,
        experienceDescription:
            "Có kinh nghiệm vệ sinh nhà ở, căn hộ, văn phòng và vệ sinh sau xây dựng. Đã từng làm việc tại một công ty dịch vụ vệ sinh trong 3 năm.",
        certificateUrl:
            "https://picsum.photos/seed/certificate-101/900/1200",

        representativeName: null,
        representativePosition: null,

        businessName: null,
        businessLicenseNumber: null,
        businessLicenseUrl: null,
        taxCode: null,
        licenseIssuedDate: null,
        licenseIssuedBy: null,
        registeredBusinessLine: null,

        adminNote: "",

        timeline: [
            {
                id: 1,
                title: "Tạo hồ sơ đăng ký",
                description:
                    "Người dùng bắt đầu đăng ký trở thành nhà cung cấp.",
                time: "04/08/2026, 08:35",
                completed: true,
            },
            {
                id: 2,
                title: "Tải giấy tờ định danh",
                description:
                    "Đã tải CCCD mặt trước, mặt sau và ảnh chân dung.",
                time: "04/08/2026, 08:39",
                completed: true,
            },
            {
                id: 3,
                title: "Gửi hồ sơ xét duyệt",
                description:
                    "Hồ sơ đã được chuyển đến quản trị viên.",
                time: "04/08/2026, 08:42",
                completed: true,
            },
            {
                id: 4,
                title: "Chờ quản trị viên xử lý",
                description:
                    "Hồ sơ đang nằm trong hàng chờ xét duyệt.",
                time: "Hiện tại",
                completed: false,
            },
        ],
    },
    {
        requestId: 102,
        ownerAuthId: 8,

        username: "phuc.company",
        accountRole:
            "PROVIDER_ORGANIZATION",
        accountCreatedAt:
            "2026-07-30T13:10:00",
        emailVerified: true,

        fullName: "Nguyễn Hoàng Phúc",
        email:
            "phuc.company@gmail.com",
        phone: "0987654321",
        dateOfBirth: "12/11/1992",
        gender: "Nam",

        address: "88 đường 30 Tháng 4",
        ward: "Phường Hưng Lợi",
        district: "Quận Ninh Kiều",
        province: "Thành phố Cần Thơ",
        latitude: 10.020812,
        longitude: 105.768245,

        shopName:
            "Ocean Service Cần Thơ",
        shopPhone: "02923888888",
        providerType: "ORGANIZATION",

        serviceCategoryId: 5,
        serviceCategoryName:
            "Sửa chữa điện lạnh",

        status: "PENDING",
        createdAt:
            "2026-08-03T14:20:00",
        reviewedAt: null,
        rejectReason: null,
        supplementReason: null,

        identityNumber:
            "092192001234",
        identityFrontUrl:
            "https://picsum.photos/seed/cccd-front-102/900/560",
        identityBackUrl:
            "https://picsum.photos/seed/cccd-back-102/900/560",
        selfieUrl:
            "https://picsum.photos/seed/selfie-102/700/900",

        experienceYears: null,
        experienceDescription: null,
        certificateUrl: null,

        representativeName:
            "Nguyễn Hoàng Phúc",
        representativePosition:
            "Giám đốc",

        businessName:
            "Công ty TNHH Ocean Service Cần Thơ",
        businessLicenseNumber:
            "1801765432-001",
        businessLicenseUrl:
            "https://picsum.photos/seed/license-102/900/1200",
        taxCode: "1801765432",
        licenseIssuedDate: "15/06/2023",
        licenseIssuedBy:
            "Sở Kế hoạch và Đầu tư thành phố Cần Thơ",
        registeredBusinessLine:
            "Sửa chữa, bảo trì và lắp đặt thiết bị điện lạnh",

        adminNote: "",

        timeline: [
            {
                id: 1,
                title: "Tạo hồ sơ tổ chức",
                description:
                    "Tài khoản tổ chức bắt đầu quy trình đăng ký.",
                time: "03/08/2026, 14:20",
                completed: true,
            },
            {
                id: 2,
                title: "Tải giấy tờ pháp lý",
                description:
                    "Đã tải CCCD người đại diện và giấy phép kinh doanh.",
                time: "03/08/2026, 14:28",
                completed: true,
            },
            {
                id: 3,
                title: "Gửi hồ sơ xét duyệt",
                description:
                    "Hồ sơ đã được chuyển đến quản trị viên.",
                time: "03/08/2026, 14:35",
                completed: true,
            },
            {
                id: 4,
                title: "Chờ quản trị viên xử lý",
                description:
                    "Hồ sơ đang nằm trong hàng chờ xét duyệt.",
                time: "Hiện tại",
                completed: false,
            },
        ],
    },
];

export default function AdminBusinessRegistrationDetailScreen({
    navigation,
    route,
}: Props) {
    const request =
        useMemo(() => {
            return (
                mockRequests.find(
                    (item) =>
                        item.requestId ===
                        route.params.requestId,
                ) ??
                mockRequests[0]
            );
        }, [
            route.params.requestId,
        ]);

    const [
        status,
        setStatus,
    ] =
        useState<RegistrationStatus>(
            request.status,
        );

    const [
        rejectReason,
        setRejectReason,
    ] = useState(
        request.rejectReason ?? "",
    );

    const [
        supplementReason,
        setSupplementReason,
    ] = useState(
        request.supplementReason ?? "",
    );

    const [
        adminNote,
        setAdminNote,
    ] = useState(
        request.adminNote ?? "",
    );

    const [
        confirmAction,
        setConfirmAction,
    ] =
        useState<ConfirmAction>(
            null,
        );

    const [
        rejectModalVisible,
        setRejectModalVisible,
    ] = useState(false);

    const [
        supplementModalVisible,
        setSupplementModalVisible,
    ] = useState(false);

    const [
        selectedDocument,
        setSelectedDocument,
    ] = useState<{
        title: string;
        imageUrl: string;
    } | null>(null);

    const statusConfig =
        getStatusConfig(status);

    const handleApprove = () => {
        setStatus("APPROVED");
        setRejectReason("");
        setSupplementReason("");
        setConfirmAction(null);

        console.log(
            "Đã phê duyệt hồ sơ:",
            request.requestId,
        );
    };

    const handleReject = () => {
        const normalizedReason =
            rejectReason.trim();

        if (!normalizedReason) {
            return;
        }

        setStatus("REJECTED");
        setRejectReason(
            normalizedReason,
        );
        setSupplementReason("");
        setRejectModalVisible(false);

        console.log(
            "Đã từ chối hồ sơ:",
            request.requestId,
            normalizedReason,
        );
    };

    const handleRequestSupplement =
        () => {
            const normalizedReason =
                supplementReason.trim();

            if (!normalizedReason) {
                return;
            }

            setStatus(
                "NEED_SUPPLEMENT",
            );
            setSupplementReason(
                normalizedReason,
            );
            setRejectReason("");
            setSupplementModalVisible(
                false,
            );

            console.log(
                "Yêu cầu bổ sung hồ sơ:",
                request.requestId,
                normalizedReason,
            );
        };

    const handleOpenMap = () => {
        console.log(
            "Mở bản đồ tại:",
            request.latitude,
            request.longitude,
        );
    };

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Thẩm định hồ sơ"
                subtitle={`Mã hồ sơ HS${request.requestId}`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-5 pb-12 pt-5"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                {/* Tổng quan */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-center gap-3">
                        <View className="h-14 w-14 items-center justify-center rounded-xl bg-sky">
                            {request.providerType ===
                                "INDIVIDUAL" ? (
                                <UserRound
                                    size={25}
                                    color="#2F416D"
                                />
                            ) : (
                                <Building2
                                    size={25}
                                    color="#2F416D"
                                />
                            )}
                        </View>

                        <View className="flex-1">
                            <Text
                                numberOfLines={2}
                                className="text-lg font-black text-text"
                            >
                                {request.shopName}
                            </Text>

                            <Text className="mt-1 text-sm text-text-secondary">
                                {request.providerType ===
                                    "INDIVIDUAL"
                                    ? "Nhà cung cấp cá nhân"
                                    : "Nhà cung cấp tổ chức"}
                            </Text>

                            <View className="mt-3 flex-row flex-wrap gap-2">
                                <AdminBadge
                                    label={
                                        statusConfig.label
                                    }
                                    variant={
                                        statusConfig.variant
                                    }
                                />

                                <AdminBadge
                                    label={
                                        request.serviceCategoryName
                                    }
                                    variant="info"
                                />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Tài khoản đăng ký */}
                <AdminSection
                    title="Thông tin tài khoản"
                    description="Tài khoản thực hiện đăng ký nhà cung cấp"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <DetailRow
                            icon={KeyRound}
                            label="Mã tài khoản"
                            value={`#${request.ownerAuthId}`}
                        />

                        <DetailRow
                            icon={CircleUserRound}
                            label="Tên đăng nhập"
                            value={request.username}
                        />

                        <DetailRow
                            icon={ShieldCheck}
                            label="Vai trò đăng ký"
                            value={request.accountRole}
                        />

                        <DetailRow
                            icon={Mail}
                            label="Email đã xác thực"
                            value={
                                request.emailVerified
                                    ? "Đã xác thực"
                                    : "Chưa xác thực"
                            }
                        />

                        <DetailRow
                            icon={CalendarDays}
                            label="Ngày tạo tài khoản"
                            value={formatDateTime(
                                request.accountCreatedAt,
                            )}
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Tiến trình hồ sơ */}
                <AdminSection
                    title="Tiến trình hồ sơ"
                    description="Các bước đã thực hiện trong quá trình đăng ký"
                >
                    <View className="rounded-2xl border border-border bg-white px-4 py-2">
                        {request.timeline.map(
                            (
                                item,
                                index,
                            ) => (
                                <TimelineItem
                                    key={item.id}
                                    item={item}
                                    isLast={
                                        index ===
                                        request.timeline
                                            .length -
                                        1
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {/* Chủ sở hữu */}
                <AdminSection
                    title={
                        request.providerType ===
                            "ORGANIZATION"
                            ? "Người đại diện"
                            : "Chủ sở hữu"
                    }
                    description="Thông tin người đăng ký vận hành"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <DetailRow
                            icon={UserRound}
                            label="Họ và tên"
                            value={
                                request.fullName
                            }
                        />

                        {request.providerType ===
                            "ORGANIZATION" && (
                                <DetailRow
                                    icon={
                                        BadgeCheck
                                    }
                                    label="Chức vụ"
                                    value={
                                        request.representativePosition ||
                                        "Chưa cung cấp"
                                    }
                                />
                            )}

                        <DetailRow
                            icon={Mail}
                            label="Email"
                            value={
                                request.email
                            }
                        />

                        <DetailRow
                            icon={Phone}
                            label="Số điện thoại"
                            value={
                                request.phone
                            }
                        />

                        <DetailRow
                            icon={
                                CalendarDays
                            }
                            label="Ngày sinh"
                            value={
                                request.dateOfBirth
                            }
                        />

                        <DetailRow
                            icon={UserRound}
                            label="Giới tính"
                            value={
                                request.gender
                            }
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Địa chỉ */}
                <AdminSection
                    title="Địa chỉ và vị trí"
                    description="Vị trí đăng ký hoạt động"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <DetailRow
                            icon={MapPin}
                            label="Địa chỉ"
                            value={
                                request.address
                            }
                        />

                        <DetailRow
                            icon={MapPin}
                            label="Phường/Xã"
                            value={request.ward}
                        />

                        <DetailRow
                            icon={MapPin}
                            label="Quận/Huyện"
                            value={
                                request.district
                            }
                        />

                        <DetailRow
                            icon={MapPin}
                            label="Tỉnh/Thành phố"
                            value={
                                request.province
                            }
                        />

                        <Pressable
                            onPress={
                                handleOpenMap
                            }
                            className="flex-row items-center gap-3 px-4 py-4 active:bg-cream"
                        >
                            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                                <MapPin
                                    size={17}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="flex-1">
                                <Text className="text-sm font-bold text-text">
                                    Xem trên bản đồ
                                </Text>

                                <Text className="mt-1 text-xs text-text-secondary">
                                    {request.latitude},{" "}
                                    {
                                        request.longitude
                                    }
                                </Text>
                            </View>

                            <Text className="text-xs font-bold text-primary">
                                Mở
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                {/* Thông tin đăng ký */}
                <AdminSection
                    title="Thông tin nhà cung cấp"
                    description="Thương hiệu và lĩnh vực đăng ký"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <DetailRow
                            icon={Store}
                            label="Tên thương hiệu"
                            value={
                                request.shopName
                            }
                        />

                        <DetailRow
                            icon={Phone}
                            label="Điện thoại cửa hàng"
                            value={
                                request.shopPhone
                            }
                        />

                        <DetailRow
                            icon={
                                FileCheck2
                            }
                            label="Loại nhà cung cấp"
                            value={
                                request.providerType ===
                                    "INDIVIDUAL"
                                    ? "Cá nhân"
                                    : "Tổ chức"
                            }
                        />

                        <DetailRow
                            icon={FileBadge}
                            label="Lĩnh vực dịch vụ"
                            value={
                                request.serviceCategoryName
                            }
                            showDivider={false}
                        />
                    </View>
                </AdminSection>

                {/* Giấy tờ định danh */}
                <AdminSection
                    title="Giấy tờ định danh"
                    description={`Số CCCD: ${request.identityNumber}`}
                >
                    <View className="gap-3">
                        <DocumentCard
                            title="CCCD mặt trước"
                            description="Ảnh mặt trước giấy tờ định danh"
                            icon={IdCard}
                            imageUrl={
                                request.identityFrontUrl
                            }
                            onPress={() => {
                                setSelectedDocument({
                                    title:
                                        "CCCD mặt trước",
                                    imageUrl:
                                        request.identityFrontUrl,
                                });
                            }}
                        />

                        <DocumentCard
                            title="CCCD mặt sau"
                            description="Ảnh mặt sau giấy tờ định danh"
                            icon={IdCard}
                            imageUrl={
                                request.identityBackUrl
                            }
                            onPress={() => {
                                setSelectedDocument({
                                    title:
                                        "CCCD mặt sau",
                                    imageUrl:
                                        request.identityBackUrl,
                                });
                            }}
                        />

                        <DocumentCard
                            title="Ảnh chân dung xác minh"
                            description="Ảnh khuôn mặt của người đăng ký"
                            icon={
                                CircleUserRound
                            }
                            imageUrl={
                                request.selfieUrl
                            }
                            onPress={() => {
                                setSelectedDocument({
                                    title:
                                        "Ảnh chân dung xác minh",
                                    imageUrl:
                                        request.selfieUrl,
                                });
                            }}
                        />
                    </View>
                </AdminSection>

                {/* Cá nhân */}
                {request.providerType ===
                    "INDIVIDUAL" && (
                        <>
                            <AdminSection
                                title="Kinh nghiệm"
                                description="Thông tin năng lực của nhà cung cấp cá nhân"
                            >
                                <View className="rounded-2xl border border-border bg-white p-4">
                                    <View className="flex-row items-center justify-between">
                                        <Text className="text-sm text-text-secondary">
                                            Số năm kinh nghiệm
                                        </Text>

                                        <Text className="text-base font-black text-primary">
                                            {request.experienceYears ??
                                                0}{" "}
                                            năm
                                        </Text>
                                    </View>

                                    <View className="mt-4 border-t border-border pt-4">
                                        <Text className="text-xs font-bold uppercase text-text-secondary">
                                            Mô tả kinh nghiệm
                                        </Text>

                                        <Text className="mt-2 text-sm leading-6 text-text">
                                            {request.experienceDescription ||
                                                "Chưa cung cấp mô tả kinh nghiệm."}
                                        </Text>
                                    </View>
                                </View>
                            </AdminSection>

                            <AdminSection
                                title="Chứng chỉ chuyên môn"
                                description="Tài liệu chứng minh năng lực"
                            >
                                <DocumentCard
                                    title="Chứng chỉ chuyên môn"
                                    description="Chứng chỉ do người đăng ký cung cấp"
                                    icon={
                                        FileCheck2
                                    }
                                    imageUrl={
                                        request.certificateUrl ??
                                        ""
                                    }
                                    onPress={() => {
                                        if (
                                            request.certificateUrl
                                        ) {
                                            setSelectedDocument({
                                                title:
                                                    "Chứng chỉ chuyên môn",
                                                imageUrl:
                                                    request.certificateUrl,
                                            });
                                        }
                                    }}
                                />
                            </AdminSection>
                        </>
                    )}

                {/* Tổ chức */}
                {request.providerType ===
                    "ORGANIZATION" && (
                        <>
                            <AdminSection
                                title="Thông tin pháp lý"
                                description="Thông tin đăng ký của doanh nghiệp hoặc tổ chức"
                            >
                                <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                    <DetailRow
                                        icon={
                                            Building2
                                        }
                                        label="Tên doanh nghiệp"
                                        value={
                                            request.businessName ||
                                            "Chưa cung cấp"
                                        }
                                    />

                                    <DetailRow
                                        icon={
                                            FileText
                                        }
                                        label="Số giấy phép"
                                        value={
                                            request.businessLicenseNumber ||
                                            "Chưa cung cấp"
                                        }
                                    />

                                    <DetailRow
                                        icon={
                                            FileBadge
                                        }
                                        label="Mã số thuế"
                                        value={
                                            request.taxCode ||
                                            "Chưa cung cấp"
                                        }
                                    />

                                    <DetailRow
                                        icon={
                                            CalendarDays
                                        }
                                        label="Ngày cấp"
                                        value={
                                            request.licenseIssuedDate ||
                                            "Chưa cung cấp"
                                        }
                                    />

                                    <DetailRow
                                        icon={
                                            Building2
                                        }
                                        label="Cơ quan cấp"
                                        value={
                                            request.licenseIssuedBy ||
                                            "Chưa cung cấp"
                                        }
                                    />

                                    <DetailRow
                                        icon={
                                            Store
                                        }
                                        label="Ngành nghề"
                                        value={
                                            request.registeredBusinessLine ||
                                            "Chưa cung cấp"
                                        }
                                        showDivider={false}
                                    />
                                </View>
                            </AdminSection>

                            <AdminSection
                                title="Giấy phép kinh doanh"
                                description="Tài liệu pháp lý được tải lên"
                            >
                                <DocumentCard
                                    title="Giấy phép kinh doanh"
                                    description={`Mã số thuế: ${request.taxCode ||
                                        "Chưa cung cấp"
                                        }`}
                                    icon={FileText}
                                    imageUrl={
                                        request.businessLicenseUrl ??
                                        ""
                                    }
                                    onPress={() => {
                                        if (
                                            request.businessLicenseUrl
                                        ) {
                                            setSelectedDocument({
                                                title:
                                                    "Giấy phép kinh doanh",
                                                imageUrl:
                                                    request.businessLicenseUrl,
                                            });
                                        }
                                    }}
                                />
                            </AdminSection>
                        </>
                    )}

                {/* Ghi chú Admin */}
                <AdminSection
                    title="Ghi chú nội bộ"
                    description="Chỉ quản trị viên có thể xem nội dung này"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <TextInput
                            value={adminNote}
                            onChangeText={
                                setAdminNote
                            }
                            placeholder="Nhập ghi chú trong quá trình thẩm định..."
                            placeholderTextColor="#94A3B8"
                            multiline
                            textAlignVertical="top"
                            className="min-h-[110px] rounded-xl border border-border bg-background px-4 py-3 text-sm leading-5 text-text"
                        />

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Đã lưu ghi chú:",
                                    adminNote,
                                );
                            }}
                            className="mt-3 self-end rounded-xl bg-primary px-4 py-3 active:opacity-80"
                        >
                            <Text className="text-sm font-bold text-white">
                                Lưu ghi chú
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                {/* Kết quả */}
                {status ===
                    "REJECTED" && (
                        <ResultBox
                            title="Hồ sơ đã bị từ chối"
                            content={
                                rejectReason ||
                                "Không có lý do từ chối."
                            }
                            danger
                        />
                    )}

                {status ===
                    "NEED_SUPPLEMENT" && (
                        <ResultBox
                            title="Đã yêu cầu bổ sung"
                            content={
                                supplementReason ||
                                "Chưa có nội dung yêu cầu bổ sung."
                            }
                        />
                    )}

                {/* Thao tác */}
                {status ===
                    "PENDING" && (
                        <AdminSection
                            title="Xử lý hồ sơ"
                            description="Kiểm tra kỹ thông tin và giấy tờ trước khi quyết định"
                        >
                            <View className="gap-3">
                                <Pressable
                                    onPress={() => {
                                        setConfirmAction(
                                            "APPROVE",
                                        );
                                    }}
                                    className="flex-row items-center justify-center gap-2 rounded-xl bg-success px-4 py-4 active:opacity-80"
                                >
                                    <Check
                                        size={19}
                                        color="#FFFFFF"
                                    />

                                    <Text className="text-sm font-black text-white">
                                        Phê duyệt hồ sơ
                                    </Text>
                                </Pressable>

                                <View className="flex-row gap-3">
                                    <Pressable
                                        onPress={() => {
                                            setSupplementModalVisible(
                                                true,
                                            );
                                        }}
                                        className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-primary bg-white px-3 py-4 active:bg-sky/30"
                                    >
                                        <MessageSquareText
                                            size={18}
                                            color="#2F416D"
                                        />

                                        <Text className="text-xs font-black text-primary">
                                            Yêu cầu bổ sung
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        onPress={() => {
                                            setRejectModalVisible(
                                                true,
                                            );
                                        }}
                                        className="flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-danger bg-white px-3 py-4 active:bg-danger/5"
                                    >
                                        <X
                                            size={18}
                                            color="#DC2626"
                                        />

                                        <Text className="text-xs font-black text-danger">
                                            Từ chối
                                        </Text>
                                    </Pressable>
                                </View>
                            </View>
                        </AdminSection>
                    )}
            </ScrollView>

            <AdminConfirmDialog
                visible={
                    confirmAction ===
                    "APPROVE"
                }
                title="Phê duyệt hồ sơ"
                message="Bạn có chắc muốn phê duyệt hồ sơ đăng ký nhà cung cấp này không?"
                confirmText="Phê duyệt"
                onCancel={() => {
                    setConfirmAction(null);
                }}
                onConfirm={
                    handleApprove
                }
            />

            <ReasonModal
                visible={
                    supplementModalVisible
                }
                title="Yêu cầu bổ sung"
                description="Nhập rõ giấy tờ hoặc thông tin người đăng ký cần bổ sung."
                placeholder="Ví dụ: Vui lòng tải lại CCCD mặt trước rõ hơn..."
                value={supplementReason}
                confirmLabel="Gửi yêu cầu"
                onChangeText={
                    setSupplementReason
                }
                onCancel={() => {
                    setSupplementModalVisible(
                        false,
                    );
                    setSupplementReason(
                        request.supplementReason ??
                        "",
                    );
                }}
                onConfirm={
                    handleRequestSupplement
                }
            />

            <ReasonModal
                visible={
                    rejectModalVisible
                }
                title="Từ chối hồ sơ"
                description="Nhập lý do để người đăng ký biết nội dung không đạt yêu cầu."
                placeholder="Nhập lý do từ chối..."
                value={rejectReason}
                confirmLabel="Xác nhận từ chối"
                danger
                onChangeText={
                    setRejectReason
                }
                onCancel={() => {
                    setRejectModalVisible(
                        false,
                    );
                    setRejectReason(
                        request.rejectReason ??
                        "",
                    );
                }}
                onConfirm={
                    handleReject
                }
            />

            <DocumentPreviewModal
                document={
                    selectedDocument
                }
                onClose={() => {
                    setSelectedDocument(null);
                }}
            />
        </AdminLayout>
    );
}

type TimelineItemProps = {
    item: RegistrationTimelineItem;
    isLast: boolean;
};

function TimelineItem({
    item,
    isLast,
}: TimelineItemProps) {
    return (
        <View className="flex-row">
            <View className="items-center">
                <View
                    className={`h-3 w-3 rounded-full ${item.completed
                        ? "bg-success"
                        : "border-2 border-primary bg-white"
                        }`}
                />

                {!isLast && (
                    <View className="my-1 w-px flex-1 bg-border" />
                )}
            </View>

            <View className="ml-3 flex-1 pb-5">
                <Text className="text-sm font-bold text-text">
                    {item.title}
                </Text>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {item.description}
                </Text>

                <View className="mt-2 flex-row items-center gap-1.5">
                    <Clock3
                        size={12}
                        color="#64748B"
                    />

                    <Text className="text-[11px] font-medium text-text-secondary">
                        {item.time}
                    </Text>
                </View>
            </View>
        </View>
    );
}

type ResultBoxProps = {
    title: string;
    content: string;
    danger?: boolean;
};

function ResultBox({
    title,
    content,
    danger = false,
}: ResultBoxProps) {
    return (
        <View
            className={`mb-6 rounded-2xl border p-4 ${danger
                ? "border-danger/20 bg-danger/5"
                : "border-primary/20 bg-sky/30"
                }`}
        >
            <Text
                className={`text-xs font-black uppercase ${danger
                    ? "text-danger"
                    : "text-primary"
                    }`}
            >
                {title}
            </Text>

            <Text className="mt-2 text-sm leading-6 text-text">
                {content}
            </Text>
        </View>
    );
}

type DetailRowProps = {
    icon: LucideIcon;
    label: string;
    value: string;
    showDivider?: boolean;
};

function DetailRow({
    icon: Icon,
    label,
    value,
    showDivider = true,
}: DetailRowProps) {
    return (
        <View
            className={`flex-row items-center gap-3 px-4 py-3 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-9 w-9 items-center justify-center rounded-lg bg-sky">
                <Icon
                    size={17}
                    color="#2F416D"
                />
            </View>

            <Text className="flex-1 text-sm text-text-secondary">
                {label}
            </Text>

            <Text
                numberOfLines={3}
                className="max-w-[58%] text-right text-sm font-bold text-text"
            >
                {value}
            </Text>
        </View>
    );
}

type DocumentCardProps = {
    title: string;
    description: string;
    icon: LucideIcon;
    imageUrl?: string | null;
    onPress?: () => void;
};

function DocumentCard({
    title,
    description,
    icon: Icon,
    imageUrl,
    onPress,
}: DocumentCardProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={!imageUrl}
            className="overflow-hidden rounded-2xl border border-border bg-white active:opacity-80"
        >
            {imageUrl ? (
                <Image
                    source={{
                        uri: imageUrl,
                    }}
                    className="h-48 w-full bg-background"
                    resizeMode="cover"
                />
            ) : (
                <View className="h-40 items-center justify-center bg-background">
                    <Icon
                        size={34}
                        color="#64748B"
                    />

                    <Text className="mt-3 text-sm font-semibold text-text-secondary">
                        Chưa có tài liệu
                    </Text>
                </View>
            )}

            <View className="flex-row items-center gap-3 px-4 py-4">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                    <Icon
                        size={19}
                        color="#2F416D"
                    />
                </View>

                <View className="flex-1">
                    <Text className="text-sm font-bold text-text">
                        {title}
                    </Text>

                    <Text className="mt-1 text-xs leading-5 text-text-secondary">
                        {description}
                    </Text>
                </View>

                {imageUrl && (
                    <Text className="text-xs font-bold text-primary">
                        Xem
                    </Text>
                )}
            </View>
        </Pressable>
    );
}

type ReasonModalProps = {
    visible: boolean;
    title: string;
    description: string;
    placeholder: string;
    value: string;
    confirmLabel: string;
    danger?: boolean;
    onChangeText: (value: string) => void;
    onCancel: () => void;
    onConfirm: () => void;
};

function ReasonModal({
    visible,
    title,
    description,
    placeholder,
    value,
    confirmLabel,
    danger = false,
    onChangeText,
    onCancel,
    onConfirm,
}: ReasonModalProps) {
    const disabled =
        value.trim().length === 0;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onCancel}
        >
            <View className="flex-1 items-center justify-center bg-black/40 px-5">
                <View className="w-full rounded-2xl bg-white p-5">
                    <Text className="text-xl font-black text-text">
                        {title}
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        {description}
                    </Text>

                    <TextInput
                        value={value}
                        onChangeText={
                            onChangeText
                        }
                        placeholder={
                            placeholder
                        }
                        placeholderTextColor="#94A3B8"
                        multiline
                        textAlignVertical="top"
                        className="mt-5 min-h-[120px] rounded-xl border border-border bg-background px-4 py-3 text-sm leading-5 text-text"
                    />

                    <View className="mt-5 flex-row gap-3">
                        <Pressable
                            onPress={
                                onCancel
                            }
                            className="flex-1 items-center rounded-xl border border-border py-3.5 active:bg-background"
                        >
                            <Text className="font-bold text-text">
                                Hủy
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={
                                onConfirm
                            }
                            disabled={
                                disabled
                            }
                            className={`flex-1 items-center rounded-xl py-3.5 ${disabled
                                ? danger
                                    ? "bg-danger/40"
                                    : "bg-primary/40"
                                : danger
                                    ? "bg-danger active:opacity-80"
                                    : "bg-primary active:opacity-80"
                                }`}
                        >
                            <Text className="font-bold text-white">
                                {confirmLabel}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}

type DocumentPreviewModalProps = {
    document: {
        title: string;
        imageUrl: string;
    } | null;
    onClose: () => void;
};

function DocumentPreviewModal({
    document,
    onClose,
}: DocumentPreviewModalProps) {
    return (
        <Modal
            visible={document !== null}
            transparent
            animationType="fade"
            statusBarTranslucent
            onRequestClose={onClose}
        >
            <View className="flex-1 bg-black">
                <View className="flex-row items-center justify-between px-5 pb-4 pt-14">
                    <Text
                        numberOfLines={1}
                        className="flex-1 text-lg font-black text-white"
                    >
                        {document?.title}
                    </Text>

                    <Pressable
                        onPress={onClose}
                        className="ml-3 h-11 w-11 items-center justify-center rounded-xl bg-white/15"
                    >
                        <X
                            size={23}
                            color="#FFFFFF"
                        />
                    </Pressable>
                </View>

                <View className="flex-1 items-center justify-center px-3 pb-10">
                    {document && (
                        <Image
                            source={{
                                uri: document.imageUrl,
                            }}
                            className="h-full w-full"
                            resizeMode="contain"
                        />
                    )}
                </View>
            </View>
        </Modal>
    );
}

function getStatusConfig(
    status: RegistrationStatus,
): {
    label: string;
    variant:
    | "success"
    | "warning"
    | "danger"
    | "info";
} {
    switch (status) {
        case "PENDING":
            return {
                label: "Chờ xét duyệt",
                variant: "warning",
            };

        case "NEED_SUPPLEMENT":
            return {
                label: "Cần bổ sung",
                variant: "info",
            };

        case "APPROVED":
            return {
                label: "Đã phê duyệt",
                variant: "success",
            };

        case "REJECTED":
            return {
                label: "Đã từ chối",
                variant: "danger",
            };
    }
}

function formatDateTime(
    value: string,
) {
    const date = new Date(value);

    return date.toLocaleString(
        "vi-VN",
        {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        },
    );
}
