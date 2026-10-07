# Backend contract cho trang Admin - Danh sách dịch vụ

Frontend này KHÔNG search/filter/sort service ở client.

## Endpoint đề xuất

`GET /api/services/admin/search`

Query params:

- `keyword`: tìm theo tên hoặc mã service; backend nên chấp nhận `1000` và `#1000`.
- `parentCategoryId`: loại hình kinh doanh do admin quản lý.
- `minRating`: số sao tối thiểu; ví dụ `4` = từ 4 sao.
- `page`: page zero-based.
- `size`: số record/page.
- `sort`: frontend luôn gửi `createdAt,desc`.

Ví dụ:

```text
GET /api/services/admin/search?keyword=%231000&parentCategoryId=2&minRating=4&page=0&size=18&sort=createdAt,desc
```

## Response nên là Spring Page

```json
{
  "content": [
    {
      "serviceId": 1000,
      "name": "Tắm và vệ sinh thú cưng",
      "shortDescription": "Tắm, vệ sinh tai và cắt móng cơ bản.",
      "imageUrl": "/uploads/services/1000.jpg",

      "providerId": 27,
      "providerName": "Ocean Pet Care",
      "providerAvatarUrl": "/uploads/providers/27.jpg",

      "categoryId": 91,
      "categoryName": "Chăm sóc cơ bản",

      "parentCategoryId": 8,
      "parentCategoryName": "Chăm sóc thú cưng",

      "minPrice": 120000,
      "ratingAvg": 4.8,
      "ratingCount": 128,
      "bookingCount": 392,
      "createdAt": "2026-09-22T02:30:00"
    }
  ],
  "number": 0,
  "size": 18,
  "totalElements": 240,
  "totalPages": 14,
  "last": false
}
```

## Ý nghĩa category

- `parentCategoryId/parentCategoryName`: loại hình kinh doanh do ADMIN tạo.
- `categoryId/categoryName`: loại dịch vụ do PROVIDER tạo.
- Card hiển thị `categoryName`.
- Dropdown lọc gửi `parentCategoryId`.

## Backend phải làm

1. search `keyword` theo `service.name` hoặc `serviceId`;
2. filter `parentCategoryId`;
3. filter `ratingAvg >= minRating`;
4. sort `createdAt DESC`;
5. phân trang ở database;
6. trả `minPrice = MIN(package.basePrice)` của service;
7. enrich `providerName` + `providerAvatarUrl`;
8. trả `bookingCount`, `ratingCount`, `ratingAvg`.
