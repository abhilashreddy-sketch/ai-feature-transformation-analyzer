import streamlit as st
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.datasets import load_wine, load_breast_cancer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score
from src.feature_engine import feature_report, transform_features, get_null_space, get_range_basis, transformation_summary

st.set_page_config(page_title="AI Feature Transformation Analyzer", page_icon="🧠", layout="wide")
st.title("🧠 AI Feature Transformation Analyzer")
st.caption("Explore feature transformations, dimensionality, rank, null space and the Rank–Nullity Theorem.")

@st.cache_data
def sample_data(name):
    if name == "Wine":
        d = load_wine(as_frame=True)
    else:
        d = load_breast_cancer(as_frame=True)
    return d.frame

with st.sidebar:
    st.header("Dataset")
    source = st.radio("Choose dataset source", ["Built-in dataset", "Upload CSV"])
    if source == "Built-in dataset":
        dataset_name = st.selectbox("Dataset", ["Wine", "Breast Cancer"])
        df = sample_data(dataset_name)
    else:
        up = st.file_uploader("Upload CSV", type=["csv"])
        if up is None:
            st.info("Upload a CSV to begin. A sample dataset is available in the other option.")
            st.stop()
        df = pd.read_csv(up)
    target_options = ["None"] + list(df.columns)
    target_choice = st.selectbox("Target column (exclude from feature matrix)", target_options,
                                 index=(target_options.index("target") if "target" in target_options else 0))
    target = None if target_choice == "None" else target_choice
    method = st.selectbox("Transformation", ["standardize", "minmax", "pca", "polynomial"])
    n_components = st.slider("PCA components", 1, 5, 2) if method == "pca" else 2

try:
    feature_df, X, initial = feature_report(df, target)
    Z, fitted, explanation = transform_features(X, method, n_components)
except Exception as e:
    st.error(str(e))
    st.stop()

st.subheader("1. Dataset overview")
a,b,c,d = st.columns(4)
a.metric("Samples", X.shape[0])
b.metric("Original features", X.shape[1])
c.metric("Matrix rank", initial["rank"])
d.metric("Nullity", initial["nullity"])
st.write("Selected numeric feature preview")
st.dataframe(feature_df.head(8), use_container_width=True)

st.divider()
st.subheader("2. Feature transformation")
st.info(explanation)
st.write(f"Transformed feature matrix shape: **{Z.shape[0]} × {Z.shape[1]}**")
st.dataframe(pd.DataFrame(Z, columns=[f"Feature_{i+1}" for i in range(Z.shape[1])]).head(8),
             use_container_width=True)

st.divider()
st.subheader("3. Rank, nullity and theorem verification")
rank_info = transformation_summary(X)
c1,c2,c3,c4 = st.columns(4)
c1.metric("Rank", rank_info["rank"])
c2.metric("Nullity", rank_info["nullity"])
c3.metric("Number of columns", rank_info["features"])
c4.metric("Rank + Nullity", rank_info["rank_plus_nullity"])
st.success(f"Rank–Nullity Theorem verified: {rank_info['rank']} + {rank_info['nullity']} = {rank_info['features']}.")
st.caption("The theorem is applied to the original feature matrix X. Its null space contains coefficient directions v for which Xv = 0.")

st.divider()
left,right = st.columns(2)
with left:
    st.subheader("4. Singular values")
    fig, ax = plt.subplots(figsize=(6,4))
    ax.plot(range(1, len(rank_info["singular_values"])+1), rank_info["singular_values"], marker="o")
    ax.set_xlabel("Singular value index"); ax.set_ylabel("Magnitude")
    ax.set_title("Singular value spectrum"); ax.grid(alpha=.25)
    st.pyplot(fig)
with right:
    st.subheader("5. Feature correlation")
    corr = feature_df.corr(numeric_only=True)
    fig, ax = plt.subplots(figsize=(6,4))
    sns.heatmap(corr, cmap="coolwarm", center=0, ax=ax, cbar=True)
    ax.set_title("Correlation heatmap")
    st.pyplot(fig)

st.divider()
st.subheader("6. Null space and range")
N = get_null_space(X)
R = get_range_basis(X)
c1,c2 = st.columns(2)
with c1:
    st.write(f"Null-space basis shape: **{N.shape}**")
    st.code(np.array2string(N[:, :min(5,N.shape[1])], precision=4))
    if N.shape[1] == 0:
        st.write("The numerical null space contains only the zero vector.")
    else:
        st.write("Each basis column is a coefficient direction that approximately maps to zero under X.")
with c2:
    st.write(f"Range basis shape: **{R.shape}**")
    st.code(np.array2string(R[:, :min(5,R.shape[1])], precision=4))
    st.write("The range is the column space of the feature matrix.")

st.divider()
st.subheader("7. PCA visualization")
if X.shape[1] >= 2 and X.shape[0] >= 2:
    # Always use two components for display, even if the selected transformation differs.
    from sklearn.preprocessing import StandardScaler
    from sklearn.decomposition import PCA
    Xs = StandardScaler().fit_transform(X)
    k = min(2, Xs.shape[0], Xs.shape[1])
    pca = PCA(n_components=k)
    pcs = pca.fit_transform(Xs)
    fig, ax = plt.subplots(figsize=(8,5))
    if k == 2:
        color = df[target].to_numpy() if target and target in df.columns else None
        sc = ax.scatter(pcs[:,0], pcs[:,1], c=color, cmap="viridis", alpha=.75)
        if color is not None: fig.colorbar(sc, ax=ax, label=target)
        ax.set_xlabel("Principal Component 1"); ax.set_ylabel("Principal Component 2")
    else:
        ax.scatter(pcs[:,0], np.zeros(len(pcs)), alpha=.75)
        ax.set_xlabel("Principal Component 1")
    ax.set_title("Dataset projected into principal component space")
    ax.grid(alpha=.2); st.pyplot(fig)
    st.write("Explained variance ratio:", np.round(pca.explained_variance_ratio_, 4))
else:
    st.info("At least two rows and two numeric features are needed for a 2D PCA plot.")

st.divider()
st.subheader("8. Optional AI classification demonstration")
if target and target in df.columns and df[target].nunique() >= 2:
    model_df = feature_df.copy()
    y = df[target]
    if y.nunique() <= 20:
        try:
            X_train, X_test, y_train, y_test = train_test_split(
                X, y, test_size=.25, random_state=42, stratify=y)
            from sklearn.pipeline import make_pipeline
            from sklearn.preprocessing import StandardScaler
            clf = make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000))
            clf.fit(X_train, y_train)
            acc = accuracy_score(y_test, clf.predict(X_test))
            st.metric("Baseline logistic regression accuracy", f"{acc:.3f}")
            st.caption("This is an illustrative baseline, not proof that a transformation improves model performance. Compare methods using the same split and evaluation protocol.")
        except Exception as e:
            st.warning(f"Model demo unavailable for this target: {e}")
    else:
        st.info("Classification demo is skipped for high-cardinality targets.")
else:
    st.info("Select a categorical target column to enable the optional classification demo.")

st.caption("Educational tool. Rank and null-space calculations are numerical and depend on floating-point tolerance.")
