"""FastAPI application entrypoint for AI Moderation Service."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.moderation_api import router as moderation_router

app = FastAPI(
    title="Ocean AI Moderation Service",
    version="1.0.0"
)

# Chỉ cho phép frontend localhost truy cập trong môi trường phát triển.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    moderation_router,
    prefix="/ai/moderation",
    tags=["AI Moderation"]
)


@app.get("/")
def health_check():
    """Return current service status."""
    return {
        "service": "Ocean AI Moderation Service",
        "status": "running"
    }
