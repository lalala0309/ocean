"""Schemas for AI moderation requests.

This module defines the request DTOs used by the moderation API.
"""

from pydantic import BaseModel


class TextModerationRequest(BaseModel):
    """Request model for text moderation calls."""
    text: str


class ImageModerationRequest(BaseModel):
    """Request model for image moderation calls."""
    imageUrl: str
