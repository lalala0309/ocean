export type AdminServiceCategoryStatus =
    | "ACTIVE"
    | "INACTIVE";

export type AdminServiceCategory = {
    categoryId: number;

    name: string;
    description?: string | null;

    parentId?: number | null;

    partnerCount: number;

    status: AdminServiceCategoryStatus;

    createdAt?: string | null;
    updatedAt?: string | null;
};

export type AdminCategoryProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

export type AdminCategoryProvider = {
    providerId: number;

    providerName: string;

    ownerFullName?: string | null;

    avatarUrl?: string | null;

    providerType: AdminCategoryProviderType;

    rating?: number | null;

    serviceCount?: number | null;
};
