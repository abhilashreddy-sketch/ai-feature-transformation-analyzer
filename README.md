# AI Feature Transformation Analyzer

[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

A full-stack academic and interactive web application connecting **Module 4: Linear Transformations and the Rank–Nullity Theorem** with practical machine learning feature engineering.

---

## Project Overview

The **AI Feature Transformation Analyzer** bridges theoretical linear algebra and applied ML preprocessing. Users can upload real CSV datasets (or explore built-in academic datasets), inspect matrix rank, null space, and range via Singular Value Decomposition (SVD), verify the **Rank–Nullity Theorem** numerically, visualize PCA projections in 2D/3D, and export complete PDF/CSV/JSON analytical reports.

The repository includes:
- **Full-Stack Web Application** (`frontend/` + `backend/`) — React/Vite/Tailwind/Plotly.js UI powered by a FastAPI/NumPy/SciPy/Scikit-learn API.
- **Preserved Streamlit Prototype** (`ai_feature_transformation_analyzer/`) — Original educational single-file Streamlit app and Jupyter notebook.

---

## Features

| Page | Capabilities |
|------|--------------|
| **Landing Page** (`/`) | Animated matrix operator, feature highlights, mathematical formulas, tech stack |
| **Main Dashboard** (`/dashboard`) | Active dataset KPIs (m, n, rank, nullity), Rank–Nullity status, quick sample loader, analysis history |
| **Dataset Management** (`/datasets`) | CSV upload & validation, preview, stats, missing/duplicate detection, target & feature selection, cleaning & restore |
| **Linear Transformation Engine** (`/linear-engine`) | 2×2 matrix editor, rotation/scale/reflection/shear/projection presets, coordinate grid warping, additivity & homogeneity verifier |
| **Feature Transformation** (`/transformations`) | Standardization (affine), Min-Max (affine), PCA (linear after centering), Polynomial (nonlinear), Custom Linear Projection |
| **Rank & Nullity Analyzer** (`/rank-nullity`) | SVD singular value spectrum, configurable tolerance, column-pivoted QR independent/dependent feature detection |
| **Null Space Analyzer** (`/null-space`) | Orthonormal basis `N` via full SVD, residual verification `A @ N ≈ 0`, dominant feature contributions |
| **Range Analyzer** (`/range`) | Orthonormal column-space basis `R`, ambient space comparison, signal energy share chart |
| **PCA & Dimensionality Reduction** (`/pca`) | Scree plot, cumulative variance, 2D & 3D interactive Plotly scatter plots, retention comparison table |
| **Visualization Studio** (`/visualizations`) | Synchronized correlation heatmap, singular value spectrum, PCA scatter, feature histograms |
| **AI Insights** (`/insights`) | Strictly data-driven educational insights based on computed metrics |
| **Reports & Documentation** (`/reports`) | Export PDF report, transformed CSV matrix, JSON summary metrics, and mathematical formula reference |

Additional UX highlights:
- **Dark Navy & Light Theme** toggle persisted in `localStorage`.
- **Responsive Design** with collapsible sidebar (desktop) and slide-over drawer (mobile/tablet).
- **Real-time Error Handling** with Pydantic validation and clear user feedback.

---

## Technology Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 4, React Router 6, Axios, Lucide React, Plotly.js
- **Backend:** Python 3.12+, FastAPI, Uvicorn, Pydantic v2, NumPy, SciPy, Pandas, Scikit-learn, FPDF2
- **Testing:** Pytest + FastAPI `TestClient` (HTTPX)
- **Legacy Prototype:** Streamlit, Matplotlib, Seaborn

---

## Project Architecture

```text
AI_Feature_Transformation_Analyzer_Project/
├── frontend/                              # React + Vite + Tailwind + Plotly.js
│   ├── src/
│   │   ├── components/                    # Reusable UI & PlotlyChart wrapper
│   │   ├── hooks/                         # ThemeProvider & DatasetProvider contexts
│   │   ├── layouts/                       # DashboardLayout (collapsible sidebar + navbar)
│   │   ├── pages/                         # All 12 interactive application pages
│   │   ├── services/                      # Axios API client
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/                               # FastAPI numerical computing API
│   ├── app/
│   │   ├── api/                           # dataset, transformation, analysis, reports routers
│   │   ├── core/                          # config & thread-safe in-memory store
│   │   ├── schemas/                       # Pydantic request/response models
│   │   ├── services/                      # math_engine, dataset, transform, pca, insights, report
│   │   ├── utils/                         # Built-in sample dataset loaders
│   │   └── main.py
│   ├── tests/                             # Unit & API integration tests
│   └── requirements.txt
├── ai_feature_transformation_analyzer/    # Preserved Streamlit prototype & notebook
├── docs/                                  # Architecture, math, API & user documentation
├── design-system/                         # Persisted UI/UX design tokens
├── .gitignore
└── README.md
```

---

## Installation Instructions

### Prerequisites
- **Python 3.10+** (tested on Python 3.12)
- **Node.js 18+** and **npm**

### 1. Clone the Repository
```bash
git clone https://github.com/abhilashreddy-sketch/ai-feature-transformation-analyzer.git
cd ai-feature-transformation-analyzer
```

### 2. Backend Setup
```powershell
python -m venv backend/.venv
backend\.venv\Scripts\activate
pip install -r backend/requirements.txt
```
*(On macOS/Linux, activate with `source backend/.venv/bin/activate`.)*

### 3. Frontend Setup
```powershell
cd frontend
npm install
```

---

## Running Frontend and Backend

### Start Backend (FastAPI)
From the `backend/` directory:
```powershell
uvicorn app.main:app --reload --port 8000
```
- API Health Check: `http://127.0.0.1:8000/api/health`
- Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

> **Note:** If port `8000` is already in use, start Uvicorn on another port (e.g. `--port 8001`) and update the `/api` proxy target in `frontend/vite.config.js` accordingly.

### Start Frontend (React + Vite)
From the `frontend/` directory:
```powershell
npm run dev
```
Open the URL printed by Vite (default `http://localhost:5173`).

### Run Legacy Streamlit Prototype (Optional)
```powershell
cd ai_feature_transformation_analyzer
pip install -r requirements.txt
streamlit run app.py
```

---

## Running Tests & Production Build

### Backend Tests
```powershell
cd backend
pytest -v
```

### Frontend Production Build
```powershell
cd frontend
npm run build
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health & active dataset status |
| `GET` | `/api/dataset/samples` | List built-in sample datasets |
| `GET` | `/api/dataset/list` | List loaded datasets and analysis history |
| `POST` | `/api/dataset/sample` | Load a built-in dataset (`wine`, `breast_cancer`, `iris`, `student_performance`) |
| `POST` | `/api/dataset/upload` | Upload & validate a CSV file (max 20 MB) |
| `GET` | `/api/dataset/preview` | Preview rows, numeric stats, missing values, and rank summary |
| `POST` | `/api/dataset/select` | Update target column and selected numeric features |
| `POST` | `/api/dataset/clean` | Deduplicate, impute missing values, drop constant columns, or reset |
| `POST` | `/api/transformation/apply` | Apply `standardize`, `minmax`, `pca`, `polynomial`, or `custom_projection` |
| `POST` | `/api/transformation/linear` | Execute matrix-vector transform & verify additivity/homogeneity |
| `POST` | `/api/analysis/rank` | Rank, nullity, SVD spectrum, and column independence |
| `POST` | `/api/analysis/null-space` | Null-space basis `N`, residual `A @ N`, and interpretation |
| `POST` | `/api/analysis/range` | Column-space orthonormal basis `R` and signal energy share |
| `POST` | `/api/analysis/pca` | PCA variance ratios, scree plot, 2D/3D scatter, and loadings |
| `POST` | `/api/analysis/correlation` | Correlation heatmap matrix & feature histogram distributions |
| `POST` | `/api/analysis/insights` | Evidence-based educational insights |
| `POST` | `/api/reports/export` | Export `pdf`, `csv`, or `json` analytical report |

---

## Screenshots

> Add your application screenshots in `docs/screenshots/` and update the links below.

- **Landing Page:** `docs/screenshots/landing.png` *(placeholder)*
- **Main Dashboard:** `docs/screenshots/dashboard.png` *(placeholder)*
- **Linear Transformation Engine:** `docs/screenshots/linear-engine.png` *(placeholder)*
- **Rank & Nullity Analyzer:** `docs/screenshots/rank-nullity.png` *(placeholder)*
- **PCA 2D/3D Visualization:** `docs/screenshots/pca.png` *(placeholder)*

---

## Deployment Instructions

### Option A: Separate Hosting (Recommended)
1. **Backend (Render / Railway / Fly.io):**
   - Root directory: `backend`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - Environment variables:
     - `CORS_ORIGINS=https://your-frontend-domain.com`
2. **Frontend (Vercel / Netlify):**
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Environment variables:
     - `VITE_API_URL=https://your-backend-domain.com`

### Option B: Local Network / Self-Hosted
Build the frontend with `npm run build` and serve `frontend/dist` behind Nginx or Caddy, reverse-proxying `/api` to Uvicorn.

---

## Documentation

- [System Architecture](docs/architecture.md)
- [Mathematical Foundation](docs/mathematical_foundation.md)
- [API Documentation](docs/api_documentation.md)
- [User Guide](docs/user_guide.md)

---

## License

Academic & educational project. Feel free to extend with proper attribution.
