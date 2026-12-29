"""Application configuration."""
from __future__ import annotations

from pathlib import Path
import os

APP_NAME = "AI Feature Transformation Analyzer API"
APP_VERSION = "2.0.0"

MAX_UPLOAD_SIZE_BYTES = int(os.getenv("MAX_UPLOAD_SIZE_BYTES", str(20 * 1024 * 1024)))  # 20 MB
ALLOWED_EXTENSIONS = {".csv"}
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:3000,http://localhost:4173",
    ).split(",")
    if o.strip()
]
DATA_DIR = Path(__file__).resolve().parent.parent.parent / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
