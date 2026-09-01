export type AdminServiceStatus =
    | "ACTIVE"
    | "PENDING"
    | "HIDDEN"
    | "REJECTED";

export type AdminServiceImage = {
    imageId: number;
    imageUrl: string;
};

export type AdminServicePackage = {
    packageId: number;
    name: string;
    description?: string | null;

    basePrice: number;
    discountedPrice?: number | null;

    durationMinutes: number;

    ratingAvg: number;
    ratingCount: number;
    bookingCount: number;

    hasDiscount: boolean;
};

export type AdminServiceReview = {
    reviewId: number;

    displayName: string;
    rating: number;
    comment: string;

    variant?: string | null;
    createdAt: string;

    imageUrls: string[];

    helpfulCount: number;
    helpfulByCurrentUser?: boolean;

    reply?: string | null;
    replyAt?: string | null;
};

export type AdminServiceProvider = {
    providerId: number;
    providerName: string;
    avatarUrl?: string | null;

    rating: number;
    responseRate: number;

    joinedAt: string;
    location: string;
};

export type AdminProviderServiceDetail = {
    serviceId: number;
    providerId: number;

    name: string;
    categoryName: string;

    status: AdminServiceStatus;

    images: AdminServiceImage[];

    ratingAvg: number;
    ratingCount: number;
    bookingCount: number;

    location: string;

    description: string;
    steps?: string | null;
    condition?: string | null;
    policy?: string | null;
    notes?: string | null;

    packages: AdminServicePackage[];
    reviews: AdminServiceReview[];

    provider: AdminServiceProvider;
};
