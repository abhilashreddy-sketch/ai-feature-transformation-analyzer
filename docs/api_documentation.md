# API Documentation

Interactive OpenAPI / Swagger documentation is served automatically at:
`http://127.0.0.1:8000/docs`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health & active dataset status |
| `GET` | `/api/dataset/samples` | List built-in datasets |
| `POST` | `/api/dataset/sample` | Load a built-in dataset (`wine`, `breast_cancer`, `iris`, `student_performance`) |
| `POST` | `/api/dataset/upload` | Upload & validate a CSV file |
| `GET` | `/api/dataset/preview` | Preview rows, stats, missing counts, rank summary |
| `POST` | `/api/dataset/select` | Update target column and selected numeric features |
| `POST` | `/api/dataset/clean` | Remove duplicates, impute missing values, drop constant columns, or reset |
| `POST` | `/api/transformation/apply` | Apply `standardize`, `minmax`, `pca`, `polynomial`, or `custom_projection` |
| `POST` | `/api/transformation/linear` | Execute matrix-vector transform & verify linearity axioms |
| `POST` | `/api/analysis/rank` | Rank, nullity, SVD spectrum & QR column independence |
| `POST` | `/api/analysis/null-space` | Null-space basis `N`, residual `A @ N`, and interpretation |
| `POST` | `/api/analysis/range` | Column-space orthonormal basis `R` & energy share |
| `POST` | `/api/analysis/pca` | PCA variance ratios, scree data, 2D/3D scatter, loadings |
| `POST` | `/api/analysis/correlation` | Correlation heatmap matrix & feature histogram distributions |
| `POST` | `/api/analysis/insights` | Evidence-based educational insights |
| `POST` | `/api/reports/export` | Export `pdf`, `csv`, or `json` report |
