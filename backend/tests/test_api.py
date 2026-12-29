"""Integration tests for all FastAPI endpoints."""
from fastapi.testclient import TestClient

from app.main import app


def test_health_and_default_dataset():
    with TestClient(app) as client:
        h = client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["status"] == "ok"

        prev = client.get("/api/dataset/preview")
        assert prev.status_code == 200
        data = prev.json()
        assert data["rows"] > 0
        assert data["rank_summary"]["theorem_verified"] is True


def test_csv_upload_clean_and_validation():
    with TestClient(app) as client:
        # Reject non-CSV
        bad = client.post("/api/dataset/upload", files={"file": ("notes.txt", b"hello", "text/plain")})
        assert bad.status_code == 400

        # Valid CSV with missing value and duplicate row
        csv_content = b"x1,x2,label\n1.0,2.0,A\n2.0,4.0,B\n2.0,4.0,B\n3.0,,A\n4.0,8.0,B\n"
        up = client.post("/api/dataset/upload", files={"file": ("demo.csv", csv_content, "text/csv")})
        assert up.status_code == 200
        up_data = up.json()
        assert up_data["rows"] == 5
        assert up_data["total_missing"] == 1
        assert up_data["duplicate_rows"] == 1

        # Clean dataset
        cleaned = client.post(
            "/api/dataset/clean",
            json={"dataset_id": up_data["dataset_id"], "drop_duplicates": True, "missing_strategy": "median"},
        )
        assert cleaned.status_code == 200
        c_data = cleaned.json()
        assert c_data["rows"] == 4
        assert c_data["total_missing"] == 0
        assert c_data["duplicate_rows"] == 0


def test_analysis_and_reports_endpoints():
    with TestClient(app) as client:
        # Load student_performance sample (contains near-collinear feature)
        s = client.post("/api/dataset/sample", json={"name": "student_performance"})
        assert s.status_code == 200

        r = client.post("/api/analysis/rank", json={})
        assert r.status_code == 200
        assert r.json()["theorem_verified"] is True

        ns = client.post("/api/analysis/null-space", json={})
        assert ns.status_code == 200
        assert ns.json()["verified"] is True

        rg = client.post("/api/analysis/range", json={})
        assert rg.status_code == 200
        assert rg.json()["range_dimension"] == r.json()["rank"]

        pca = client.post("/api/analysis/pca", json={"n_components": 3})
        assert pca.status_code == 200
        assert pca.json()["selected_components"] == 3

        corr = client.post("/api/analysis/correlation", json={})
        assert corr.status_code == 200
        assert len(corr.json()["matrix"]) > 0

        ins = client.post("/api/analysis/insights", json={})
        assert ins.status_code == 200
        assert len(ins.json()["insights"]) >= 4

        tr = client.post("/api/transformation/apply", json={"method": "standardize"})
        assert tr.status_code == 200
        assert tr.json()["transformation_type"] == "Affine Preprocessing"

        lin = client.post("/api/transformation/linear", json={"matrix": [[1, 0.5], [0, 1]], "vectors": [[1, 2]]})
        assert lin.status_code == 200
        assert lin.json()["linearity_check"]["is_linear"] is True

        # Export PDF, CSV, JSON
        pdf = client.post("/api/reports/export", json={"format": "pdf", "method": "pca", "n_components": 2})
        assert pdf.status_code == 200
        assert pdf.headers["content-type"] == "application/pdf"
        assert pdf.content.startswith(b"%PDF")

        csv_res = client.post("/api/reports/export", json={"format": "csv", "method": "standardize"})
        assert csv_res.status_code == 200
        assert "text/csv" in csv_res.headers["content-type"]

        json_res = client.post("/api/reports/export", json={"format": "json", "method": "pca"})
        assert json_res.status_code == 200
        assert "application/json" in json_res.headers["content-type"]
