import apiClient from "../../apiClient";


const normalizeId = (
    value,
    fieldName
) => {
    const number =
        Number(value);

    if (
        !Number.isFinite(number) ||
        number <= 0
    ) {
        throw new Error(
            `${fieldName} không hợp lệ`
        );
    }

    return number;
};


/*
 * Lấy toàn bộ thông tin chi tiết dịch vụ.
 *
 * Backend:
 * GET /api/services/admin/{serviceId}
 *
 * Response:
 * {
 *     service,
 *     category,
 *     images,
 *     packages,
 *     discounts,
 *     provider
 * }
 */
export const getAdminServiceDetail =
    async (
        serviceId,
        {
            signal,
        } = {}
    ) => {
        const id =
            normalizeId(
                serviceId,
                "serviceId"
            );

        const response =
            await apiClient.get(
                `/api/services/admin/${id}`,
                {
                    signal,
                }
            );

        return response.data;
    };


/*
 * Lấy đánh giá của dịch vụ.
 *
 * Backend:
 * GET /api/services/admin/{serviceId}/reviews
 *
 * Filter:
 * rating
 * packageId
 * hasImages
 * page
 * size
 */
export const getAdminServiceReviews =
    async (
        serviceId,
        {
            rating,
            packageId,
            hasImages = false,
            page = 0,
            size = 100,
            signal,
        } = {}
    ) => {
        const id =
            normalizeId(
                serviceId,
                "serviceId"
            );

        const params = {
            page:
                Math.max(
                    0,
                    Number(page) || 0
                ),

            size:
                Math.max(
                    1,
                    Number(size) || 100
                ),

            hasImages:
                Boolean(hasImages),
        };

        if (
            rating !== undefined &&
            rating !== null &&
            rating !== "" &&
            rating !== "ALL"
        ) {
            params.rating =
                Number(rating);
        }

        if (
            packageId !== undefined &&
            packageId !== null &&
            packageId !== "" &&
            packageId !== "ALL"
        ) {
            params.packageId =
                Number(packageId);
        }

        const response =
            await apiClient.get(
                `/api/services/admin/${id}/reviews`,
                {
                    params,
                    signal,
                }
            );

        return response.data;
    };
