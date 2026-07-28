"""Router endpoints for AI Moderation Service."""
from fastapi import APIRouter, UploadFile, File
from app.schemas.moderation_schema import TextModerationRequest, ImageModerationRequest
from app.services.text_moderation_service import TextModerationService
from app.services.image_moderation_service import ImageModerationService

router = APIRouter()

# Tái sử dụng service object để tránh tải lại mô hình cho mỗi request.
text_service = TextModerationService()
image_service = ImageModerationService()


@router.post("/text/scan")
def scan_text(request: TextModerationRequest):
    """Scan plain text content for moderation."""
    return text_service.scan_text(request.text)


@router.post("/image/scan")
async def scan_image_scan(request: ImageModerationRequest):
    """Scan an image located by URL for moderation."""
    return await image_service.scan_image_from_url(request.imageUrl)


@router.post("/text")
def scan_text_short(request: TextModerationRequest):
    """Scan short text content for moderation."""
    return text_service.scan_text(request.text)


@router.post("/image")
async def scan_image_short(image: UploadFile = File(...)):
    """Scan uploaded image file for moderation."""
    return await image_service.scan_image(image)


@router.post("/image/url")
async def scan_image_url(request: ImageModerationRequest):
    """Scan image from a direct URL for moderation."""
    return await image_service.scan_image_from_url(request.imageUrl)


@router.post("/image/upload")
async def scan_image_upload(image: UploadFile = File(...)):
    """Scan uploaded image file for moderation."""
    return await image_service.scan_image(image)
