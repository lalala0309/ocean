"""Text moderation model wrapper.

This module combines English toxicity detection with Vietnamese classification.
"""
from detoxify import Detoxify
from transformers import pipeline


class TextModerationModel:
    """Wrapper for English and Vietnamese text moderation models."""

    def __init__(self):
        self.detoxify_model = Detoxify("original")
        self.vietnamese_model = pipeline(
            task="text-classification",
            model="vanhai123/phobert-vi-comment-4class"
        )

    def predict_english(self, text: str):
        """Predict English toxicity scores for the given text."""
        return self.detoxify_model.predict(text)

    def predict_vietnamese(self, text: str):
        """Predict Vietnamese classification scores for the given text."""
        return self.vietnamese_model(text)
