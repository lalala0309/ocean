from typing import Any
from typing import Literal

from pydantic import BaseModel
from pydantic import Field


ServiceDiscoveryAction = Literal[
    "ASK_CLARIFICATION",
    "SHOW_PACKAGES",
    "SHOW_PROVIDER_PACKAGES",
    "RECOMMEND_PACKAGES",
    "EXPLAIN_PACKAGE",
    "COMPARE_PACKAGES",
]


ServiceDiscoverySort = Literal[
    "PRICE_ASC",
    "PRICE_DESC",
    "RATING_DESC",
    "NEAREST",
]


class ChatHistoryItem(
    BaseModel
):
    role: str
    content: str


class AvailableService(
    BaseModel
):
    serviceId: int
    serviceName: str

    serviceDescription: str | None = None

    categoryId: int | None = None
    categoryName: str | None = None

    parentCategoryId: int | None = None
    parentCategoryName: str | None = None


class CandidatePackage(
    BaseModel
):
    packageId: int
    packageName: str

    description: str | None = None

    basePrice: float | None = None

    durationMinutes: int | None = None

    unit: str | None = None

    ratingAvg: float | None = None

    bookingCount: int | None = None

    providerId: int | None = None

    providerName: str | None = None


class SelectedService(
    BaseModel
):
    serviceId: int | None = None
    serviceName: str | None = None


class SelectedPackage(
    BaseModel
):
    packageId: int | None = None
    packageName: str | None = None


class ServiceDiscoveryFilters(
    BaseModel
):
    minPrice: int | None = None
    maxPrice: int | None = None

    minPriceInclusive: bool | None = None
    maxPriceInclusive: bool | None = None

    minRating: float | None = None

    maxDistanceKm: float | None = None

    sort: ServiceDiscoverySort | None = None


class ServiceDiscoveryDraft(
    BaseModel
):
    need: str | None = None

    problem: str | None = None

    spaceType: str | None = None

    area: str | None = None

    quantity: int | None = None

    quantityDescription: str | None = None

    targetObject: str | None = None

    urgency: str | None = None

    preferredTime: str | None = None

    selectedService: (
        SelectedService | None
    ) = None

    selectedPackage: (
        SelectedPackage | None
    ) = None

    recentPackageIds: (
        list[int] | None
    ) = None

    recentProviderIds: (
        list[int] | None
    ) = None

    filters: (
        ServiceDiscoveryFilters | None
    ) = None


class ServiceDiscoveryArgs(
    BaseModel
):
    action: ServiceDiscoveryAction

    reply: str

    resetContext: bool = False

    discoveryDraft: (
        ServiceDiscoveryDraft
    ) = Field(
        default_factory=(
            ServiceDiscoveryDraft
        )
    )

    recommendedPackageIds: list[int] = Field(
        default_factory=list
    )

    targetPackageId: int | None = None

    comparedPackageIds: list[int] = Field(
        default_factory=list
    )


class AnalyzeRequest(
    BaseModel
):
    message: str

    history: list[
        ChatHistoryItem
    ] = Field(
        default_factory=list
    )

    currentIntent: str | None = None

    consultingContext: dict[
        str,
        Any,
    ] = Field(
        default_factory=dict
    )

    availableServices: list[
        AvailableService
    ] = Field(
        default_factory=list
    )

    candidatePackages: list[
        CandidatePackage
    ] = Field(
        default_factory=list
    )


class AnalyzeResponse(
    BaseModel
):
    intent: str

    args: dict[
        str,
        Any,
    ] = Field(
        default_factory=dict
    )

    confidence: float = 0.0

    needAuth: bool = False

    needClarification: bool = False

    clarificationQuestion: str | None = None