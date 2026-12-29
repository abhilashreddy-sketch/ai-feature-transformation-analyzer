import React, { useRef, useState } from 'react';
import { Check, Database, RotateCcw, Sparkles, Upload } from 'lucide-react';
import { useDataset } from '../hooks/useDataset';
import { AlertBanner, Badge, DataTable, LoadingState, PageHeader, StatCard } from '../components/UI';

export default function DatasetManagementPage() {
  const { dataset, samples, loading, loadSample, uploadCsv, updateSelection, clean } = useDataset();
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [missingStrategy, setMissingStrategy] = useState('median');
  const [dropDuplicates, setDropDuplicates] = useState(true);
  const [dropConstants, setDropConstants] = useState(true);
  const fileRef = useRef(null);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setStatus({ variant: 'error', text: 'Only CSV (.csv) files are allowed.' });
      e.target.value = '';
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const res = await uploadCsv(file);
      setStatus({ variant: 'success', text: `Uploaded "${res.name}" (${res.rows} rows × ${res.columns} columns).` });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message });
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleSample = async (id) => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await loadSample(id);
      setStatus({ variant: 'success', text: `Loaded sample dataset "${res.name}".` });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const handleTargetChange = async (target) => {
    setBusy(true);
    setStatus(null);
    try {
      await updateSelection({ target_column: target });
      setStatus({ variant: 'info', text: `Target column updated to "${target || 'None'}".` });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const toggleFeature = async (col) => {
    if (!dataset) return;
    const current = dataset.selected_features || [];
    const next = current.includes(col) ? current.filter((c) => c !== col) : [...current, col];
    if (next.length === 0) {
      setStatus({ variant: 'warning', text: 'Keep at least one numeric feature selected.' });
      return;
    }
    try {
      await updateSelection({ selected_features: next });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message });
    }
  };

  const handleClean = async (reset = false) => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await clean({
        drop_duplicates: dropDuplicates,
        missing_strategy: missingStrategy,
        drop_constant_columns: dropConstants,
        reset_original: reset,
      });
      setStatus({
        variant: 'success',
        text: (res.applied_actions || ['Cleaning complete.']).join(' '),
      });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  if (loading && !dataset) return <LoadingState message="Loading dataset metadata…" />;

  const missingEntries = Object.entries(dataset?.missing_counts || {}).filter(([, c]) => c > 0);

  return (
    <div>
      <PageHeader
        title="Dataset Management"
        subtitle="Upload CSV files, inspect data quality, select numeric features and target column, and apply cleaning operations."
        badge={dataset?.source === 'upload' ? 'Uploaded CSV' : 'Sample Dataset'}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={handleUpload} />
            <button type="button" className="btn-primary" disabled={busy} onClick={() => fileRef.current?.click()}>
              <Upload className="w-4 h-4" /> Upload CSV File
            </button>
          </>
        }
      />

      {status && (
        <div className="mb-5">
          <AlertBanner variant={status.variant}>{status.text}</AlertBanner>
        </div>
      )}

      {/* Sample Dataset Selector */}
      <div className="card-surface p-5 mb-6">
        <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
          Built-in Academic Datasets
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {samples.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={busy}
              onClick={() => handleSample(s.id)}
              className="p-3 rounded-lg text-left cursor-pointer transition-colors"
              style={{
                backgroundColor: dataset?.name === s.label ? 'var(--accent-blue-soft)' : 'var(--bg-surface-muted)',
                border: `1px solid ${dataset?.name === s.label ? 'var(--accent-blue)' : 'var(--border-subtle)'}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {s.label}
                </span>
                {dataset?.name === s.label && <Check className="w-3.5 h-3.5" style={{ color: 'var(--accent-blue)' }} />}
              </div>
              <p className="text-[11px] mt-1 line-clamp-2" style={{ color: 'var(--text-muted)' }}>
                {s.description}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      {dataset && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label="Rows" value={dataset.rows} icon={Database} accent="blue" />
            <StatCard
              label="Columns"
              value={dataset.columns}
              hint={`${dataset.numeric_columns.length} numeric · ${dataset.categorical_columns.length} categorical`}
              accent="blue"
            />
            <StatCard
              label="Missing Values"
              value={dataset.total_missing}
              hint={missingEntries.length ? `${missingEntries.length} column(s) affected` : 'No missing cells'}
              accent={dataset.total_missing > 0 ? 'amber' : 'emerald'}
            />
            <StatCard
              label="Duplicate Rows"
              value={dataset.duplicate_rows}
              hint={dataset.duplicate_rows > 0 ? 'Recommended to drop' : 'All rows unique'}
              accent={dataset.duplicate_rows > 0 ? 'amber' : 'emerald'}
            />
          </div>

          {/* Feature Selection + Cleaning */}
          <div className="grid lg:grid-cols-12 gap-5 mb-6">
            <div className="lg:col-span-7 card-surface p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Target & Feature Selection
                </h2>
                <div className="flex items-center gap-2">
                  <label htmlFor="target-col" className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Target Column:
                  </label>
                  <select
                    id="target-col"
                    className="input-field text-xs py-1.5"
                    value={dataset.target_column || 'None'}
                    onChange={(e) => handleTargetChange(e.target.value)}
                  >
                    <option value="None">None</option>
                    {dataset.all_columns.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <p className="text-xs mb-2.5" style={{ color: 'var(--text-muted)' }}>
                Click numeric feature columns to include or exclude them from the feature matrix X ({dataset.selected_features.length} selected):
              </p>
              <div className="flex flex-wrap gap-2 max-h-44 overflow-y-auto pr-1">
                {dataset.numeric_columns
                  .filter((c) => c !== dataset.target_column)
                  .map((col) => {
                    const selected = dataset.selected_features.includes(col);
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => toggleFeature(col)}
                        className="px-2.5 py-1 rounded-md text-xs font-mono-math cursor-pointer transition-colors"
                        style={{
                          backgroundColor: selected ? 'var(--accent-blue-soft)' : 'var(--bg-surface-muted)',
                          color: selected ? 'var(--accent-blue)' : 'var(--text-muted)',
                          border: `1px solid ${selected ? 'var(--accent-blue)' : 'var(--border-subtle)'}`,
                        }}
                      >
                        {col}
                      </button>
                    );
                  })}
              </div>

              {dataset.categorical_columns.length > 0 && (
                <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                  <p className="text-xs mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Detected Categorical Columns:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {dataset.categorical_columns.map((c) => (
                      <Badge key={c} variant="warning">
                        {c}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 card-surface p-5">
              <h2 className="text-base font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                <Sparkles className="w-4 h-4" style={{ color: 'var(--accent-blue)' }} aria-hidden="true" />
                Dataset Cleaning Options
              </h2>

              <div className="space-y-3 text-sm">
                <div>
                  <label htmlFor="missing-strategy" className="block text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    Missing Value Strategy
                  </label>
                  <select
                    id="missing-strategy"
                    className="input-field w-full"
                    value={missingStrategy}
                    onChange={(e) => setMissingStrategy(e.target.value)}
                  >
                    <option value="median">Impute with median (recommended)</option>
                    <option value="mean">Impute with mean</option>
                    <option value="zero">Impute with zero</option>
                    <option value="drop_rows">Drop rows with missing values</option>
                    <option value="none">Leave unchanged</option>
                  </select>
                </div>

                <label className="flex items-center gap-2.5 text-xs cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={dropDuplicates}
                    onChange={(e) => setDropDuplicates(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Remove duplicate rows ({dataset.duplicate_rows} detected)
                </label>

                <label className="flex items-center gap-2.5 text-xs cursor-pointer" style={{ color: 'var(--text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={dropConstants}
                    onChange={(e) => setDropConstants(e.target.checked)}
                    className="accent-blue-600"
                  />
                  Drop constant (zero-variance) columns
                </label>

                <div className="flex gap-2 pt-2">
                  <button type="button" className="btn-primary flex-1" disabled={busy} onClick={() => handleClean(false)}>
                    Apply Cleaning
                  </button>
                  <button type="button" className="btn-secondary" disabled={busy} onClick={() => handleClean(true)} title="Restore original dataset">
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Preview Table */}
          <div className="card-surface p-5 mb-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Dataset Preview (First 12 Rows)
              </h2>
              <Badge>{dataset.all_columns.length} columns</Badge>
            </div>
            <DataTable columns={dataset.all_columns} rows={dataset.preview} />
          </div>

          {/* Summary Stats */}
          {dataset.numeric_stats?.length > 0 && (
            <div className="card-surface p-5">
              <h2 className="text-base font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
                Numeric Column Statistics
              </h2>
              <DataTable
                columns={['column', 'count', 'missing', 'mean', 'std', 'min', 'median', 'max']}
                rows={dataset.numeric_stats}
                mono
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
