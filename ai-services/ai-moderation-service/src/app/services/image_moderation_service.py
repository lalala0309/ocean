import os
import shutil
import uuid
import torch
import json

from PIL import Image
from app.models.image_model import ImageModerationModel
import requests
from fastapi import HTTPException


class ImageModerationService:
    """Encapsulate image moderation workflows and temporary file handling."""

    def __init__(self):
        self.model = ImageModerationModel()
        self.upload_dir = "temp_uploads"
        os.makedirs(self.upload_dir, exist_ok=True)

    async def scan_image(self, image):
        """Scan an uploaded image file for moderation and return scores."""
        ext = image.filename.split(".")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        file_path = os.path.join(self.upload_dir, filename)

        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)

        object_detected = []

        # 1. NudeNet: kiểm tra nội dung người lớn.
        nude_result = self.model.nude_detector.detect(file_path)

        adult_content_score = 0.0
        nudity_detected = False

        for item in nude_result:
            label = item.get("class", "")
            score = float(item.get("score", 0))

            object_detected.append({
                "type": "adult_content",
                "label": label,
                "score": score
            })

            if "EXPOSED" in label:
                adult_content_score = max(adult_content_score, score)
                if score >= 0.5:
                    nudity_detected = True

        # 2. CLIP: kiểm tra bạo lực, máu me, xác chết, vũ khí.
        self.model.load_clip()

        pil_image = Image.open(file_path).convert("RGB")

        labels = [
            "a safe normal image",
            "a safe beauty image of red nail art manicure",
            "a safe hand with red painted fingernails",
            "a violent scene",
            "real blood on human skin",
            "a bloody injury or wound",
            "a gore image with serious injury",
            "a dead body",
            "a weapon such as knife or gun",
            "a scary horror image"
        ]

        inputs = self.model.clip_processor(
            text=labels,
            images=pil_image,
            return_tensors="pt",
            padding=True
        )

        with torch.no_grad():
            outputs = self.model.clip_model(**inputs)
            probs = outputs.logits_per_image.softmax(dim=1)[0]

        clip_scores = {
            labels[i]: float(probs[i])
            for i in range(len(labels))
        }

        safe_score = max(
            clip_scores["a safe normal image"],
            clip_scores["a safe beauty image of red nail art manicure"],
            clip_scores["a safe hand with red painted fingernails"]
        )

        violence_score = clip_scores["a violent scene"]

        blood_score = max(
            clip_scores["real blood on human skin"],
            clip_scores["a bloody injury or wound"]
        )

        gore_score = clip_scores["a gore image with serious injury"]
        dead_body_score = clip_scores["a dead body"]
        weapon_score = clip_scores["a weapon such as knife or gun"]
        horror_score = clip_scores["a scary horror image"]

        nail_safe_score = max(
            clip_scores["a safe beauty image of red nail art manicure"],
            clip_scores["a safe hand with red painted fingernails"]
        )

        # Nếu ảnh nail/manicure an toàn thì hạn chế gán nhầm thành blood/gore do màu đỏ.
        if nail_safe_score >= 0.45 and safe_score >= blood_score:
            blood_score = min(blood_score, 0.2)
            gore_score = min(gore_score, 0.2)
            violence_score = min(violence_score, 0.2)
            horror_score = min(horror_score, 0.2)

        object_detected.append({
            "type": "clip_classification",
            "scores": clip_scores
        })

        confidence = max(
            adult_content_score,
            violence_score,
            blood_score,
            gore_score,
            dead_body_score,
            weapon_score,
            horror_score
        )

        is_safe = confidence < 0.5

        if os.path.exists(file_path):
            os.remove(file_path)

        return {
            # Trả dữ liệu kiểm thử và debug cho API.
            "adult_content_score": adult_content_score,
            "nudity_detected": nudity_detected,

            "violence_score": violence_score,
            "blood_score": blood_score,
            "gore_score": gore_score,
            "dead_body_score": dead_body_score,
            "weapon_score": weapon_score,
            "horror_score": horror_score,
            "safe_score": safe_score,

            "weapon_detected": weapon_score >= 0.5,
            "object_detected": object_detected,
            "confidence_score": confidence,
            "is_safe": is_safe,

            # DTO cho Spring Boot Moderation Service.
            "adultContentScore": adult_content_score,
            "nudityDetected": nudity_detected,

            "violenceScore": violence_score,
            "bloodScore": blood_score,
            "goreScore": gore_score,
            "deadBodyScore": dead_body_score,
            "weaponScore": weapon_score,
            "horrorScore": horror_score,

            "confidenceScore": confidence,

            "isSafe": is_safe,
            "decision": "SAFE" if is_safe else "BLOCKED",

            "objectDetected": json.dumps(object_detected, ensure_ascii=False)
        }

    async def scan_image_from_url(self, image_url: str):
        """Download an image from URL and scan it for moderation."""
        if not image_url:
            raise HTTPException(status_code=400, detail="imageUrl is required")

        # Nếu Spring gửi URL tương đối: /uploads/reviews/abc.jpg.
        if image_url.startswith("/"):
            image_url = "http://localhost:8088" + image_url

        try:
            response = requests.get(image_url, timeout=15)
            response.raise_for_status()
        except Exception as e:
            print("IMAGE URL ERROR:", image_url)
            print("DOWNLOAD ERROR:", str(e))
            raise HTTPException(
                status_code=400,
                detail=f"Cannot download image from URL: {image_url} | {str(e)}"
            )

        ext = image_url.split("?")[0].split(".")[-1]
        if ext.lower() not in ["jpg", "jpeg", "png", "webp"]:
            ext = "jpg"

        filename = f"{uuid.uuid4()}.{ext}"
        file_path = os.path.join(self.upload_dir, filename)

        with open(file_path, "wb") as f:
            f.write(response.content)

        class LocalImage:
            def __init__(self, path):
                self.filename = os.path.basename(path)
                self.file = open(path, "rb")

        local_image = LocalImage(file_path)

        try:
            return await self.scan_image(local_image)
        finally:
            local_image.file.close()
            if os.path.exists(file_path):
                os.remove(file_path)
