"""Service layer for text moderation logic."""
from app.models.text_model import TextModerationModel


VIETNAMESE_TOXIC_WORDS = [
    "ngu", "đần", "óc chó", "mất dạy", "khốn nạn", "cút",
    "rác", "rác rưởi", "vô dụng", "phế vật", "bẩn thỉu",
    "đồ tồi", "xạo"
]

VIETNAMESE_THREAT_WORDS = [
    "giết", "đánh", "đập", "chém", "đâm", "thiêu",
    "đốt", "cho chết", "đập chết"
]

VIETNAMESE_SPAM_WORDS = [
    "click vào", "trúng thưởng", "kiếm tiền", "mua ngay",
    "miễn phí 100%", "khuyến mãi sốc", "inbox ngay"
]


class TextModerationService:
    """Encapsulate text moderation scoring and rule-based adjustments."""

    def __init__(self):
        self.model = TextModerationModel()

    def scan_text(self, text: str):
        """Scan a text string and return moderation scores and decision."""
        lower_text = text.lower()

        detoxify_result = self.model.predict_english(text)
        vi_result = self.model.predict_vietnamese(text)

        toxicity = float(detoxify_result.get("toxicity", 0))
        severe_toxicity = float(detoxify_result.get("severe_toxicity", 0))
        obscene = float(detoxify_result.get("obscene", 0))
        threat = float(detoxify_result.get("threat", 0))
        insult = float(detoxify_result.get("insult", 0))
        identity_attack = float(detoxify_result.get("identity_attack", 0))

        spam_score = 0.0
        matched_words = []

        vi_label = vi_result[0]["label"].lower()
        vi_score = float(vi_result[0]["score"])

        if "toxic" in vi_label:
            toxicity = max(toxicity, vi_score)
            insult = max(insult, vi_score * 0.8)

        for word in VIETNAMESE_TOXIC_WORDS:
            if word in lower_text:
                matched_words.append(word)
                toxicity = max(toxicity, 0.75)
                insult = max(insult, 0.7)

        for word in VIETNAMESE_THREAT_WORDS:
            if word in lower_text:
                matched_words.append(word)
                toxicity = max(toxicity, 0.85)
                threat = max(threat, 0.85)
                severe_toxicity = max(severe_toxicity, 0.65)

        for word in VIETNAMESE_SPAM_WORDS:
            if word in lower_text:
                matched_words.append(word)
                spam_score = max(spam_score, 0.8)

        hate_speech = max(insult, identity_attack)

        confidence = max(
            toxicity,
            severe_toxicity,
            obscene,
            threat,
            insult,
            identity_attack,
            spam_score
        )

        is_safe = confidence < 0.65

        return {
            # Trả về dữ liệu thô để giúp so sánh và debug.
            "toxicity_score": toxicity,
            "severe_toxicity_score": severe_toxicity,
            "obscene_score": obscene,
            "threat_score": threat,
            "insult_score": insult,
            "hate_speech_score": hate_speech,
            "spam_score": spam_score,
            "vietnamese_label": vi_label,
            "vietnamese_score": vi_score,
            "matched_words": matched_words,
            "confidence_score": confidence,
            "is_safe": is_safe,

            # DTO cho Spring Boot Moderation Service.
            "toxicityScore": toxicity,
            "spamScore": spam_score,
            "hateSpeechScore": hate_speech,
            "confidenceScore": confidence,
            "isSafe": is_safe,
            "decision": "SAFE" if is_safe else "FLAGGED",
            "detectedLanguage": "vi",
            "reason": ", ".join(matched_words) if matched_words else vi_label
        }
