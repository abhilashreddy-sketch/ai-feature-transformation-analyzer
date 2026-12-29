import React, { useEffect, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { extractErrorMessage, transformApi } from '../services/api';
import PlotlyChart from '../components/PlotlyChart';
import { AlertBanner, Badge, DataTable, FormulaBox, LoadingState, PageHeader, StatCard } from '../components/UI';

const METHODS = [
  { id: 'standardize', label: 'Standardization', tag: 'Affine' },
  { id: 'minmax', label: 'Min-Max Scaling', tag: 'Affine' },
  { id: 'pca', label: 'PCA Projection', tag: 'Linear' },
  { id: 'polynomial', label: 'Polynomial Expansion', tag: 'Nonlinear' },
  { id: 'custom_projection', label: 'Custom Linear Projection', tag: 'Linear' },
];

export default function FeatureTransformPage() {
  const { dataset, refreshHistory } = useDataset();
  const [method, setMethod] = useState('standardize');
  const [nComponents, setNComponents] = useState(2);
  const [minmaxMin, setMinmaxMin] = useState(0);
  const [minmaxMax, setMinmaxMax] = useState(1);
  const [polyDegree, setPolyDegree] = useState(2);
  const [customCols, setCustomCols] = useState(2);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runTransform = async (m = method) => {
    if (!dataset) return;
    setLoading(true);
    setError('');
    try {
      const payload = {
        dataset_id: dataset.dataset_id,
        method: m,
        n_components: Number(nComponents),
        minmax_min: Number(minmaxMin),
        minmax_max: Number(minmaxMax),
        poly_degree: Number(polyDegree),
      };
      if (m === 'custom_projection') {
        const n = dataset.selected_features.length;
        const k = Math.max(1, Math.min(Number(customCols), n));
        // Deterministic orthonormal-like random projection matrix W (n x k)
        payload.custom_matrix = Array.from({ length: n }, (_, i) =>
          Array.from({ length: k }, (__, j) => Number(Math.sin((i + 1) * (j + 2) * 0.7).toFixed(4)))
        );
      }
      const res = await transformApi.apply(payload);
      setResult(res);
      refreshHistory();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (dataset) runTransform(method);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataset?.dataset_id]);

  const badgeVariant = (type = '') => {
    if (type.includes('Nonlinear')) return 'warning';
    if (type.includes('Affine')) return 'blue';
    return 'success';
  };

  return (
    <div>
      <PageHeader
        title="Feature Transformation"
        subtitle="Apply affine preprocessing, linear projections, and nonlinear expansions to the active dataset matrix and compare before/after dimensions."
        badge={result ? result.transformation_type : 'Ready'}
        actions={
          <button type="button" className="btn-primary" disabled={loading || !dataset} onClick={() => runTransform()}>
            <Play className="w-4 h-4" /> Apply Transformation
          </button>
        }
      />

      {/* Method Selector */}
      <div className="card-surface p-4 mb-5">
        <div className="flex flex-wrap gap-2 mb-4">
          {METHODS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMethod(m.id);
                runTransform(m.id);
              }}
              className="px-3 py-2 rounded-lg text-xs font-medium cursor-pointer flex items-center gap-2 transition-colors"
              style={{
                backgroundColor: method === m.id ? 'var(--accent-blue-soft)' : 'var(--bg-surface-muted)',
                color: method === m.id ? 'var(--accent-blue)' : 'var(--text-secondary)',
                border: `1px solid ${method === m.id ? 'var(--accent-blue)' : 'var(--border-subtle)'}`,
              }}
            >
              <span>{m.label}</span>
              <span className="text-[10px] opacity-80">({m.tag})</span>
            </button>
          ))}
        </div>

        {/* Parameters */}
        <div className="flex flex-wrap items-end gap-4 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
          {method === 'pca' && (
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                PCA Components (k)
              </label>
              <input
                type="number"
                min={1}
                max={Math.max(1, dataset?.selected_features?.length || 10)}
                value={nComponents}
                onChange={(e) => setNComponents(e.target.value)}
                className="input-field w-28 font-mono-math"
              />
            </div>
          )}
          {method === 'minmax' && (
            <>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Min bound (a)</label>
                <input type="number" step="0.5" value={minmaxMin} onChange={(e) => setMinmaxMin(e.target.value)} className="input-field w-24 font-mono-math" />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Max bound (b)</label>
                <input type="number" step="0.5" value={minmaxMax} onChange={(e) => setMinmaxMax(e.target.value)} className="input-field w-24 font-mono-math" />
              </div>
            </>
          )}
          {method === 'polynomial' && (
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Polynomial Degree</label>
              <select value={polyDegree} onChange={(e) => setPolyDegree(e.target.value)} className="input-field">
                <option value={2}>Degree 2 (Quadratic & Interactions)</option>
                <option value={3}>Degree 3 (Cubic, ≤15 features)</option>
              </select>
            </div>
          )}
          {method === 'custom_projection' && (
            <div>
              <label className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Output Dimensions (k)</label>
              <input
                type="number"
                min={1}
                max={Math.max(1, dataset?.selected_features?.length || 5)}
                value={customCols}
                onChange={(e) => setCustomCols(e.target.value)}
                className="input-field w-28 font-mono-math"
              />
            </div>
          )}
          <p className="text-xs ml-auto" style={{ color: 'var(--text-muted)' }}>
            Distinguishing affine preprocessing (centering/scaling), linear maps, and nonlinear expansions.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {loading && <LoadingState message="Applying feature transformation…" />}

      {result && !loading && (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Original Shape" value={`${result.original_shape[0]} × ${result.original_shape[1]}`} accent="blue" />
            <StatCard label="Transformed Shape" value={`${result.transformed_shape[0]} × ${result.transformed_shape[1]}`} accent="emerald" />
            <StatCard label="Rank Change" value={`${result.before_rank} → ${result.after_rank}`} accent="blue" />
            <StatCard label="Nullity Change" value={`${result.before_nullity} → ${result.after_nullity}`} accent="amber" />
          </div>

          <div className="card-surface p-5">
            <div className="flex items-center gap-2 mb-3">
              <Badge variant={badgeVariant(result.transformation_type)}>{result.transformation_type}</Badge>
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Mathematical Classification</span>
            </div>
            <FormulaBox label="Formula" formula={result.formula} description={result.explanation} />
          </div>

          {/* Before & After Comparison Chart */}
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
              Before vs. After Feature Standard Deviation Comparison
            </h2>
            <PlotlyChart
              height={320}
              data={[
                {
                  type: 'bar',
                  name: 'Before (Original)',
                  x: result.before_stats.map((s) => s.feature),
                  y: result.before_stats.map((s) => s.std),
                  marker: { color: '#64748b' },
                },
                {
                  type: 'bar',
                  name: 'After (Transformed)',
                  x: result.after_stats.map((s) => s.feature),
                  y: result.after_stats.map((s) => s.std),
                  marker: { color: '#3b82f6' },
                },
              ]}
              layout={{
                barmode: 'group',
                yaxis: { title: 'Standard Deviation' },
                legend: { orientation: 'h', y: 1.12 },
              }}
            />
          </div>

          {/* Input vs Output Preview */}
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="card-surface p-5">
              <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                Input Matrix Preview (X)
              </h3>
              <DataTable columns={result.original_features} rows={result.input_preview} mono />
            </div>
            <div className="card-surface p-5">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <ArrowRight className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} />
                Output Matrix Preview (Z)
              </h3>
              <DataTable columns={result.transformed_features} rows={result.output_preview} mono />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
