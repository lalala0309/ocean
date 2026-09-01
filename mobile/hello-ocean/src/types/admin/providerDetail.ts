export type ProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

export type ProviderStatus =
    | "ACTIVE"
    | "LOCKED"
    | "SUSPENDED";

export type ProviderServiceStatus =
    | "ACTIVE"
    | "HIDDEN"
    | "PENDING";

export type ProviderServiceCategory = {
    categoryId: number;
    categoryName: string;
};

export type ProviderService = {
    serviceId: number;
    categoryId: number;

    serviceName: string;
    description: string;
    imageUrl: string;

    price: number;
    originalPrice?: number | null;

    rating: number;
    reviewCount: number;
    bookingCount: number;

    estimatedDuration: string;
    status: ProviderServiceStatus;
};

export type ProviderOwner = {
    ownerAuthId: number;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl?: string | null;
};

export type AdminProviderDetail = {
    providerId: number;

    providerName: string;
    providerType: ProviderType;
    status: ProviderStatus;

    avatarUrl: string;
    coverImageUrl: string;

    description: string;
    phone: string;
    email: string;

    address: string;
    province: string;
    ward: string;

    joinedAt: string;

    rating: number;
    reviewCount: number;
    bookingCount: number;
    staffCount: number;

    owner: ProviderOwner;

    categories: ProviderServiceCategory[];
    services: ProviderService[];
};
