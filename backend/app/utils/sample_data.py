"""Built-in sample datasets for the AI Feature Transformation Analyzer."""
from __future__ import annotations

from typing import Dict, Tuple
import numpy as np
import pandas as pd
from sklearn.datasets import load_breast_cancer, load_iris, load_wine


def _build_student_performance() -> pd.DataFrame:
    """Create a realistic deterministic synthetic student performance dataset."""
    rng = np.random.default_rng(42)
    n = 240
    study_hours = np.round(rng.uniform(1.0, 12.0, size=n), 2)
    attendance = np.clip(np.round(60 + 2.8 * study_hours + rng.normal(0, 8, size=n), 1), 40, 100)
    sleep_hours = np.clip(np.round(rng.normal(7.0, 1.1, size=n), 2), 4.0, 9.5)
    prev_score = np.clip(np.round(52 + 2.4 * study_hours + rng.normal(0, 9, size=n), 1), 30, 100)
    assignments = np.clip(np.round(55 + 0.35 * attendance + rng.normal(0, 7, size=n), 1), 30, 100)
    # Intentionally include a nearly collinear composite feature to demonstrate rank & nullity concepts
    practice_index = np.round(0.6 * study_hours + 0.1 * attendance + rng.normal(0, 0.05, size=n), 3)
    exam_score = np.clip(
        np.round(
            18 + 2.1 * study_hours + 0.32 * attendance + 0.35 * prev_score + 0.12 * assignments + 1.1 * sleep_hours + rng.normal(0, 4.5, size=n),
            1,
        ),
        25,
        100,
    )
    grade = np.where(exam_score >= 85, "A", np.where(exam_score >= 70, "B", np.where(exam_score >= 55, "C", "D")))
    return pd.DataFrame(
        {
            "study_hours": study_hours,
            "attendance_pct": attendance,
            "sleep_hours": sleep_hours,
            "previous_score": prev_score,
            "assignments_score": assignments,
            "practice_index": practice_index,
            "exam_score": exam_score,
            "grade": grade,
        }
    )


SAMPLE_METADATA: Dict[str, Dict[str, str]] = {
    "wine": {
        "label": "Wine Dataset",
        "description": "Chemical analysis of wines grown in Italy across 13 numeric features and 3 cultivar classes.",
        "default_target": "target",
    },
    "breast_cancer": {
        "label": "Breast Cancer Wisconsin",
        "description": "Diagnostic features computed from digitized images of breast mass aspirates (30 numeric features).",
        "default_target": "target",
    },
    "iris": {
        "label": "Iris Flower Dataset",
        "description": "Classic 4-feature botanical dataset covering 3 iris species, ideal for 2D/3D linear projections.",
        "default_target": "target",
    },
    "student_performance": {
        "label": "Student Performance Dataset",
        "description": "Academic study habits and scores (240 records) including a near-collinear practice_index feature to highlight rank-nullity.",
        "default_target": "grade",
    },
}


def load_sample_dataset(name: str) -> Tuple[pd.DataFrame, str, str]:
    """Return (dataframe, display_name, default_target_column)."""
    if name == "wine":
        data = load_wine(as_frame=True)
        return data.frame.copy(), SAMPLE_METADATA[name]["label"], "target"
    if name == "breast_cancer":
        data = load_breast_cancer(as_frame=True)
        return data.frame.copy(), SAMPLE_METADATA[name]["label"], "target"
    if name == "iris":
        data = load_iris(as_frame=True)
        return data.frame.copy(), SAMPLE_METADATA[name]["label"], "target"
    if name == "student_performance":
        return _build_student_performance(), SAMPLE_METADATA[name]["label"], "grade"
    raise ValueError(f"Unknown sample dataset '{name}'. Available: {list(SAMPLE_METADATA.keys())}")
