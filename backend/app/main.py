"""FastAPI application entry point for AI Feature Transformation Analyzer."""
from __future__ import annotations

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.analysis import router as analysis_router
from app.api.dataset import router as dataset_router
from app.api.reports import router as reports_router
from app.api.transformation import router as transformation_router
from app.core.config import APP_NAME, APP_VERSION, CORS_ORIGINS
from app.core.store import store
from app.utils.sample_data import load_sample_dataset


@asynccontextmanager
async def lifespan(_: FastAPI):
    # Pre-load the Wine dataset so all analytical pages work immediately on first visit.
    if store.get_dataset() is None:
        df, label, target = load_sample_dataset("wine")
        record = store.save_dataset(name=label, df=df, source="sample", target_column=target)
        store.add_history(
            action="Initialized default dataset",
            dataset_name=label,
            summary=f"{df.shape[0]} rows × {df.shape[1]} columns",
            meta={"dataset_id": record.dataset_id},
        )
    yield


app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description=(
        "Production-grade linear algebra & machine learning feature transformation API "
        "covering Rank–Nullity Theorem, Null Space, Range, SVD, PCA, and educational insights."
    ),
    lifespan=lifespan,
)

_allow_all = "*" in CORS_ORIGINS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _allow_all else CORS_ORIGINS,
    allow_credentials=not _allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dataset_router)
app.include_router(transformation_router)
app.include_router(analysis_router)
app.include_router(reports_router)


@app.get("/api/health", tags=["Health"])
def health_check():
    active = store.get_dataset()
    return {
        "status": "ok",
        "service": APP_NAME,
        "version": APP_VERSION,
        "active_dataset": active.name if active else None,
        "datasets_loaded": len(store.list_datasets()),
    }
