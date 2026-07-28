import os

os.environ["HF_HOME"] = r"E:\AI-Models\huggingface"
os.environ["TORCH_HOME"] = r"E:\AI-Models\torch"
os.environ["TRANSFORMERS_CACHE"] = r"E:\AI-Models\transformers"
os.environ["HF_HUB_DISABLE_SYMLINKS_WARNING"] = "1"

import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=9000,
        reload=True,
        app_dir="src",
        workers = 1
    )
