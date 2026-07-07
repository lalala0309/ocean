import json
from typing import Any

from app.config import GEMINI_MODEL
from app.gemini.gemini_client import client


VALID_INTENTS = {
    "GENERAL_CHAT",
    "UNKNOWN",
    "SEARCH_SERVICES",
    "SEARCH_PROVIDERS",
    "GET_POLICY",
    "HOW_TO_BOOK",
    "GET_MY_BOOKINGS",
    "GET_BOOKING_STATUS",
    "GET_BOOKING_DETAIL",
    "TRACK_BOOKING_MAP",
    "CANCEL_BOOKING",
    "GET_FAVORITES",
}

AUTH_REQUIRED_INTENTS = {
    "GET_MY_BOOKINGS",
    "GET_BOOKING_STATUS",
    "GET_BOOKING_DETAIL",
    "TRACK_BOOKING_MAP",
    "CANCEL_BOOKING",
    "GET_FAVORITES",
}


TOOLS_DESCRIPTION = """
Bạn chỉ được chọn 1 trong các intent sau:

1. GENERAL_CHAT
Dùng khi khách chỉ chào hỏi, gọi thử chatbot, test chatbot, nói vu vơ, hoặc chưa có yêu cầu nghiệp vụ rõ ràng.
Args: {}

2. UNKNOWN
Dùng khi không xác định được khách muốn làm gì.
Args: {}

3. SEARCH_SERVICES
Dùng khi khách muốn tìm dịch vụ.
Args: {"keyword": "string"}

4. SEARCH_PROVIDERS
Dùng khi khách muốn tìm nhà cung cấp, cửa hàng, spa, thợ, provider.
Args: {
  "keyword": "string",
  "serviceCategoryId": number | null,
  "latitude": number | null,
  "longitude": number | null,
  "radiusKm": number | null,
  "minPrice": number | null,
  "maxPrice": number | null,
  "sort": "NEAREST | CHEAPEST | RATING | null"
}

5. GET_POLICY
Dùng khi khách hỏi chính sách, quy định, điều kiện, hủy lịch, thanh toán, FAQ.
Args: {"question": "string"}

6. HOW_TO_BOOK
Dùng khi khách hỏi cách đặt lịch.
Args: {"question": "string"}

7. GET_MY_BOOKINGS
Dùng khi khách muốn xem danh sách lịch đặt/đơn đặt của họ.
Args: {}

8. GET_BOOKING_STATUS
Dùng khi khách hỏi trạng thái một đơn/lịch đặt.
Args: {"bookingId": number | null}

9. GET_BOOKING_DETAIL
Dùng khi khách muốn xem chi tiết/thông tin đầy đủ của một đơn/lịch đặt cụ thể.
Ví dụ:
- xem chi tiết đơn 2
- chi tiết booking 2
- thông tin đơn 2
- xem đầy đủ lịch đặt 2
Args: {"bookingId": number | null}

10. TRACK_BOOKING_MAP
Dùng khi khách muốn theo dõi vị trí nhân viên/provider trên bản đồ.
Ví dụ:
- theo dõi đơn 2
- mở bản đồ đơn 2
- nhân viên đang tới đâu
- xem nhân viên đang đến đâu
- đơn 2 đang tới đâu rồi
Args: {"bookingId": number | null}

11. CANCEL_BOOKING
Dùng khi khách muốn thực hiện hành động hủy một đơn cụ thể.
Không dùng cho câu hỏi về điều kiện/chính sách hủy.
Args: {"bookingId": number | null, "reason": "string | null"}

12. GET_FAVORITES
Dùng khi khách muốn xem nhà cung cấp yêu thích.
Args: {}
"""


def clean_json_text(text: str) -> str:
    return text.replace("```json", "").replace("```", "").strip()


def fallback_response(message: str) -> dict[str, Any]:
    return {
        "intent": "UNKNOWN",
        "args": {},
        "confidence": 0.0,
        "needAuth": False,
        "needClarification": False,
        "clarificationQuestion": None,
    }


def is_number_only(message: str) -> bool:
    return message.strip().isdigit()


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
        "needAuth": current_intent in AUTH_REQUIRED_INTENTS,
        "needClarification": False,
        "clarificationQuestion": None,
    }


def normalize_result(result: dict[str, Any]) -> dict[str, Any]:
    intent = result.get("intent") or "UNKNOWN"

    if intent not in VALID_INTENTS:
        intent = "UNKNOWN"

    args = result.get("args")
    if args is None or not isinstance(args, dict):
        args = {}

    return {
        "intent": intent,
        "args": args,
        "confidence": result.get("confidence", 0.0),
        "needAuth": intent in AUTH_REQUIRED_INTENTS,
        "needClarification": bool(result.get("needClarification", False)),
        "clarificationQuestion": result.get("clarificationQuestion"),
    }


def analyze_message(
    message: str,
    history: list[dict[str, Any]] | None = None,
    current_intent: str | None = None,
) -> dict[str, Any]:

    message_clean = (message or "").strip()

    if not message_clean:
        return fallback_response(message)

    if (
        is_number_only(message_clean)
        and current_intent in [
            "CANCEL_BOOKING",
            "GET_BOOKING_STATUS",
            "GET_BOOKING_DETAIL",
            "TRACK_BOOKING_MAP",
        ]
    ):
        return build_number_context_response(
            message=message_clean,
            current_intent=current_intent,
        )

    history_text = ""

    if history:
        history_text = "\n".join([
            f"{item.get('role')}: {item.get('content')}"
            for item in history[-8:]
        ])

    prompt = f"""
Bạn là bộ phân tích intent cho chatbot Ocean.

Nhiệm vụ:
- Đọc tin nhắn khách hàng.
- Chọn đúng 1 intent phù hợp nhất.
- Trích xuất args.
- Chỉ trả về JSON hợp lệ.
- Không markdown.
- Không giải thích.

Danh sách intent:
{TOOLS_DESCRIPTION}

Quy tắc phân loại:
- Nếu khách chỉ chào hỏi, gọi thử chatbot, test chatbot, nói vu vơ hoặc chưa có yêu cầu nghiệp vụ rõ ràng => GENERAL_CHAT.
- Nếu không đủ cơ sở xác định khách muốn làm gì => UNKNOWN.
- Các từ "tui", "mình", "tôi", "em" đều hiểu là khách đang nói về chính họ.

- Nếu khách muốn xem danh sách đơn/lịch đặt của họ => GET_MY_BOOKINGS.
- Nếu khách hỏi đơn/lịch đặt đang ra sao, trạng thái thế nào, kiểm tra đơn => GET_BOOKING_STATUS.
- Nếu khách muốn xem thông tin đầy đủ/chi tiết của một đơn cụ thể => GET_BOOKING_DETAIL.
- Nếu khách muốn xem nhân viên/provider đang ở đâu, mở bản đồ, theo dõi vị trí, xem đơn đang tới đâu trên bản đồ => TRACK_BOOKING_MAP.

- Nếu thiếu bookingId cho GET_BOOKING_STATUS, GET_BOOKING_DETAIL, TRACK_BOOKING_MAP hoặc CANCEL_BOOKING:
  needClarification=true.

- Tuyệt đối không chọn GET_MY_BOOKINGS nếu khách đang hỏi trạng thái, chi tiết hoặc bản đồ của một đơn cụ thể.
- Nếu khách chỉ hỏi thông tin, điều kiện, quy định, chính sách, FAQ => GET_POLICY.
- Chỉ chọn CANCEL_BOOKING khi khách thể hiện rõ muốn thực hiện hành động hủy một đơn cụ thể.
- Hỏi cách đặt lịch => HOW_TO_BOOK.
- Tìm loại dịch vụ => SEARCH_SERVICES.
- Tìm nhà cung cấp/cửa hàng/spa/thợ/provider => SEARCH_PROVIDERS.
- Hỏi yêu thích => GET_FAVORITES.

- Nếu khách nói "gần tôi", "quanh đây", "gần đây" => SEARCH_PROVIDERS, sort="NEAREST".
- Nếu khách có bán kính như "5km", "trong 5 km" => radiusKm=5.
- Nếu khách nói "dưới 300k", "không quá 300k" => maxPrice=300000.
- Nếu khách nói "giá rẻ", "rẻ nhất" => sort="CHEAPEST".
- Nếu khách nói "tìm dịch vụ dưới 300k" nhưng không nói nhà cung cấp => SEARCH_SERVICES.
- Nếu khách nói "tìm nhà cung cấp spa gần tôi giá rẻ" => SEARCH_PROVIDERS.

Quy tắc theo ngữ cảnh:
- Nếu currentIntent là CANCEL_BOOKING và tin nhắn mới chỉ là một con số, hiểu số đó là bookingId và intent vẫn là CANCEL_BOOKING.
- Nếu currentIntent là GET_BOOKING_STATUS và tin nhắn mới chỉ là một con số, hiểu số đó là bookingId và intent vẫn là GET_BOOKING_STATUS.
- Nếu currentIntent là GET_BOOKING_DETAIL và tin nhắn mới chỉ là một con số, hiểu số đó là bookingId và intent vẫn là GET_BOOKING_DETAIL.
- Nếu currentIntent là TRACK_BOOKING_MAP và tin nhắn mới chỉ là một con số, hiểu số đó là bookingId và intent vẫn là TRACK_BOOKING_MAP.
- Nếu currentIntent là SEARCH_PROVIDERS và tin nhắn mới là tên dịch vụ hoặc tên cửa hàng, hãy tiếp tục SEARCH_PROVIDERS.
- Nếu currentIntent là SEARCH_SERVICES và tin nhắn mới là từ khóa ngắn, hãy tiếp tục SEARCH_SERVICES.

Lịch sử gần đây:
{history_text}

Ý định hiện tại của phiên chat:
{current_intent}

Tin nhắn mới:
{message}

JSON bắt buộc:
{{
  "intent": "GENERAL_CHAT | UNKNOWN | SEARCH_SERVICES | SEARCH_PROVIDERS | GET_POLICY | HOW_TO_BOOK | GET_MY_BOOKINGS | GET_BOOKING_STATUS | GET_BOOKING_DETAIL | TRACK_BOOKING_MAP | CANCEL_BOOKING | GET_FAVORITES",
  "args": {{}},
  "confidence": 0.0,
  "needAuth": false,
  "needClarification": false,
  "clarificationQuestion": null
}}
"""

    try:
        response = client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
        )

        raw_text = clean_json_text(response.text)
        result = json.loads(raw_text)
        result = normalize_result(result)

        intent = result["intent"]

        if intent in [
            "GET_BOOKING_STATUS",
            "GET_BOOKING_DETAIL",
            "TRACK_BOOKING_MAP",
            "CANCEL_BOOKING",
        ]:
            booking_id = result["args"].get("bookingId")

            if booking_id is None:
                result["needClarification"] = True

                if intent == "GET_BOOKING_DETAIL":
                    result["clarificationQuestion"] = (
                        "Bạn vui lòng cho mình biết mã đơn cần xem chi tiết nhé."
                    )
                elif intent == "GET_BOOKING_STATUS":
                    result["clarificationQuestion"] = (
                        "Bạn vui lòng cho mình biết mã đơn cần kiểm tra nhé."
                    )
                elif intent == "TRACK_BOOKING_MAP":
                    result["clarificationQuestion"] = (
                        "Bạn vui lòng cho mình biết mã đơn cần theo dõi nhé."
                    )
                else:
                    result["clarificationQuestion"] = (
                        "Bạn vui lòng cho mình biết mã đơn cần hủy nhé."
                    )

        return result

    except Exception as e:
        print("ANALYZE MESSAGE ERROR:", e)
        return fallback_response(message)