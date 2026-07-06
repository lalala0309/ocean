"""Image moderation model wrapper."""
from nudenet import NudeDetector
from transformers import CLIPProcessor, CLIPModel


class ImageModerationModel:
    """Wrapper for image moderation models and processors."""

    def __init__(self):
        self.nude_detector = NudeDetector()
        self.clip_model = None
        self.clip_processor = None

    def load_clip(self):
        """Load the CLIP model and processor lazily on first use."""
        if self.clip_model is None or self.clip_processor is None:
            self.clip_model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32")
            self.clip_processor = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
