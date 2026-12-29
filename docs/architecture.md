# System Architecture

## Overview
The **AI Feature Transformation Analyzer** follows a clean client–server architecture separating mathematical computation from interactive visualization.

```text
React + Vite + Tailwind + Plotly.js (port 5173)
        │  REST / JSON / Multipart CSV (Axios)
        ▼
FastAPI Backend (port 8000)
  ├── api/          HTTP routes & Pydantic validation
  ├── core/         Configuration & thread-safe dataset/history store
  ├── schemas/      Typed request/response models
  ├── services/     Pure math engine, dataset cleaning, PCA, insights, PDF export
  └── utils/        Built-in sample dataset loaders
```

## Security & Validation
- Strict Pydantic request schemas.
- File-type (`.csv` only) and file-size (20 MB max) upload enforcement.
- Safe numeric coercion with NaN/Inf sanitization before JSON serialization.
- Zero arbitrary user code execution.

## Legacy Streamlit Prototype
The original Streamlit prototype remains intact inside `ai_feature_transformation_analyzer/`.
