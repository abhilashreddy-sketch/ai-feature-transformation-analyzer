import React, { useState } from 'react';
import { BookOpen, FileDown, FileJson, FileSpreadsheet, FileText } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { extractErrorMessage, reportApi } from '../services/api';
import { AlertBanner, FormulaBox, PageHeader } from '../components/UI';

const FORMULAS = [
  { label: 'Linear Transformation', formula: 'T(x) = Ax', desc: 'Maps input vector x ∈ ℝⁿ to output vector Ax ∈ ℝᵐ.' },
  { label: 'Linearity Axioms', formula: 'T(u + v) = T(u) + T(v),  T(cu) = cT(u)', desc: 'Both additivity and homogeneity must hold for all vectors u, v and scalars c.' },
  { label: 'Null Space', formula: 'Null(A) = {x ∈ ℝⁿ : Ax = 0}', desc: 'Set of all coefficient directions that collapse to the zero vector.' },
  { label: 'Range (Column Space)', formula: 'Range(A) = {Ax : x ∈ ℝⁿ}', desc: 'Subspace spanned by the columns of A inside ℝᵐ.' },
  { label: 'Rank–Nullity Theorem', formula: 'rank(A) + nullity(A) = n', desc: 'Fundamental theorem relating output dimension, kernel dimension, and column count.' },
  { label: 'Singular Value Decomposition', formula: 'A = U Σ Vᵀ', desc: 'Factorization revealing orthonormal bases for range (U) and null space (V).' },
  { label: 'Principal Component Analysis', formula: 'Z = X_centered · W_k', desc: 'Linear projection onto top k orthogonal eigenvectors of the covariance matrix.' },
  { label: 'Affine Standardization', formula: 'Z = (X - μ) D⁻¹', desc: 'Centering + scaling (technically affine because of translation by -μ).' },
];

export default function ReportsDocsPage() {
  const { dataset, refreshHistory } = useDataset();
  const [method, setMethod] = useState('pca');
  const [nComponents, setNComponents] = useState(2);
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState(null);

  const handleExport = async (format) => {
    if (!dataset) return;
    setBusy(format);
    setStatus(null);
    try {
      const { blob, filename } = await reportApi.exportFile({
        dataset_id: dataset.dataset_id,
        method,
        n_components: Number(nComponents),
        format,
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatus({ variant: 'success', text: `Downloaded ${filename}` });
      refreshHistory();
    } catch (err) {
      setStatus({ variant: 'error', text: extractErrorMessage(err) });
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageHeader
        title="Reports & Documentation"
        subtitle="Export full PDF reports, transformed CSV matrices, and JSON summary metrics, or review the mathematical foundation."
        badge="PDF · CSV · JSON"
      />

      {status && (
        <div className="mb-5">
          <AlertBanner variant={status.variant}>{status.text}</AlertBanner>
        </div>
      )}

      {/* Export Controls */}
      <div className="card-surface p-6 mb-6">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <FileDown className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} /> Export Analysis Outputs
        </h2>

        <div className="flex flex-wrap items-end gap-4 mb-5">
          <div>
            <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
              Transformation to Export
            </label>
            <select className="input-field" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="pca">PCA Projection</option>
              <option value="standardize">Standardization</option>
              <option value="minmax">Min-Max Scaling</option>
              <option value="polynomial">Polynomial Expansion</option>
            </select>
          </div>
          {method === 'pca' && (
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                PCA Components
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, dataset?.selected_features?.length || 10)}
                value={nComponents}
                onChange={(e) => setNComponents(e.target.value)}
                className="input-field w-24 font-mono-math"
              />
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <button
            type="button"
            disabled={!!busy || !dataset}
            onClick={() => handleExport('pdf')}
            className="btn-primary py-3 justify-center"
          >
            <FileText className="w-4 h-4" />
            {busy === 'pdf' ? 'Generating PDF…' : 'Download PDF Report'}
          </button>
          <button
            type="button"
            disabled={!!busy || !dataset}
            onClick={() => handleExport('csv')}
            className="btn-secondary py-3 justify-center"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {busy === 'csv' ? 'Exporting CSV…' : 'Download Transformed CSV'}
          </button>
          <button
            type="button"
            disabled={!!busy || !dataset}
            onClick={() => handleExport('json')}
            className="btn-secondary py-3 justify-center"
          >
            <FileJson className="w-4 h-4" />
            {busy === 'json' ? 'Exporting JSON…' : 'Export Summary Metrics JSON'}
          </button>
        </div>
      </div>

      {/* Formula Reference */}
      <div className="card-surface p-6 mb-6">
        <h2 className="text-base font-semibold mb-4 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <BookOpen className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} /> Mathematical Formula Reference
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {FORMULAS.map((f) => (
            <FormulaBox key={f.label} label={f.label} formula={f.formula} description={f.desc} />
          ))}
        </div>
      </div>

      {/* Documentation Summary */}
      <div className="card-surface p-6 text-sm space-y-3" style={{ color: 'var(--text-secondary)' }}>
        <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
          Project Architecture & API Reference
        </h2>
        <p>
          The backend exposes modular FastAPI endpoints under <code className="font-mono-math">/api/dataset/*</code>,{' '}
          <code className="font-mono-math">/api/transformation/*</code>,{' '}
          <code className="font-mono-math">/api/analysis/*</code>, and{' '}
          <code className="font-mono-math">/api/reports/export</code>. Interactive OpenAPI documentation is available at{' '}
          <a
            href="http://127.0.0.1:8000/docs"
            target="_blank"
            rel="noreferrer"
            className="underline"
            style={{ color: 'var(--accent-blue)' }}
          >
            http://127.0.0.1:8000/docs
          </a>
          .
        </p>
        <p>
          Full markdown documentation is stored in <code className="font-mono-math">docs/architecture.md</code>,{' '}
          <code className="font-mono-math">docs/mathematical_foundation.md</code>,{' '}
          <code className="font-mono-math">docs/api_documentation.md</code>, and{' '}
          <code className="font-mono-math">docs/user_guide.md</code>.
        </p>
      </div>
    </div>
  );
}
