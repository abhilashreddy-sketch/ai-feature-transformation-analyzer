"""Thread-safe in-memory store for uploaded datasets and analysis history."""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from threading import RLock
from typing import Any, Dict, List, Optional
import uuid

import pandas as pd


@dataclass
class DatasetRecord:
    dataset_id: str
    name: str
    source: str  # "sample" | "upload"
    df: pd.DataFrame
    original_df: pd.DataFrame
    target_column: Optional[str] = None
    selected_features: List[str] = field(default_factory=list)
    cleaning_log: List[str] = field(default_factory=list)
    created_at: str = field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class AppStore:
    def __init__(self, max_datasets: int = 30, max_history: int = 100) -> None:
        self._lock = RLock()
        self._datasets: Dict[str, DatasetRecord] = {}
        self._active_dataset_id: Optional[str] = None
        self._history: List[Dict[str, Any]] = []
        self._max_datasets = max_datasets
        self._max_history = max_history

    def save_dataset(
        self,
        name: str,
        df: pd.DataFrame,
        source: str,
        target_column: Optional[str] = None,
        selected_features: Optional[List[str]] = None,
    ) -> DatasetRecord:
        with self._lock:
            dataset_id = str(uuid.uuid4())
            numeric_cols = df.select_dtypes(include="number").columns.tolist()
            if selected_features is None:
                selected_features = [c for c in numeric_cols if c != target_column]
            record = DatasetRecord(
                dataset_id=dataset_id,
                name=name,
                source=source,
                df=df.copy(),
                original_df=df.copy(),
                target_column=target_column,
                selected_features=selected_features,
            )
            if len(self._datasets) >= self._max_datasets:
                oldest_key = next(iter(self._datasets))
                del self._datasets[oldest_key]
            self._datasets[dataset_id] = record
            self._active_dataset_id = dataset_id
            return record

    def get_dataset(self, dataset_id: Optional[str] = None) -> Optional[DatasetRecord]:
        with self._lock:
            key = dataset_id or self._active_dataset_id
            if not key:
                return None
            return self._datasets.get(key)

    def set_active(self, dataset_id: str) -> Optional[DatasetRecord]:
        with self._lock:
            if dataset_id not in self._datasets:
                return None
            self._active_dataset_id = dataset_id
            return self._datasets[dataset_id]

    def list_datasets(self) -> List[Dict[str, Any]]:
        with self._lock:
            return [
                {
                    "dataset_id": r.dataset_id,
                    "name": r.name,
                    "source": r.source,
                    "rows": int(r.df.shape[0]),
                    "columns": int(r.df.shape[1]),
                    "target_column": r.target_column,
                    "is_active": r.dataset_id == self._active_dataset_id,
                    "created_at": r.created_at,
                }
                for r in self._datasets.values()
            ]

    def add_history(self, action: str, dataset_name: str, summary: str, meta: Optional[Dict[str, Any]] = None) -> None:
        with self._lock:
            entry = {
                "id": str(uuid.uuid4())[:8],
                "action": action,
                "dataset": dataset_name,
                "summary": summary,
                "meta": meta or {},
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
            self._history.insert(0, entry)
            self._history = self._history[: self._max_history]

    def get_history(self, limit: int = 20) -> List[Dict[str, Any]]:
        with self._lock:
            return list(self._history[:limit])


store = AppStore()
