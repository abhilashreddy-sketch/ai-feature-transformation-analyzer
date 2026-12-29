# AI Feature Transformation Analyzer

Advanced group project connecting Module 4 (Linear Transformations and Rank–Nullity) with practical AI/ML feature engineering.

## What it does
- Upload a CSV or use the built-in Wine/Breast Cancer dataset.
- Select numeric features and exclude a target column.
- Apply standardization, min-max scaling, PCA or polynomial feature expansion.
- Analyze matrix rank, nullity, null-space basis and range basis.
- Verify rank(X) + nullity(X) = number of columns of X.
- Visualize singular values, feature correlations and PCA projections.
- Optionally train a baseline logistic regression classifier.

## Run locally
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
streamlit run app.py
```
Open http://localhost:8501.

## Run tests
```bash
pytest -q
```

## Google Colab
Upload `notebooks/AI_Feature_Transformation_Analyzer.ipynb` to https://colab.research.google.com and run all cells.

## Mathematical connection
For an m×n feature matrix X, view X as a linear map from R^n to R^m. Its null space contains coefficient directions v such that Xv=0; its range is the column space. Rank is the dimension of the range and nullity is the dimension of the null space. Rank–Nullity says rank(X)+nullity(X)=n.

**Important:** Standardization includes centering and is technically an affine preprocessing operation; PCA projection is a linear map after centering. Polynomial feature expansion is nonlinear in the original variables. The app distinguishes these operations rather than claiming all preprocessing steps are linear transformations.
