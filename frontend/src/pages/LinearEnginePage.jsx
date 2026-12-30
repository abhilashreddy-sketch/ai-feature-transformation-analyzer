import React, { useEffect, useState } from 'react';
import { CheckCircle2, Grid3X3, Play } from 'lucide-react';
import { extractErrorMessage, transformApi } from '../services/api';
import PlotlyChart from '../components/PlotlyChart';
import { AlertBanner, Badge, FormulaBox, PageHeader, StatCard } from '../components/UI';

const PRESETS_2D = [
  { name: 'Rotation 45°', matrix: [[0.7071, -0.7071], [0.7071, 0.7071]] },
  { name: 'Scaling (2×, 0.5×)', matrix: [[2, 0], [0, 0.5]] },
  { name: 'Reflection (X-axis)', matrix: [[1, 0], [0, -1]] },
  { name: 'Horizontal Shear', matrix: [[1, 0.8], [0, 1]] },
  { name: 'Projection (X-axis)', matrix: [[1, 0], [0, 0]] },
  { name: 'Identity', matrix: [[1, 0], [0, 1]] },
];

export default function LinearEnginePage() {
  const [matrix, setMatrix] = useState([[1, 0.8], [0, 1]]);
  const [vecU, setVecU] = useState([1.5, 1]);
  const [vecV, setVecV] = useState([-1, 1.5]);
  const [scalar, setScalar] = useState(2);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runCalculation = async (mat = matrix, u = vecU, v = vecV, c = scalar) => {
    setLoading(true);
    setError('');
    try {
      const res = await transformApi.linear({
        matrix: mat,
        vectors: [u, v, [u[0] + v[0], u[1] + v[1]]],
        u,
        v,
        scalar: Number(c),
      });
      setResult(res);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      runCalculation(matrix, vecU, vecV, scalar);
    }, 180);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrix, vecU, vecV, scalar]);

  const updateCell = (r, c, value) => {
    const num = value === '' || value === '-' ? 0 : Number(value);
    if (!Number.isFinite(num)) return;
    setMatrix((prev) => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? num : v))));
  };

  const applyPreset = (preset) => {
    setMatrix(preset.matrix);
    runCalculation(preset.matrix, vecU, vecV, scalar);
  };

  // Build Plotly traces for grid & vectors
  const buildPlotTraces = () => {
    if (!result?.grid_2d) return [];
    const { original_lines, transformed_lines, basis_e1, basis_e2, transformed_e1, transformed_e2 } = result.grid_2d;
    const traces = [];

    original_lines.forEach((line) => {
      traces.push({
        x: line.x,
        y: line.y,
        mode: 'lines',
        line: { color: 'rgba(148,163,184,0.2)', width: 1 },
        hoverinfo: 'skip',
        showlegend: false,
      });
    });
    transformed_lines.forEach((line) => {
      traces.push({
        x: line.x,
        y: line.y,
        mode: 'lines',
        line: { color: 'rgba(59,130,246,0.45)', width: 1.2 },
        hoverinfo: 'skip',
        showlegend: false,
      });
    });

    const addVec = (name, x, y, color, dash = 'solid') => {
      traces.push({
        x: [0, x],
        y: [0, y],
        mode: 'lines+markers',
        name,
        line: { color, width: 3, dash },
        marker: { size: [4, 9], color },
      });
    };

    addVec('e₁ (1, 0)', basis_e1[0], basis_e1[1], '#94a3b8', 'dot');
    addVec('e₂ (0, 1)', basis_e2[0], basis_e2[1], '#64748b', 'dot');
    addVec('T(e₁)', transformed_e1[0], transformed_e1[1], '#3b82f6');
    addVec('T(e₂)', transformed_e2[0], transformed_e2[1], '#22c55e');

    if (result.transformed_vectors?.length >= 2) {
      const tu = result.transformed_vectors[0];
      addVec('u (input)', tu.input[0], tu.input[1], '#f59e0b', 'dash');
      addVec('T(u)', tu.output[0], tu.output[1], '#f97316');
    }

    return traces;
  };

  return (
    <div>
      <PageHeader
        title="Linear Transformation Engine"
        subtitle="Apply custom 2×2 matrix operators T(x) = Ax, visualize warped coordinate grids and basis vectors, and verify linearity axioms."
        badge="T(x) = Ax"
        actions={
          <button type="button" className="btn-primary" disabled={loading} onClick={() => runCalculation()}>
            <Play className="w-4 h-4" /> Compute T(x)
          </button>
        }
      />

      {error && (
        <div className="mb-5">
          <AlertBanner variant="error">{error}</AlertBanner>
        </div>
      )}

      {/* Presets */}
      <div className="card-surface p-4 mb-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium mr-2" style={{ color: 'var(--text-muted)' }}>
          2D Presets:
        </span>
        {PRESETS_2D.map((p) => (
          <button key={p.name} type="button" className="btn-secondary text-xs py-1.5 px-3" onClick={() => applyPreset(p)}>
            {p.name}
          </button>
        ))}
      </div>

      {/* Editor + Plot */}
      <div className="grid lg:grid-cols-12 gap-5 mb-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="card-surface p-5">
            <h2 className="text-sm font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <Grid3X3 className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} /> Matrix A (2 × 2)
            </h2>
            <div className="grid grid-cols-2 gap-2.5 mb-4">
              {matrix.map((row, ri) =>
                row.map((val, ci) => (
                  <div key={`${ri}-${ci}`}>
                    <label className="block text-[10px] mb-0.5 font-mono-math" style={{ color: 'var(--text-muted)' }}>
                      a[{ri + 1},{ci + 1}]
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      className="input-field w-full font-mono-math text-center"
                      value={val}
                      onChange={(e) => updateCell(ri, ci, e.target.value)}
                    />
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div>
                <p className="text-xs mb-1 font-mono-math" style={{ color: 'var(--text-muted)' }}>Vector u</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.5"
                    className="input-field font-mono-math"
                    value={vecU[0]}
                    onChange={(e) => setVecU([Number(e.target.value), vecU[1]])}
                  />
                  <input
                    type="number"
                    step="0.5"
                    className="input-field font-mono-math"
                    value={vecU[1]}
                    onChange={(e) => setVecU([vecU[0], Number(e.target.value)])}
                  />
                </div>
              </div>
              <div>
                <p className="text-xs mb-1 font-mono-math" style={{ color: 'var(--text-muted)' }}>Vector v</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    step="0.5"
                    className="input-field font-mono-math"
                    value={vecV[0]}
                    onChange={(e) => setVecV([Number(e.target.value), vecV[1]])}
                  />
                  <input
                    type="number"
                    step="0.5"
                    className="input-field font-mono-math"
                    value={vecV[1]}
                    onChange={(e) => setVecV([vecV[0], Number(e.target.value)])}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs mb-1 font-mono-math" style={{ color: 'var(--text-muted)' }}>
                  Scalar c
                </label>
                <input
                  type="number"
                  step="0.5"
                  className="input-field w-full font-mono-math"
                  value={scalar}
                  onChange={(e) => setScalar(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          {result && (
            <div className="grid grid-cols-2 gap-3">
              <StatCard label="det(A)" value={result.determinant !== null ? result.determinant.toFixed(3) : '—'} accent="blue" />
              <StatCard label="rank(A)" value={`${result.rank} / 2`} accent={result.rank === 2 ? 'emerald' : 'amber'} />
            </div>
          )}
        </div>

        <div className="lg:col-span-8 card-surface p-5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Original & Transformed Coordinate Grid
            </h2>
            <Badge variant="blue">Blue: Transformed Grid</Badge>
          </div>
          <PlotlyChart
            height={420}
            data={buildPlotTraces()}
            layout={{
              xaxis: { range: [-4.5, 4.5], zeroline: true, title: 'x₁' },
              yaxis: { range: [-4.5, 4.5], scaleanchor: 'x', zeroline: true, title: 'x₂' },
              legend: { orientation: 'h', y: -0.15 },
              margin: { t: 20, r: 20, b: 60, l: 48 },
            }}
          />
        </div>
      </div>

      {/* Linearity Verification */}
      {result && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Axiom 1: Additivity
              </h3>
              <Badge variant={result.linearity_check.additivity_verified ? 'success' : 'danger'}>
                <CheckCircle2 className="w-3 h-3" /> {result.linearity_check.additivity_verified ? 'Verified' : 'Failed'}
              </Badge>
            </div>
            <FormulaBox
              formula="T(u + v) = T(u) + T(v)"
              description={`Error ||T(u+v) - (T(u)+T(v))|| = ${result.linearity_check.additivity_error.toExponential(2)}`}
            />
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono-math">
              <div className="card-muted p-2.5">
                <p style={{ color: 'var(--text-muted)' }}>T(u + v)</p>
                <p style={{ color: 'var(--text-primary)' }}>[{result.linearity_check.t_u_plus_v.join(', ')}]</p>
              </div>
              <div className="card-muted p-2.5">
                <p style={{ color: 'var(--text-muted)' }}>T(u) + T(v)</p>
                <p style={{ color: 'var(--text-primary)' }}>[{result.linearity_check.t_u_plus_t_v.join(', ')}]</p>
              </div>
            </div>
          </div>

          <div className="card-surface p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Axiom 2: Homogeneity
              </h3>
              <Badge variant={result.linearity_check.homogeneity_verified ? 'success' : 'danger'}>
                <CheckCircle2 className="w-3 h-3" /> {result.linearity_check.homogeneity_verified ? 'Verified' : 'Failed'}
              </Badge>
            </div>
            <FormulaBox
              formula={`T(${result.linearity_check.scalar} · u) = ${result.linearity_check.scalar} · T(u)`}
              description={`Error ||T(cu) - cT(u)|| = ${result.linearity_check.homogeneity_error.toExponential(2)}`}
            />
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono-math">
              <div className="card-muted p-2.5">
                <p style={{ color: 'var(--text-muted)' }}>T(c·u)</p>
                <p style={{ color: 'var(--text-primary)' }}>[{result.linearity_check.t_cu.join(', ')}]</p>
              </div>
              <div className="card-muted p-2.5">
                <p style={{ color: 'var(--text-muted)' }}>c·T(u)</p>
                <p style={{ color: 'var(--text-primary)' }}>[{result.linearity_check.c_t_u.join(', ')}]</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
