"""Pydantic request and response schemas."""
from __future__ import annotations

from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class SampleLoadRequest(BaseModel):
    name: Literal["wine", "breast_cancer", "iris", "student_performance"]


class SelectionUpdateRequest(BaseModel):
    dataset_id: Optional[str] = None
    target_column: Optional[str] = None
    selected_features: Optional[List[str]] = None


class CleanDatasetRequest(BaseModel):
    dataset_id: Optional[str] = None
    drop_duplicates: bool = False
    missing_strategy: Literal["none", "drop_rows", "mean", "median", "zero"] = "median"
    drop_constant_columns: bool = False
    reset_original: bool = False


class TransformationRequest(BaseModel):
    dataset_id: Optional[str] = None
    features: Optional[List[str]] = None
    target_column: Optional[str] = None
    method: Literal["standardize", "minmax", "pca", "polynomial", "custom_projection"]
    n_components: int = Field(default=2, ge=1, le=50)
    minmax_min: float = 0.0
    minmax_max: float = 1.0
    poly_degree: int = Field(default=2, ge=2, le=3)
    custom_matrix: Optional[List[List[float]]] = None
    tolerance: Optional[float] = Field(default=None, gt=0)


class LinearTransformRequest(BaseModel):
    matrix: List[List[float]]
    vectors: Optional[List[List[float]]] = None
    u: Optional[List[float]] = None
    v: Optional[List[float]] = None
    scalar: float = 2.5
    dataset_id: Optional[str] = None
    features: Optional[List[str]] = None
    tolerance: Optional[float] = Field(default=None, gt=0)
    apply_to_dataset: bool = False


class AnalysisRequest(BaseModel):
    dataset_id: Optional[str] = None
    features: Optional[List[str]] = None
    target_column: Optional[str] = None
    tolerance: Optional[float] = Field(default=None, gt=0)


class PCARequest(BaseModel):
    dataset_id: Optional[str] = None
    features: Optional[List[str]] = None
    target_column: Optional[str] = None
    n_components: int = Field(default=3, ge=1, le=50)
    standardize: bool = True


class ReportExportRequest(BaseModel):
    dataset_id: Optional[str] = None
    features: Optional[List[str]] = None
    target_column: Optional[str] = None
    method: Literal["standardize", "minmax", "pca", "polynomial", "custom_projection"] = "pca"
    n_components: int = Field(default=2, ge=1, le=50)
    format: Literal["pdf", "csv", "json"] = "pdf"
    tolerance: Optional[float] = Field(default=None, gt=0)
