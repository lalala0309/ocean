import json
from typing import Any
import re
import unicodedata

from app.llm.exceptions import (
    AllLlmProvidersFailed,
)
from app.llm.factory import (
    llm_router,
)
VALID_INTENTS = {
    "GENERAL_CHAT",
    "UNKNOWN",
    "AI_UNAVAILABLE",

    "SERVICE_DISCOVERY",

    "GET_POLICY",
    "HOW_TO_BOOK",

    "GET_MY_BOOKINGS",
    "GET_BOOKING_STATUS",
    "GET_BOOKING_DETAIL",
    "TRACK_BOOKING_MAP",
    "CANCEL_BOOKING",

    "GET_FAVORITES",
    "NAVIGATE_PROVIDER_REGISTER",
}


AUTH_REQUIRED_INTENTS = {
    "GET_MY_BOOKINGS",
    "GET_BOOKING_STATUS",
    "GET_BOOKING_DETAIL",
    "TRACK_BOOKING_MAP",
    "CANCEL_BOOKING",
    "GET_FAVORITES",
}


BOOKING_ID_INTENTS = {
    "GET_BOOKING_STATUS",
    "GET_BOOKING_DETAIL",
    "TRACK_BOOKING_MAP",
    "CANCEL_BOOKING",
}


SERVICE_DISCOVERY_FIELDS = [
    "need",
    "problem",
    "spaceType",
    "area",
    "quantity",
    "quantityDescription",
    "targetObject",
    "budget",
    "urgency",
    "preferredTime",
    "location",
    "selectedService",
    "selectedPackage",
    "recentPackageIds",
    "recentProviderIds",
    "filters",
]


VALID_SERVICE_DISCOVERY_ACTIONS = {
    "ASK_CLARIFICATION",
    "SHOW_PACKAGES",
    "SHOW_PROVIDER_PACKAGES",
    "RECOMMEND_PACKAGES",
    "EXPLAIN_PACKAGE",
    "COMPARE_PACKAGES",
}

VALID_SERVICE_DISCOVERY_SORTS = {
    "PRICE_ASC",
    "PRICE_DESC",
    "RATING_DESC",
    "NEAREST",
}

SERVICE_REQUIRED_ACTIONS = {
    "SHOW_PACKAGES",
    "SHOW_PROVIDER_PACKAGES",
    "RECOMMEND_PACKAGES",
    "EXPLAIN_PACKAGE",
    "COMPARE_PACKAGES",
}


VALID_SORT_VALUES = {
    "PRICE_ASC",
    "PRICE_DESC",
    "RATING_DESC",
    "NEAREST",
}


TOOLS_DESCRIPTION = """
Chỉ được chọn đúng một intent:

1. GENERAL_CHAT
Dùng cho chào hỏi hoặc trò chuyện thông thường.
Args:
{}

2. UNKNOWN
Dùng khi không thể hiểu yêu cầu sau khi đã đọc
tin nhắn, lịch sử và context.
Args:
{}

3. SERVICE_DISCOVERY
Dùng cho mọi yêu cầu liên quan đến:
- tư vấn dịch vụ phù hợp;
- tìm dịch vụ;
- xem package hoặc giá;
- tìm provider thực hiện một dịch vụ;
- tìm dịch vụ gần người dùng;
- lọc package/provider theo giá, rating hoặc khoảng cách.

Args:
{
  "action": "ASK_CLARIFICATION | SHOW_PACKAGES | SHOW_PROVIDER_PACKAGES | RECOMMEND_PACKAGES | EXPLAIN_PACKAGE | COMPARE_PACKAGES",
  "reply": "string",
  "resetContext": false,
  "discoveryDraft": {
    "need": "string | null",
    "problem": "string | null",
    "spaceType": "string | null",
    "area": "string | null",
    "quantity": "number | null",
    "quantityDescription": "string | null",
    "targetObject": "string | null",
    "budget": null,
    "urgency": "string | null",
    "preferredTime": "string | null",
    "selectedService": {
      "serviceId": "number | null",
      "serviceName": "string | null"
    },
    "selectedPackage": {
      "packageId": "number | null",
      "packageName": "string | null"
    },
    "recentPackageIds": [],
    "recentProviderIds": [],
    "filters": {
      "minPrice": "number | null",
      "maxPrice": "number | null",
      "minPriceInclusive": "boolean | null",
      "maxPriceInclusive": "boolean | null",
      "minRating": "number | null",
      "maxDistanceKm": "number | null",
      "sort": "PRICE_ASC | PRICE_DESC | RATING_DESC | NEAREST | null"
    }
  },
"recommendedPackageIds": [],
"targetPackageId": null,
"comparedPackageIds": []
}

4. GET_POLICY
Dùng khi hỏi chính sách, quy định, điều khoản,
thanh toán, hoàn tiền hoặc FAQ.
Args:
{
  "question": "string"
}

5. HOW_TO_BOOK
Dùng khi hỏi cách đặt dịch vụ.
Args:
{
  "question": "string"
}

6. GET_MY_BOOKINGS
Dùng khi muốn xem danh sách đơn đã đặt.
Args:
{}

7. GET_BOOKING_STATUS
Dùng khi muốn xem trạng thái một đơn.
Args:
{
  "bookingId": "number | null"
}

8. GET_BOOKING_DETAIL
Dùng khi muốn xem chi tiết một đơn.
Args:
{
  "bookingId": "number | null"
}

9. TRACK_BOOKING_MAP
Dùng khi muốn theo dõi nhân viên hoặc provider trên bản đồ.
Args:
{
  "bookingId": "number | null"
}

10. CANCEL_BOOKING
Dùng khi muốn hủy một đơn cụ thể.
Args:
{
  "bookingId": "number | null",
  "reason": "string | null"
}

11. GET_FAVORITES
Dùng khi muốn xem danh sách yêu thích.
Args:
{}

12. NAVIGATE_PROVIDER_REGISTER
Dùng khi muốn đăng ký trở thành nhà cung cấp.
Args:
{}
"""


def clean_json_text(text: str) -> str:
    return (
        text or ""
    ).replace(
        "```json",
        ""
    ).replace(
        "```",
        ""
    ).strip()


def fallback_response(
    message: str,
    ) -> dict[str, Any]:
    text = (message or "").strip().lower()

    greetings = [
        "xin chào",
        "chào",
        "hello",
        "hi",
    ]

    if any(
        greeting in text
        for greeting in greetings
    ):
        return {
            "intent": "GENERAL_CHAT",
            "args": {},
            "confidence": 0.5,
            "needAuth": False,
            "needClarification": False,
            "clarificationQuestion": None,
        }

    return {
        "intent": "UNKNOWN",
        "args": {},
        "confidence": 0.0,
        "needAuth": False,
        "needClarification": False,
        "clarificationQuestion": None,
    }

def technical_fallback_response() -> dict[str, Any]:
    """
    Dùng khi Gemini timeout, lỗi mạng, lỗi quota
    hoặc trả JSON không hợp lệ.
    """

    return {
        "intent": "AI_UNAVAILABLE",
        "args": {},
        "confidence": 0.0,
        "needAuth": False,
        "needClarification": False,
        "clarificationQuestion": None,
    }


def is_number_only(message: str) -> bool:
    return (message or "").strip().isdigit()


def build_number_context_response(
    message: str,
    current_intent: str,
) -> dict[str, Any]:
    return {
        "intent": current_intent,
        "args": {
            "bookingId": int(message.strip())
        },
        "confidence": 0.95,
        "needAuth": (
            current_intent
            in AUTH_REQUIRED_INTENTS
        ),
        "needClarification": False,
        "clarificationQuestion": None,
    }


def normalize_available_services(
    available_services: list[dict[str, Any]] | None,
) -> list[dict[str, Any]]:
    result: list[dict[str, Any]] = []
    seen_ids: set[int] = set()

    for item in available_services or []:
        if not isinstance(item, dict):
            continue

        try:
            service_id = int(
                item.get("serviceId")
            )
        except (TypeError, ValueError):
            continue

        service_name = str(
            item.get("serviceName") or ""
        ).strip()

        if not service_name:
            continue

        if service_id in seen_ids:
            continue

        seen_ids.add(service_id)

        result.append(
            {
                "serviceId": service_id,
                "serviceName": service_name,
                "serviceDescription": item.get(
                    "serviceDescription"
                ),
                "categoryId": item.get(
                    "categoryId"
                ),
                "categoryName": item.get(
                    "categoryName"
                ),
                "parentCategoryId": item.get(
                    "parentCategoryId"
                ),
                "parentCategoryName": item.get(
                    "parentCategoryName"
                ),
            }
        )

    return result[:200]


def find_service_by_id(
    service_id: Any,
    available_services: list[dict[str, Any]],
) -> dict[str, Any] | None:
    try:
        selected_id = int(service_id)
    except (TypeError, ValueError):
        return None

    for service in available_services:
        if service["serviceId"] == selected_id:
            return service

    return None

def parse_boolean(
    value: Any,
    default: bool = False,
) -> bool:
    if isinstance(value, bool):
        return value

    if value is None:
        return default

    if isinstance(value, str):
        normalized = value.strip().lower()

        if normalized in {
            "true",
            "1",
            "yes",
            "y",
        }:
            return True

        if normalized in {
            "false",
            "0",
            "no",
            "n",
            "",
        }:
            return False

    if isinstance(value, (int, float)):
        return value != 0

    return default


def parse_optional_boolean(
    value: Any,
) -> bool | None:
    """
    Trả về:
    - True nếu model truyền true.
    - False nếu model truyền false.
    - None nếu model không truyền giá trị.

    Không dùng default=True ở đây vì nếu lượt mới không nhắc lại
    loại cận thì phải giữ context cũ.
    """

    if value is None:
        return None

    if isinstance(value, bool):
        return value

    if isinstance(value, str):
        normalized = value.strip().lower()

        if normalized in {
            "true",
            "1",
            "yes",
            "y",
        }:
            return True

        if normalized in {
            "false",
            "0",
            "no",
            "n",
        }:
            return False

        return None

    if isinstance(value, (int, float)):
        return value != 0

    return None


def has_meaningful_value(value: Any) -> bool:
    """
    Kiểm tra một giá trị có thực sự chứa dữ liệu hay không.
    Dùng để xác định consultingContext có dữ liệu cũ.
    """

    if value is None:
        return False

    if isinstance(value, str):
        return bool(value.strip())

    if isinstance(value, (list, tuple, set, dict)):
        return bool(value)

    return True


def get_selected_service_from_context(
    consulting_context: dict[str, Any],
    available_services: list[dict[str, Any]],
) -> dict[str, Any]:
    selected = consulting_context.get(
        "selectedService"
    )

    if isinstance(selected, dict):
        normalized = normalize_selected_service(
            selected,
            build_available_service_map(
                available_services
            ),
        )

        if normalized["serviceId"] is not None:
            return normalized

    # Hỗ trợ dữ liệu session cũ trong lúc migration.
    legacy_service_id = consulting_context.get(
        "suggestedServiceId"
    )

    service = find_service_by_id(
        legacy_service_id,
        available_services,
    )

    if service is None:
        return {
            "serviceId": None,
            "serviceName": None,
        }

    return {
        "serviceId": service["serviceId"],
        "serviceName": service["serviceName"],
    }

def normalize_candidate_packages(
    candidate_packages: list[dict[str, Any]] | None,
) -> list[dict[str, Any]]:
    """
    Chuẩn hóa package thật từ chatbot-service.

    Chỉ những package ở đây mới có thể được AI đề xuất.
    """

    result: list[dict[str, Any]] = []
    seen_ids: set[int] = set()

    for item in candidate_packages or []:
        if not isinstance(item, dict):
            continue

        package_id = normalize_non_negative_int(
            item.get("packageId")
        )

        package_name = normalize_optional_text(
            item.get("packageName")
            or item.get("name")
        )

        if package_id is None:
            continue

        if package_name is None:
            continue

        if package_id in seen_ids:
            continue

        raw_base_price = item.get("basePrice")

        if raw_base_price is None:
            raw_base_price = item.get("price")

        seen_ids.add(package_id)

        result.append(
            {
                "packageId": package_id,
                "packageName": package_name,
                "description": normalize_optional_text(
                    item.get("description")
                ),
                "basePrice": normalize_non_negative_float(
                    raw_base_price
                ),
                "durationMinutes":
                    normalize_non_negative_int(
                        item.get("durationMinutes")
                    ),
                "unit": normalize_optional_text(
                    item.get("unit")
                ),
                "ratingAvg":
                    normalize_non_negative_float(
                        item.get("ratingAvg")
                    ),
                "bookingCount":
                    normalize_non_negative_int(
                        item.get("bookingCount")
                    ),
                "providerId":
                    normalize_non_negative_int(
                        item.get("providerId")
                    ),
                "providerName":
                    normalize_optional_text(
                        item.get("providerName")
                    ),
            }
        )

    return result[:30]


def build_candidate_package_map(
    candidate_packages: list[dict[str, Any]],
) -> dict[int, dict[str, Any]]:
    return {
        package["packageId"]: package
        for package in candidate_packages
        if package.get("packageId") is not None
    }



def normalize_selected_package(
    selected_package_raw: Any,
    candidate_package_map: dict[int, dict[str, Any]],
) -> dict[str, Any]:
    empty_selected_package = {
        "packageId": None,
        "packageName": None,
    }

    if not isinstance(selected_package_raw, dict):
        return empty_selected_package

    package_id = normalize_non_negative_int(
        selected_package_raw.get("packageId")
    )

    if package_id is None:
        return empty_selected_package

    matched_package = candidate_package_map.get(package_id)

    if matched_package is None:
        return empty_selected_package

    return {
        "packageId": package_id,
        "packageName": matched_package.get("packageName"),
    }


def normalize_package_id(
    raw_id: Any,
    candidate_packages: list[dict[str, Any]],
) -> int | None:
    package_id = normalize_non_negative_int(raw_id)

    if package_id is None:
        return None

    package_map = build_candidate_package_map(
        candidate_packages
    )

    return package_id if package_id in package_map else None


def normalize_package_ids(
    raw_ids: Any,
    candidate_packages: list[dict[str, Any]],
    limit: int = 2,
) -> list[int]:
    if not isinstance(raw_ids, list):
        return []

    package_map = build_candidate_package_map(
        candidate_packages
    )

    result: list[int] = []
    seen_ids: set[int] = set()

    for raw_id in raw_ids:
        package_id = normalize_non_negative_int(raw_id)

        if package_id is None:
            continue

        if package_id not in package_map:
            continue

        if package_id in seen_ids:
            continue

        seen_ids.add(package_id)
        result.append(package_id)

    return result[:limit]


def normalize_generic_id_list(
    raw_ids: Any,
    limit: int = 20,
) -> list[int]:
    """
    Chuẩn hóa danh sách ID không có catalog đối chiếu tại AI service.
    Java vẫn phải xác thực ID trước khi dùng cho nghiệp vụ.
    """
    if not isinstance(raw_ids, list):
        return []

    result: list[int] = []
    seen_ids: set[int] = set()

    for raw_id in raw_ids:
        normalized_id = normalize_non_negative_int(raw_id)

        if normalized_id is None:
            continue

        if normalized_id in seen_ids:
            continue

        seen_ids.add(normalized_id)
        result.append(normalized_id)

    return result[:limit]


def normalize_recommended_package_ids(
    raw_ids: Any,
    candidate_packages: list[dict[str, Any]],
) -> list[int]:
    """
    Chỉ giữ packageId có thật trong candidatePackages.
    AI bịa packageId sẽ bị loại.
    """

    if not isinstance(raw_ids, list):
        return []

    package_map = build_candidate_package_map(
        candidate_packages
    )

    result: list[int] = []
    seen_ids: set[int] = set()

    for raw_id in raw_ids:
        package_id = normalize_non_negative_int(
            raw_id
        )

        if package_id is None:
            continue

        if package_id not in package_map:
            continue

        if package_id in seen_ids:
            continue

        seen_ids.add(package_id)
        result.append(package_id)

    # Chỉ nên đề xuất tối đa ba package.
    return result[:3]

def normalize_result(
    result: Any,
    available_services: list[dict[str, Any]],
    candidate_packages: list[dict[str, Any]],
    consulting_context: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Chuẩn hóa output Gemini trước khi trả về chatbot-service.
    """
    if not isinstance(result, dict):
        return {
            "intent": "UNKNOWN",
            "args": {},
            "confidence": 0.0,
            "needAuth": False,
            "needClarification": True,
            "clarificationQuestion": (
                "Mình chưa hiểu rõ yêu cầu của bạn. "
                "Bạn có thể nói cụ thể hơn không?"
            ),
        }

    intent_raw = result.get("intent")

    intent = (
        intent_raw
        if isinstance(intent_raw, str)
        and intent_raw in VALID_INTENTS
        else "UNKNOWN"
    )

    args_raw = result.get("args")
    args = args_raw if isinstance(args_raw, dict) else {}

    confidence = normalize_confidence(
        result.get("confidence")
    )

    need_auth = intent in AUTH_REQUIRED_INTENTS

    need_clarification = (
        result.get("needClarification")
        if isinstance(
            result.get("needClarification"),
            bool,
        )
        else False
    )

    clarification_question = normalize_optional_text(
        result.get("clarificationQuestion")
    )

    if intent == "SERVICE_DISCOVERY":
        (
            args,
            discovery_need_clarification,
            discovery_clarification_question,
        ) = normalize_service_discovery_args(
            args_raw=args,
            available_services=available_services,
            candidate_packages=candidate_packages,
            consulting_context=consulting_context or {},
        )

        need_clarification = (
            discovery_need_clarification
        )

        clarification_question = (
            discovery_clarification_question
        )

        # Tìm dịch vụ không yêu cầu đăng nhập.
        need_auth = False

    elif intent == "GET_POLICY":
        question = normalize_optional_text(
            args.get("question")
        )

        args = {
            "question": question,
        }

        if question is None:
            need_clarification = True
            clarification_question = (
                "Bạn muốn hỏi chính sách hoặc quy định nào?"
            )

    elif intent == "HOW_TO_BOOK":
        question = normalize_optional_text(
            args.get("question")
        )

        args = {
            "question": question,
        }

    elif intent in {
        "GET_BOOKING_STATUS",
        "GET_BOOKING_DETAIL",
        "TRACK_BOOKING_MAP",
    }:
        booking_id = normalize_non_negative_int(
            args.get("bookingId")
        )

        args = {
            "bookingId": booking_id,
        }

        if booking_id is None:
            need_clarification = True
            clarification_question = (
                "Bạn vui lòng cung cấp mã đơn cần kiểm tra."
            )

    elif intent == "CANCEL_BOOKING":
        booking_id = normalize_non_negative_int(
            args.get("bookingId")
        )

        reason = normalize_optional_text(
            args.get("reason")
        )

        args = {
            "bookingId": booking_id,
            "reason": reason,
        }

        if booking_id is None:
            need_clarification = True
            clarification_question = (
                "Bạn vui lòng cung cấp mã đơn cần hủy."
            )

    elif intent in {
        "GENERAL_CHAT",
        "UNKNOWN",
        "GET_MY_BOOKINGS",
        "GET_FAVORITES",
        "NAVIGATE_PROVIDER_REGISTER",
    }:
        args = {}

    return {
        "intent": intent,
        "args": args,
        "confidence": confidence,
        "needAuth": need_auth,
        "needClarification": need_clarification,
        "clarificationQuestion": clarification_question,
    }

def normalize_optional_text(value: Any) -> str | None:
    """
    Chuẩn hóa text do Gemini trả về.

    - Không phải string -> null
    - Chuỗi rỗng -> null
    - Chuỗi hợp lệ -> trim khoảng trắng
    """
    if not isinstance(value, str):
        return None

    normalized = value.strip()

    if not normalized:
        return None

    return normalized

def normalize_non_negative_int(
    value: Any,
) -> int | None:
    """
    Chỉ chấp nhận số nguyên không âm.

    bool bị loại vì bool là subclass của int trong Python.
    """
    if isinstance(value, bool):
        return None

    if isinstance(value, int):
        return value if value >= 0 else None

    if isinstance(value, float):
        if value < 0:
            return None

        if not value.is_integer():
            return None

        return int(value)

    if isinstance(value, str):
        normalized = value.strip()

        if not normalized:
            return None

        try:
            parsed = int(normalized)
        except ValueError:
            return None

        return parsed if parsed >= 0 else None

    return None


def normalize_non_negative_float(
    value: Any,
) -> float | None:
    """
    Chỉ chấp nhận số thực không âm.
    """
    if isinstance(value, bool):
        return None

    if isinstance(value, (int, float)):
        parsed = float(value)
        return parsed if parsed >= 0 else None

    if isinstance(value, str):
        normalized = value.strip()

        if not normalized:
            return None

        try:
            parsed = float(normalized)
        except ValueError:
            return None

        return parsed if parsed >= 0 else None

    return None


def build_available_service_map(
    available_services: list[dict[str, Any]],
) -> dict[int, dict[str, Any]]:
    """
    Chuyển danh sách dịch vụ database thành map:

    {
        serviceId: service
    }

    Chỉ giữ record có serviceId và serviceName hợp lệ.
    """
    service_map: dict[int, dict[str, Any]] = {}

    for service in available_services:
        if not isinstance(service, dict):
            continue

        service_id = normalize_non_negative_int(
            service.get("serviceId")
        )

        service_name = normalize_optional_text(
            service.get("serviceName")
        )

        if service_id is None or service_name is None:
            continue

        service_map[service_id] = service

    return service_map


def normalize_selected_service(
    selected_service_raw: Any,
    available_service_map: dict[int, dict[str, Any]],
) -> dict[str, Any]:
    """
    Xác thực service Gemini chọn với catalog database.

    Quy tắc:
    - Không có object hợp lệ -> null.
    - serviceId không tồn tại -> null.
    - serviceName luôn lấy từ database.
    """
    empty_selected_service = {
        "serviceId": None,
        "serviceName": None,
    }

    if not isinstance(selected_service_raw, dict):
        return empty_selected_service

    service_id = normalize_non_negative_int(
        selected_service_raw.get("serviceId")
    )

    if service_id is None:
        return empty_selected_service

    matched_service = available_service_map.get(service_id)

    if matched_service is None:
        return empty_selected_service

    database_service_name = normalize_optional_text(
        matched_service.get("serviceName")
    )

    if database_service_name is None:
        return empty_selected_service

    return {
        "serviceId": service_id,
        "serviceName": database_service_name,
    }
def normalize_service_discovery_filters(
    filters_raw: Any,
) -> dict[str, Any]:
    if not isinstance(filters_raw, dict):
        filters_raw = {}

    sort_raw = filters_raw.get("sort")

    sort = (
        sort_raw
        if isinstance(sort_raw, str)
        and sort_raw in VALID_SERVICE_DISCOVERY_SORTS
        else None
    )

    min_price = normalize_non_negative_int(
        filters_raw.get("minPrice")
    )

    max_price = normalize_non_negative_int(
        filters_raw.get("maxPrice")
    )

    min_rating = normalize_non_negative_float(
        filters_raw.get("minRating")
    )

    max_distance_km = normalize_non_negative_float(
        filters_raw.get("maxDistanceKm")
    )

    # Rating của hệ thống chỉ hợp lệ trong khoảng 0 đến 5.
    if min_rating is not None and min_rating > 5:
        min_rating = None

    # Nếu minPrice lớn hơn maxPrice thì bỏ cả hai,
    # không tự ý đảo giá trị vì không được sửa ý người dùng.
    if (
        min_price is not None
        and max_price is not None
        and min_price > max_price
    ):
        min_price = None
        max_price = None

    return {
        "minPrice": min_price,
        "maxPrice": max_price,
        "minPriceInclusive": parse_optional_boolean(
            filters_raw.get("minPriceInclusive")
        ),

        "maxPriceInclusive": parse_optional_boolean(
            filters_raw.get("maxPriceInclusive")
        ),
        "minRating": min_rating,
        "maxDistanceKm": max_distance_km,
        "sort": sort,
    }


def normalize_service_discovery_draft(
    discovery_draft_raw: Any,
    available_service_map: dict[int, dict[str, Any]],
    candidate_package_map: dict[int, dict[str, Any]],
) -> dict[str, Any]:
    """
    Chuẩn hóa discoveryDraft theo nguyên tắc PATCH.

    Chỉ giữ field mới hoặc field thực sự được cập nhật.
    Không tạo object/list rỗng làm ghi đè context cũ.
    """
    if not isinstance(discovery_draft_raw, dict):
        return {}

    result: dict[str, Any] = {}

    text_fields = [
        "need",
        "problem",
        "spaceType",
        "area",
        "targetObject",
        "urgency",
        "preferredTime",
    ]

    for field in text_fields:
        if field not in discovery_draft_raw:
            continue

        normalized = normalize_optional_text(
            discovery_draft_raw.get(field)
        )

        if normalized is not None:
            result[field] = normalized

    if "quantity" in discovery_draft_raw:
        quantity_raw = discovery_draft_raw.get(
            "quantity"
        )

        quantity = normalize_non_negative_int(
            quantity_raw
        )

        if quantity is not None:
            result["quantity"] = quantity

        elif isinstance(quantity_raw, str):
            quantity_text = normalize_optional_text(
                quantity_raw
            )

            if quantity_text is not None:
                result["quantityDescription"] = (
                    quantity_text
                )

    if "quantityDescription" in discovery_draft_raw:
        quantity_description = normalize_optional_text(
            discovery_draft_raw.get(
                "quantityDescription"
            )
        )

        if quantity_description is not None:
            result["quantityDescription"] = (
                quantity_description
            )

    if "quantity" in result:
        result.pop(
            "quantityDescription",
            None,
        )

    if "selectedService" in discovery_draft_raw:
        selected_service = normalize_selected_service(
            discovery_draft_raw.get(
                "selectedService"
            ),
            available_service_map,
        )

        if selected_service.get("serviceId") is not None:
            result["selectedService"] = (
                selected_service
            )

    if "selectedPackage" in discovery_draft_raw:
        selected_package = normalize_selected_package(
            discovery_draft_raw.get(
                "selectedPackage"
            ),
            candidate_package_map,
        )

        if selected_package.get("packageId") is not None:
            result["selectedPackage"] = (
                selected_package
            )

    if "recentPackageIds" in discovery_draft_raw:
        recent_package_ids = normalize_package_ids(
            discovery_draft_raw.get(
                "recentPackageIds"
            ),
            list(candidate_package_map.values()),
            limit=10,
        )

        if recent_package_ids:
            result["recentPackageIds"] = (
                recent_package_ids
            )

    if "recentProviderIds" in discovery_draft_raw:
        recent_provider_ids = normalize_generic_id_list(
            discovery_draft_raw.get(
                "recentProviderIds"
            ),
            limit=20,
        )

        if recent_provider_ids:
            result["recentProviderIds"] = (
                recent_provider_ids
            )

    if "filters" in discovery_draft_raw:
        filters = normalize_service_discovery_filters(
            discovery_draft_raw.get(
                "filters"
            )
        )

        meaningful_filters = {
            key: value
            for key, value in filters.items()
            if value is not None
        }

        if meaningful_filters:
            result["filters"] = (
                meaningful_filters
            )

    return result


def resolve_effective_selected_service(
    discovery_draft: dict[str, Any],
    consulting_context: dict[str, Any],
    available_service_map: dict[int, dict[str, Any]],
) -> dict[str, Any]:
    """
    Ưu tiên selectedService mới do Gemini trả về.

    Nếu lượt hiện tại không cập nhật service thì sử dụng
    selectedService đã có trong consulting context.
    """

    draft_selected_service = discovery_draft.get(
        "selectedService"
    )

    if isinstance(draft_selected_service, dict):
        draft_service_id = normalize_non_negative_int(
            draft_selected_service.get("serviceId")
        )

        if draft_service_id is not None:
            matched_service = available_service_map.get(
                draft_service_id
            )

            if matched_service is not None:
                return {
                    "serviceId": draft_service_id,
                    "serviceName": matched_service.get(
                        "serviceName"
                    ),
                }

    context_selected_service = consulting_context.get(
        "selectedService"
    )

    if isinstance(context_selected_service, dict):
        context_service_id = normalize_non_negative_int(
            context_selected_service.get("serviceId")
        )

        if context_service_id is not None:
            matched_service = available_service_map.get(
                context_service_id
            )

            if matched_service is not None:
                return {
                    "serviceId": context_service_id,
                    "serviceName": matched_service.get(
                        "serviceName"
                    ),
                }

    return {
        "serviceId": None,
        "serviceName": None,
    }

def normalize_service_discovery_args(
    args_raw: Any,
    available_services: list[dict[str, Any]],
    candidate_packages: list[dict[str, Any]],
    consulting_context: dict[str, Any] | None = None,
) -> tuple[dict[str, Any], bool, str | None]:
    """
    Chuẩn hóa args của SERVICE_DISCOVERY.

    Trả về:
    - args đã chuẩn hóa;
    - needClarification;
    - clarificationQuestion.
    """

    if not isinstance(args_raw, dict):
        args_raw = {}

    available_service_map = build_available_service_map(
        available_services
    )

    action_raw = args_raw.get("action")

    action = (
        action_raw
        if isinstance(action_raw, str)
        and action_raw in VALID_SERVICE_DISCOVERY_ACTIONS
        else "ASK_CLARIFICATION"
    )

    candidate_package_map = build_candidate_package_map(
        candidate_packages
    )

    discovery_draft = normalize_service_discovery_draft(
        args_raw.get("discoveryDraft"),
        available_service_map,
        candidate_package_map,
    )

    selected_package_patch = discovery_draft.get(
        "selectedPackage"
    )

    if not (
        isinstance(selected_package_patch, dict)
        and normalize_non_negative_int(
            selected_package_patch.get("packageId")
        ) is not None
    ):
        discovery_draft.pop(
            "selectedPackage",
            None,
        )

    if not discovery_draft.get(
        "recentPackageIds"
    ):
        discovery_draft.pop(
            "recentPackageIds",
            None,
        )

    if not discovery_draft.get(
        "recentProviderIds"
    ):
        discovery_draft.pop(
            "recentProviderIds",
            None,
        )

    if not discovery_draft.get(
        "filters"
    ):
        discovery_draft.pop(
            "filters",
            None,
        )

    recommended_package_ids = (
        normalize_recommended_package_ids(
            args_raw.get("recommendedPackageIds"),
            candidate_packages,
        )
    )

    target_package_id = normalize_package_id(
        args_raw.get("targetPackageId"),
        candidate_packages,
    )

    compared_package_ids = normalize_package_ids(
        args_raw.get("comparedPackageIds"),
        candidate_packages,
        limit=2,
    )

    safe_consulting_context = (
        consulting_context
        if isinstance(consulting_context, dict)
        else {}
    )

    effective_selected_service = (
        resolve_effective_selected_service(
            discovery_draft=discovery_draft,
            consulting_context=safe_consulting_context,
            available_service_map=available_service_map,
        )
    )

    selected_service_id = (
        effective_selected_service.get(
            "serviceId"
        )
    )

    draft_selected_service = discovery_draft.get(
        "selectedService"
    )

    draft_has_selected_service = (
        isinstance(draft_selected_service, dict)
        and normalize_non_negative_int(
            draft_selected_service.get("serviceId")
        ) is not None
    )

    if not draft_has_selected_service:
        discovery_draft.pop(
            "selectedService",
            None,
        )

    reply = normalize_optional_text(
        args_raw.get("reply")
    )

    reset_context = parse_boolean(
        args_raw.get("resetContext"),
        default=False,
    )

    need_clarification = False
    clarification_question = None

    # Các action lấy dữ liệu bắt buộc phải có service thật.
    if (
        action in SERVICE_REQUIRED_ACTIONS
        and selected_service_id is None
    ):
        action = "ASK_CLARIFICATION"
        recommended_package_ids = []
        need_clarification = True

        reply = (
            "Bạn có thể mô tả rõ hơn dịch vụ "
            "mà bạn đang cần không?"
        )

        clarification_question = reply

    elif action == "RECOMMEND_PACKAGES":
        # Chưa được backend cung cấp package thật.
        if not candidate_packages:
            action = "ASK_CLARIFICATION"
            recommended_package_ids = []
            need_clarification = True

            reply = (
                "Hiện mình chưa có danh sách gói dịch vụ "
                "để tư vấn chính xác cho bạn."
            )

            clarification_question = reply

        # Gemini không chọn được package hợp lệ.
        elif not recommended_package_ids:
            action = "ASK_CLARIFICATION"
            need_clarification = True

            if reply is None:
                reply = (
                    "Bạn có thể cho mình biết thêm nhu cầu, "
                    "số lượng hoặc ngân sách mong muốn không?"
                )

            clarification_question = reply

        elif reply is None:
            reply = (
                "Mình đã chọn được gói dịch vụ phù hợp "
                "dựa trên nhu cầu của bạn."
            )

    elif action == "EXPLAIN_PACKAGE":
        recommended_package_ids = []
        compared_package_ids = []

        if not candidate_packages:
            need_clarification = True

            if reply is None:
                reply = (
                    "Mình cần tải lại danh sách gói của dịch vụ "
                    "trước khi giải thích chính xác cho bạn."
                )

            clarification_question = reply

        elif target_package_id is None:
            need_clarification = True

            if reply is None:
                reply = (
                    "Bạn đang muốn xem chi tiết gói nào trong "
                    "các gói vừa hiển thị?"
                )

            clarification_question = reply

        else:
            matched_package = candidate_package_map[
                target_package_id
            ]

            discovery_draft["selectedPackage"] = {
                "packageId": target_package_id,
                "packageName": matched_package.get(
                    "packageName"
                ),
            }

            discovery_draft["recentPackageIds"] = [
                target_package_id
            ]

            if reply is None:
                reply = (
                    "Mình đã tìm thấy thông tin chi tiết "
                    "của gói bạn đang hỏi."
                )

    elif action == "COMPARE_PACKAGES":
        recommended_package_ids = []
        target_package_id = None

        if not candidate_packages:
            need_clarification = True

            if reply is None:
                reply = (
                    "Mình cần tải lại danh sách gói trước "
                    "khi so sánh chính xác cho bạn."
                )

            clarification_question = reply

        elif len(compared_package_ids) < 2:
            need_clarification = True

            if reply is None:
                reply = (
                    "Bạn muốn so sánh hai gói nào trong "
                    "danh sách vừa hiển thị?"
                )

            clarification_question = reply

        else:
            discovery_draft["recentPackageIds"] = (
                compared_package_ids
            )

            if reply is None:
                reply = (
                    "Mình đã xác định được hai gói cần so sánh."
                )

    elif action == "ASK_CLARIFICATION":
        recommended_package_ids = []
        target_package_id = None
        compared_package_ids = []
        need_clarification = True

        if reply is None:
            reply = (
                "Bạn có thể mô tả rõ hơn dịch vụ "
                "mà bạn đang cần không?"
            )

        clarification_question = reply

    elif action == "SHOW_PACKAGES":
        recommended_package_ids = []
        target_package_id = None
        compared_package_ids = []

        if reply is None:
            reply = (
                "Mình đã xác định được dịch vụ phù hợp "
                "và sẽ tìm các gói dịch vụ cho bạn."
            )

    elif action == "SHOW_PROVIDER_PACKAGES":
        recommended_package_ids = []
        target_package_id = None
        compared_package_ids = []

        if reply is None:
            reply = (
                "Mình đã xác định được dịch vụ phù hợp "
                "và sẽ tìm nhà cung cấp cùng các gói liên quan."
            )

    normalized_args = {
        "action": action,
        "reply": reply,
        "resetContext": reset_context,
        "discoveryDraft": discovery_draft,
        "recommendedPackageIds":
            recommended_package_ids,
        "targetPackageId": target_package_id,
        "comparedPackageIds": compared_package_ids,
    }

    return (
        normalized_args,
        need_clarification,
        clarification_question,
    )

def normalize_confidence(
    value: Any,
) -> float:
    confidence = normalize_non_negative_float(value)

    if confidence is None:
        return 0.0

    if confidence > 1:
        return 1.0

    return confidence


def add_booking_clarification(
    result: dict[str, Any],
) -> dict[str, Any]:
    intent = result["intent"]

    if intent not in BOOKING_ID_INTENTS:
        return result

    booking_id = result["args"].get(
        "bookingId"
    )

    if booking_id is not None:
        return result

    questions = {
        "GET_BOOKING_DETAIL":
            "Bạn vui lòng cho mình biết mã đơn "
            "cần xem chi tiết nhé.",

        "GET_BOOKING_STATUS":
            "Bạn vui lòng cho mình biết mã đơn "
            "cần kiểm tra nhé.",

        "TRACK_BOOKING_MAP":
            "Bạn vui lòng cho mình biết mã đơn "
            "cần theo dõi nhé.",

        "CANCEL_BOOKING":
            "Bạn vui lòng cho mình biết mã đơn "
            "cần hủy nhé.",
    }

    result["needClarification"] = True

    result["clarificationQuestion"] = (
        questions[intent]
    )

    return result


def analyze_message(
    message: str,
    history: list[dict[str, Any]] | None = None,
    current_intent: str | None = None,
    consulting_context: dict[str, Any] | None = None,
    available_services: list[dict[str, Any]] | None = None,
    candidate_packages: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    message_clean = (message or "").strip()

    if not message_clean:
        return fallback_response(message)

    if (
        is_number_only(message_clean)
        and current_intent in BOOKING_ID_INTENTS
    ):
        return build_number_context_response(
            message_clean,
            current_intent,
        )

    safe_history = history or []

    safe_consulting_context = (
        consulting_context or {}
    )

    safe_available_services = (
        normalize_available_services(
            available_services
        )
    )

    safe_candidate_packages = normalize_candidate_packages(
        candidate_packages
    )

    candidate_packages_json = json.dumps(
        safe_candidate_packages,
        ensure_ascii=False,
        indent=2,
    )
    print(
    "\n========== AVAILABLE SERVICES RECEIVED BY AI =========="
)

    print(
        json.dumps(
            safe_available_services,
            ensure_ascii=False,
            indent=2,
        )
    )

    print(
        "=======================================================\n"
    )
    print(
    "\n========== CANDIDATE PACKAGES RECEIVED BY AI =========="
    )

    print(
        json.dumps(
            safe_candidate_packages,
            ensure_ascii=False,
            indent=2,
        )
    )

    print(
        "=======================================================\n"
    )

    history_text = "\n".join(
        [
            f"{item.get('role')}: "
            f"{item.get('content')}"
            for item in safe_history[-8:]
        ]
    )

    services_json = json.dumps(
        safe_available_services,
        ensure_ascii=False,
        indent=2,
    )

    consulting_json = json.dumps(
        safe_consulting_context,
        ensure_ascii=False,
        indent=2,
    )

    prompt = f"""
Bạn là bộ phân tích ý định và nhu cầu dịch vụ
cho chatbot Ocean.

Nhiệm vụ của bạn:
1. Hiểu ý nghĩa tin nhắn theo ngữ cảnh.
2. Chọn đúng một intent.
3. Khi liên quan đến dịch vụ, chỉ chọn service
   từ danh sách database được cung cấp.
4. Trả về đúng một JSON object hợp lệ.

Bạn không thực hiện nghiệp vụ.
Bạn không truy vấn database.
Bạn không tự tạo ID.
Backend Java sẽ xác thực và thực hiện nghiệp vụ.

DANH SÁCH INTENT:
{TOOLS_DESCRIPTION}

DỊCH VỤ ĐANG HOẠT ĐỘNG TỪ DATABASE:
{services_json}

CÁC PACKAGE ỨNG VIÊN THẬT TỪ DATABASE:
{candidate_packages_json}

CONTEXT KHÁM PHÁ DỊCH VỤ ĐÃ LƯU:
{consulting_json}

LỊCH SỬ HỘI THOẠI GẦN ĐÂY:
{history_text}

INTENT HIỆN TẠI:
{current_intent}

TIN NHẮN MỚI:
{message_clean}

QUY TẮC PHÂN LOẠI:

1. Chào hỏi hoặc trò chuyện thông thường:
   intent=GENERAL_CHAT.

2. Hỏi chính sách, quy định, thanh toán,
   hoàn tiền hoặc điều khoản:
   intent=GET_POLICY.

3. Hỏi cách đặt dịch vụ:
   intent=HOW_TO_BOOK.

4. Mọi yêu cầu có liên quan đến việc khám phá,
   tư vấn, tìm, xem hoặc lọc dịch vụ đều phải dùng:
   intent=SERVICE_DISCOVERY.

5. SERVICE_DISCOVERY bao gồm cả các trường hợp:
   - mô tả vấn đề và cần được tư vấn;
   - nói tên dịch vụ;
   - xem package;
   - xem giá;
   - tìm provider cho một dịch vụ;
   - tìm dịch vụ gần đây;
   - lọc theo giá, rating hoặc khoảng cách.

6. Không tồn tại các intent:
   SEARCH_SERVICES,
   SEARCH_PROVIDERS,
   SERVICE_CONSULTING.

QUY TẮC CHỌN SERVICE:

1. Chỉ được chọn service trong danh sách
   DỊCH VỤ ĐANG HOẠT ĐỘNG TỪ DATABASE.

2. Phải đối chiếu theo ý nghĩa của:
   - serviceName;
   - serviceDescription;
   - categoryName;
   - parentCategoryName;
   - nhu cầu, vấn đề và hoàn cảnh người dùng.

3. Không yêu cầu lời người dùng phải giống chính xác
   serviceName trong database.

4. selectedService.serviceId phải giữ nguyên ID database.

5. selectedService.serviceName phải là tên tương ứng
   chính xác với serviceId đó.

6. Không tự tạo:
   - serviceId;
   - serviceName;
   - categoryId;
   - providerId;
   - packageId.

7. Nếu đúng một service phù hợp rõ ràng:
   chọn service đó.

8. Nếu nhiều service cùng phù hợp và cần thêm thông tin:
   - action=ASK_CLARIFICATION;
   - selectedService.serviceId=null;
   - selectedService.serviceName=null;
   - reply là một câu hỏi ngắn để phân biệt.

9. Nếu không có service phù hợp trong database:
   - action=ASK_CLARIFICATION;
   - selectedService.serviceId=null;
   - selectedService.serviceName=null;
   - reply nói rõ Ocean chưa có dịch vụ phù hợp,
     sau đó hỏi người dùng có muốn mô tả nhu cầu khác không.

QUY TẮC ACTION:

1. ASK_CLARIFICATION:
   Dùng khi:
   - chưa xác định được chính xác service;
   - có nhiều service có khả năng phù hợp;
   - thiếu thông tin quan trọng để chọn service.

2. SHOW_PACKAGES:
   Dùng khi đã xác định được service và người dùng muốn:
   - xem package;
   - xem giá;
   - xem thời lượng;
   - xem các lựa chọn;
   - so sánh package;
   - lọc package theo giá.

3. SHOW_PROVIDER_PACKAGES:
   Dùng khi đã xác định được service và người dùng muốn:
   - tìm provider;
   - tìm cửa hàng;
   - tìm đơn vị thực hiện;
   - tìm người thực hiện;
   - tìm kết quả gần mình;
   - xem nơi nào cung cấp dịch vụ đó.

4. Khi action là SHOW_PACKAGES hoặc SHOW_PROVIDER_PACKAGES:
   selectedService.serviceId bắt buộc phải khác null.

5. Không chọn action chỉ dựa vào một từ đơn lẻ.
   Phải hiểu mục tiêu của cả câu.

QUY TẮC TƯ VẤN PACKAGE:

1. Chỉ được đề xuất package trong:
   CÁC PACKAGE ỨNG VIÊN THẬT TỪ DATABASE.

2. Không được tự tạo packageId hoặc packageName.

3. Dùng action=RECOMMEND_PACKAGES khi:
   - người dùng muốn được tư vấn gói phù hợp;
   - candidatePackages có dữ liệu;
   - có đủ thông tin để xác định ít nhất một package phù hợp.

4. recommendedPackageIds chỉ chứa packageId có thật
   trong candidatePackages.

5. Chỉ đề xuất tối đa 3 package.

6. Khi lựa chọn package phải dựa vào:
   - nhu cầu;
   - vấn đề;
   - số lượng;
   - đối tượng;
   - ngân sách;
   - thời lượng;
   - mô tả package;
   - giá;
   - rating nếu có.

7. Nếu nhiều package khác nhau đáng kể và chưa đủ
   thông tin để chọn:
   - action=ASK_CLARIFICATION;
   - recommendedPackageIds=[];
   - hỏi đúng một câu ngắn giúp phân biệt package.

8. Không hỏi lại thông tin đã có trong tin nhắn,
   history hoặc consultingContext.

9. Không khẳng định một package có đặc điểm mà dữ liệu
   candidatePackages không cung cấp.

10. reply phải giải thích ngắn gọn vì sao package phù hợp,
    nhưng không được bịa thông tin.

QUY TẮC GIẢI THÍCH VÀ SO SÁNH PACKAGE:

1. Dùng action=EXPLAIN_PACKAGE khi người dùng hỏi:
   - gói này như thế nào;
   - gói đó gồm những gì;
   - giá, thời lượng hoặc mô tả của một gói;
   - gói có phù hợp với số lượng hoặc nhu cầu của họ không.

2. Khi EXPLAIN_PACKAGE:
   - targetPackageId phải là packageId thật trong candidatePackages;
   - ưu tiên nhận diện theo tên package;
   - có thể dùng selectedPackage hoặc recentPackageIds trong context;
   - không tự tạo tính năng mà package không có.

3. Dùng action=COMPARE_PACKAGES khi người dùng muốn:
   - so sánh hai gói;
   - hỏi gói nào rẻ hơn;
   - hỏi gói nào phù hợp hơn;
   - hỏi điểm khác nhau giữa hai gói.

4. Khi COMPARE_PACKAGES:
   - comparedPackageIds phải có đúng hai packageId thật;
   - chỉ so sánh các trường có trong candidatePackages;
   - không kết luận tốt hơn nếu dữ liệu không đủ;
   - có thể kết luận phù hợp hơn dựa trên nhu cầu đã có trong context.

5. Câu ngắn như:
   - "gói dưới 10 người như thế nào";
   - "gói đó thì sao";
   - "còn gói thứ hai";
   phải được hiểu theo history, selectedPackage và recentPackageIds,
   không được trả UNKNOWN nếu ngữ cảnh đã đủ.

QUY TẮC TẠO REPLY:

1. Reply ngắn gọn và tự nhiên như nhân viên tư vấn.
2. Không liệt kê toàn bộ tên service hoặc package trong reply.
3. Không đọc nguyên tên kỹ thuật dài từ database.
4. Khi có nhiều kết quả, mô tả theo nhóm nhu cầu chung.
5. Chỉ nhắc tối đa một tên service nếu thật sự cần.
6. Chi tiết package sẽ được frontend hiển thị bằng card.
7. Không tạo câu kiểu:
   "Ocean hiện có dịch vụ A, B, C, D..."
8. ASK_CLARIFICATION chỉ hỏi đúng một thông tin còn thiếu.
9. RECOMMEND_PACKAGES chỉ giới thiệu ngắn rằng đã chọn được gói.
10. EXPLAIN_PACKAGE và COMPARE_PACKAGES chỉ diễn đạt từ dữ liệu thật.

QUY TẮC HỘI THOẠI NHIỀU LƯỢT:

1. Luôn đọc:
   - tin nhắn mới;
   - lịch sử gần đây;
   - currentIntent;
   - context đã lưu.

2. Nếu tin nhắn mới là câu trả lời nối tiếp
   cho câu hỏi trước thì tiếp tục SERVICE_DISCOVERY.

3. Không trả UNKNOWN cho một câu ngắn nếu câu đó
   có ý nghĩa khi đọc cùng lịch sử.

4. Không hỏi lại thông tin đã có trong context.

5. discoveryDraft là dữ liệu PATCH:
   - chỉ trả field mới hoặc field thực sự được cập nhật;
   - không lặp lại toàn bộ context cũ;
   - không trả selectedService hoặc selectedPackage rỗng;
   - không trả recentPackageIds hoặc recentProviderIds rỗng;
   - backend sẽ merge với context cũ.

6. resetContext=false khi người dùng:
   - bổ sung điều kiện;
   - trả lời câu hỏi làm rõ;
   - tiếp tục xem package/provider của cùng dịch vụ.

7. resetContext=true chỉ khi:
   - context cũ đang có một nhu cầu;
   - người dùng chuyển sang nhu cầu hoàn toàn khác.

8. Nếu context đã có selectedService hợp lệ:
   - "xem giá", "xem gói", "gói nào"
     => SHOW_PACKAGES hoặc RECOMMEND_PACKAGES;
   - "tìm cửa hàng", "gần tôi"
     => SHOW_PROVIDER_PACKAGES;
   - "gói đó", "gói thứ hai"
     => EXPLAIN_PACKAGE;
   - "hai gói này"
     => COMPARE_PACKAGES;
   không yêu cầu nhắc lại service.


QUY TẮC QUANTITY:

1. quantity chỉ được là số nguyên không âm hoặc null.
2. Tuyệt đối không đưa chuỗi tự nhiên vào quantity.
3. quantityDescription dùng cho mô tả không thể biểu diễn
   chính xác bằng một số nguyên.
4. Ví dụ:
   - "8 người":
     quantity=8,
     quantityDescription=null.
   - "3 con mèo":
     quantity=3,
     quantityDescription=null.
   - "dưới 10 người":
     quantity=null,
     quantityDescription="dưới 10 người".
   - "khoảng 5 đến 10 người":
     quantity=null,
     quantityDescription="khoảng 5 đến 10 người".
5. targetObject chỉ chứa đối tượng được phục vụ,
   không chứa điều kiện số lượng.
6. Không đưa mô tả ngân sách dạng chuỗi vào budget.
   Hãy dùng filters.minPrice và filters.maxPrice.

QUY TẮC FILTER:

1. Trích xuất filter khi người dùng nhắc đến:
   - giá;
   - ngân sách;
   - rating;
   - khoảng cách;
   - cách sắp xếp.

2. "giá rẻ", "rẻ nhất":
   sort=PRICE_ASC.

3. "giá cao", "cao cấp":
   sort=PRICE_DESC nếu mục tiêu là sắp theo giá giảm dần.

4. "đánh giá cao", "uy tín", "tốt nhất":
   sort=RATING_DESC.

5. "gần tôi", "gần đây", "quanh đây":
   sort=NEAREST.

6. "trong 5km":
   maxDistanceKm=5,
   sort=NEAREST.

7. "dưới 300000", "nhỏ hơn 300000":
   maxPrice=300000,
   maxPriceInclusive=false.

8. "không quá 300000",
   "tối đa 300000",
   "300000 trở xuống":
   maxPrice=300000,
   maxPriceInclusive=true.

9. "trên 200000", "lớn hơn 200000":
   minPrice=200000,
   minPriceInclusive=false.

10. "ít nhất 200000",
    "từ 200000 trở lên":
    minPrice=200000,
    minPriceInclusive=true.

11. "trên 4 sao":
    minRating=4.

12. Filter không được làm thay đổi sai action.

QUY TẮC BOOKING:

1. Xem danh sách đơn:
   GET_MY_BOOKINGS.

2. Xem trạng thái đơn:
   GET_BOOKING_STATUS.

3. Xem chi tiết đơn:
   GET_BOOKING_DETAIL.

4. Theo dõi bản đồ:
   TRACK_BOOKING_MAP.

5. Hủy đơn:
   CANCEL_BOOKING.

6. Nếu intent cần bookingId nhưng chưa có:
   needClarification=true và clarificationQuestion
   phải yêu cầu mã đơn.

QUY TẮC OUTPUT:

1. Chỉ trả JSON.
2. Không markdown.
3. Không thêm giải thích ngoài JSON.
4. Không trả field ngoài schema.
5. confidence phải nằm trong khoảng 0 đến 1.
6. needAuth không tự quyết định; có thể để false,
   backend sẽ chuẩn hóa lại.

JSON BẮT BUỘC CHUNG:
{{
  "intent": "GENERAL_CHAT | UNKNOWN | SERVICE_DISCOVERY | GET_POLICY | HOW_TO_BOOK | GET_MY_BOOKINGS | GET_BOOKING_STATUS | GET_BOOKING_DETAIL | TRACK_BOOKING_MAP | CANCEL_BOOKING | GET_FAVORITES | NAVIGATE_PROVIDER_REGISTER",
  "args": {{}},
  "confidence": 0.0,
  "needAuth": false,
  "needClarification": false,
  "clarificationQuestion": null
}}

NẾU LÀ SERVICE_DISCOVERY:
{{
  "intent": "SERVICE_DISCOVERY",
  "args": {{
    "action": "ASK_CLARIFICATION | SHOW_PACKAGES | SHOW_PROVIDER_PACKAGES | RECOMMEND_PACKAGES | EXPLAIN_PACKAGE | COMPARE_PACKAGES",
    "reply": "Câu trả lời hoặc câu hỏi ngắn gọn bằng tiếng Việt",
    "resetContext": false,
    "discoveryDraft": {{
      "need": null,
      "problem": null,
      "spaceType": null,
      "area": null,
      "quantity": null,
      "quantityDescription": null,
      "targetObject": null,
      "budget": null,
      "urgency": null,
      "preferredTime": null,
      "selectedService": {{
        "serviceId": null,
        "serviceName": null
      }},
      "selectedPackage": {{
        "packageId": null,
        "packageName": null
      }},
      "recentPackageIds": [],
      "recentProviderIds": [],
      "filters": {{
        "minPrice": null,
        "maxPrice": null,
        "minPriceInclusive": null,
        "maxPriceInclusive": null,
        "minRating": null,
        "maxDistanceKm": null,
        "sort": null
      }}
    }},
    "recommendedPackageIds": [],
    "targetPackageId": null,
    "comparedPackageIds": []
  }},
  "confidence": 0.0,
  "needAuth": false,
  "needClarification": false,
  "clarificationQuestion": null
}}

VÍ DỤ PHÂN RANH GIỚI:

1. "Da tôi nhiều dầu và hay nổi mụn"
=> SERVICE_DISCOVERY
=> ASK_CLARIFICATION nếu có nhiều dịch vụ phù hợp.

2. "Cho tôi xem các gói làm sạch da"
=> SERVICE_DISCOVERY
=> SHOW_PACKAGES
=> chọn service tương ứng từ database.

3. "Tìm người nấu ăn tại nhà gần tôi"
=> SERVICE_DISCOVERY
=> SHOW_PROVIDER_PACKAGES
=> chọn đúng service nấu ăn từ database
=> sort=NEAREST.

4. "Tìm cửa hàng HomieByVy"
=> SERVICE_DISCOVERY.
Nếu không xác định được service từ lời người dùng hoặc context:
=> ASK_CLARIFICATION và hỏi họ cần dịch vụ nào tại cửa hàng đó.
Không tự tạo providerId.

5. "Tôi muốn xem đơn đã đặt"
=> GET_MY_BOOKINGS.

6. "Gói dưới 10 người như thế nào?"
=> SERVICE_DISCOVERY
=> EXPLAIN_PACKAGE
=> targetPackageId là ID thật của gói được nhắc đến.

7. "So sánh gói dưới 10 người và gói 10 đến 20 người"
=> SERVICE_DISCOVERY
=> COMPARE_PACKAGES
=> comparedPackageIds chứa đúng hai ID thật.
"""

    response = None

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )

        raw_text = clean_json_text(
            response.text
        )

        if not raw_text:
            raise ValueError(
                "Gemini trả response.text rỗng"
            )

        parsed = json.loads(raw_text)

        if not isinstance(parsed, dict):
            raise ValueError(
                "Gemini không trả về JSON object"
            )

        return normalize_result(
            result=parsed,
            available_services=safe_available_services,
            candidate_packages=safe_candidate_packages,
            consulting_context=safe_consulting_context,
        )

    except Exception as exc:
        print(
            "ANALYZE MESSAGE ERROR:",
            type(exc).__name__,
            str(exc),
        )

        if response is not None:
            print(
                "RAW GEMINI RESPONSE:",
                getattr(
                    response,
                    "text",
                    None,
                ),
            )

        return technical_fallback_response()