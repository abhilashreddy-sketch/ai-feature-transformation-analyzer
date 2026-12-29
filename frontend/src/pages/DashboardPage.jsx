import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  FileDown,
  Grid3X3,
  Layers,
  Sigma,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { AlertBanner, Badge, LoadingState, PageHeader, StatCard } from '../components/UI';

const MODULES = [
  { to: '/datasets', label: 'Dataset Management', desc: 'Upload CSV, detect missing values & clean features', icon: Database },
  { to: '/linear-engine', label: 'Linear Transformation Engine', desc: 'Custom matrices, 2D grids & axiom verification', icon: Grid3X3 },
  { to: '/transformations', label: 'Feature Transformation', desc: 'Standardize, Min-Max, PCA, Polynomial & Custom', icon: Layers },
  { to: '/rank-nullity', label: 'Rank & Nullity Analyzer', desc: 'SVD spectrum, tolerance & theorem verification', icon: Sigma },
  { to: '/null-space', label: 'Null Space Analyzer', desc: 'Orthonormal basis N & residual A·N ≈ 0', icon: Compass },
  { to: '/range', label: 'Range Analyzer', desc: 'Column space basis & output-space dimensions', icon: Activity },
  { to: '/pca', label: 'PCA & Dimensionality Reduction', desc: 'Scree plot, 2D/3D scatter & variance retention', icon: BarChart3 },
  { to: '/visualizations', label: 'Visualization Studio', desc: 'Correlation heatmap & feature distributions', icon: Sparkles },
  { to: '/insights', label: 'AI Insights', desc: 'Data-driven linear algebra interpretations', icon: BookOpen },
  { to: '/reports', label: 'Reports & Documentation', desc: 'Export PDF, CSV, JSON & inspect formulas', icon: FileDown },
];

export default function DashboardPage() {
  const { dataset, samples, history, loading, error, loadSample, uploadCsv } = useDataset();
  const [uploadError, setUploadError] = useState('');
  const [busySample, setBusySample] = useState('');
  const fileRef = useRef(null);
  const navigate = useNavigate();

  const handleSample = async (id) => {
    setBusySample(id);
    setUploadError('');
    try {
      await loadSample(id);
    } catch (e) {
      setUploadError(e.message);
    } finally {
      setBusySample('');
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      await uploadCsv(file);
    } catch (err) {
      setUploadError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const rankInfo = dataset?.rank_summary;

  return (
    <div>
      <PageHeader
        title="Main Dashboard"
        subtitle="Overview of your active dataset matrix, Rank–Nullity metrics, quick-start controls, and analysis modules."
        badge={rankInfo?.theorem_verified ? 'Theorem Verified' : 'Ready'}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleUpload} />
            <button type="button" className="btn-secondary" onClick={() => fileRef.current?.click()}>
              <Upload className="w-4 h-4" /> Upload CSV
            </button>
            <button type="button" className="btn-primary" onClick={() => navigate('/rank-nullity')}>
              Quick-Start Analysis <ArrowRight className="w-4 h-4" />
            </button>
          </>
        }
      />

      {(error || uploadError) && (
        <div className="mb-5">
          <AlertBanner variant="error" title="Dataset Warning">
            {uploadError || error}
          </AlertBanner>
        </div>
      )}

      {loading && !dataset ? (
        <LoadingState message="Connecting to FastAPI numerical engine…" />
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <StatCard
              label="Total Observations (m)"
              value={dataset ? dataset.rows : '—'}
              hint={dataset ? `${dataset.duplicate_rows} duplicate row(s)` : ''}
              icon={Database}
              accent="blue"
            />
            <StatCard
              label="Input Features (n)"
              value={dataset ? dataset.selected_features?.length : '—'}
              hint={dataset ? `${dataset.numeric_columns?.length} numeric column(s)` : ''}
              icon={Layers}
              accent="blue"
            />
            <StatCard
              label="Matrix Rank"
              value={rankInfo ? rankInfo.rank : '—'}
              hint={rankInfo ? (rankInfo.is_full_column_rank ? 'Full column rank' : 'Rank-deficient') : 'Select numeric features'}
              icon={Sigma}
              accent="emerald"
            />
            <StatCard
              label="Matrix Nullity"
              value={rankInfo ? rankInfo.nullity : '—'}
              hint={rankInfo ? `${rankInfo.rank} + ${rankInfo.nullity} = ${rankInfo.cols}` : ''}
              icon={Compass}
              accent={rankInfo && rankInfo.nullity > 0 ? 'amber' : 'emerald'}
            />
          </div>

          {/* Theorem Status Banner */}
          {rankInfo && (
            <div className="mb-6">
              <AlertBanner variant="success" title="Transformation Status: Rank–Nullity Theorem Verified">
                <span className="font-mono-math text-xs sm:text-sm">
                  rank(X) + nullity(X) = {rankInfo.rank} + {rankInfo.nullity} = {rankInfo.cols}
                </span>
                <span className="ml-2 text-xs">
                  (Effective SVD tolerance: {rankInfo.effective_tolerance.toExponential(2)})
                </span>
              </AlertBanner>
            </div>
          )}

          {/* Sample Selector & Recent History */}
          <div className="grid lg:grid-cols-12 gap-5 mb-6">
            <div className="lg:col-span-7 card-surface p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Sample Datasets
                </h2>
                <Link to="/datasets" className="text-xs font-medium" style={{ color: 'var(--accent-blue)' }}>
                  Manage Datasets →
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {samples.map((s) => {
                  const isActive = dataset?.name === s.label;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={busySample === s.id}
                      onClick={() => handleSample(s.id)}
                      className="text-left p-3.5 rounded-lg cursor-pointer transition-all"
                      style={{
                        backgroundColor: isActive ? 'var(--accent-blue-soft)' : 'var(--bg-surface-muted)',
                        border: `1px solid ${isActive ? 'var(--accent-blue)' : 'var(--border-subtle)'}`,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                          {s.label}
                        </span>
                        {isActive && (
                          <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-blue)' }} />
                        )}
                      </div>
                      <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                        {busySample === s.id ? 'Loading dataset…' : s.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 card-surface p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                  <Clock className="w-4 h-4" style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
                  Recent Analysis History
                </h2>
                <Badge>{history.length}</Badge>
              </div>
              {history.length === 0 ? (
                <p className="text-xs py-6 text-center" style={{ color: 'var(--text-muted)' }}>
                  No analysis actions recorded yet. Run any module to populate history.
                </p>
              ) : (
                <ul className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
                  {history.slice(0, 8).map((item) => (
                    <li key={item.id} className="card-muted p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {item.action}
                        </span>
                        <span style={{ color: 'var(--text-muted)' }}>{item.dataset}</span>
                      </div>
                      <p className="mt-0.5 font-mono-math" style={{ color: 'var(--text-secondary)' }}>
                        {item.summary}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* All Modules Grid */}
          <h2 className="text-base font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
            Analysis Modules
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {MODULES.map(({ to, label, desc, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="card-surface p-4 hover:border-blue-500/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center mb-3"
                    style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue)' }}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {label}
                  </p>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                    {desc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
