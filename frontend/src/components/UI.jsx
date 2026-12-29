import React from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, TriangleAlert } from 'lucide-react';

export function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-6">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {title}
          </h1>
          {badge && <Badge variant="blue">{badge}</Badge>}
        </div>
        {subtitle && (
          <p className="mt-1 text-sm max-w-3xl" style={{ color: 'var(--text-muted)' }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function Badge({ children, variant = 'default' }) {
  const styles = {
    default: { bg: 'var(--bg-surface-muted)', color: 'var(--text-secondary)', border: 'var(--border-subtle)' },
    blue: { bg: 'var(--accent-blue-soft)', color: 'var(--accent-blue)', border: 'rgba(59,130,246,0.35)' },
    success: { bg: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)', border: 'rgba(34,197,94,0.35)' },
    warning: { bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)', border: 'rgba(245,158,11,0.35)' },
    danger: { bg: 'var(--accent-red-soft)', color: 'var(--accent-red)', border: 'rgba(239,68,68,0.35)' },
  }[variant];

  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
      style={{ backgroundColor: styles.bg, color: styles.color, border: `1px solid ${styles.border}` }}
    >
      {children}
    </span>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = 'blue' }) {
  const colorMap = {
    blue: 'var(--accent-blue)',
    emerald: 'var(--accent-emerald)',
    amber: 'var(--accent-amber)',
    red: 'var(--accent-red)',
  };
  const softMap = {
    blue: 'var(--accent-blue-soft)',
    emerald: 'var(--accent-emerald-soft)',
    amber: 'var(--accent-amber-soft)',
    red: 'var(--accent-red-soft)',
  };
  return (
    <div className="card-surface p-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
          {label}
        </p>
        <p
          className="mt-1.5 text-2xl font-semibold font-mono-math truncate"
          style={{ color: 'var(--text-primary)' }}
        >
          {value}
        </p>
        {hint && (
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            {hint}
          </p>
        )}
      </div>
      {Icon && (
        <div
          className="p-2.5 rounded-lg shrink-0"
          style={{ backgroundColor: softMap[accent], color: colorMap[accent] }}
        >
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function FormulaBox({ label, formula, description }) {
  return (
    <div className="card-muted p-4">
      {label && (
        <p className="text-xs uppercase tracking-wider font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
          {label}
        </p>
      )}
      <p className="font-mono-math text-sm sm:text-base font-medium" style={{ color: 'var(--accent-blue)' }}>
        {formula}
      </p>
      {description && (
        <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {description}
        </p>
      )}
    </div>
  );
}

export function AlertBanner({ variant = 'info', title, children }) {
  const config = {
    info: { icon: Info, bg: 'var(--accent-blue-soft)', color: 'var(--accent-blue)', border: 'rgba(59,130,246,0.3)' },
    success: { icon: CheckCircle2, bg: 'var(--accent-emerald-soft)', color: 'var(--accent-emerald)', border: 'rgba(34,197,94,0.3)' },
    warning: { icon: TriangleAlert, bg: 'var(--accent-amber-soft)', color: 'var(--accent-amber)', border: 'rgba(245,158,11,0.3)' },
    error: { icon: AlertCircle, bg: 'var(--accent-red-soft)', color: 'var(--accent-red)', border: 'rgba(239,68,68,0.3)' },
  }[variant];
  const Icon = config.icon;
  return (
    <div
      className="rounded-lg p-3.5 flex items-start gap-3 text-sm"
      style={{ backgroundColor: config.bg, border: `1px solid ${config.border}` }}
    >
      <Icon className="w-4 h-4 mt-0.5 shrink-0" style={{ color: config.color }} aria-hidden="true" />
      <div className="min-w-0">
        {title && (
          <p className="font-medium mb-0.5" style={{ color: 'var(--text-primary)' }}>
            {title}
          </p>
        )}
        <div style={{ color: 'var(--text-secondary)' }}>{children}</div>
      </div>
    </div>
  );
}

export function LoadingState({ message = 'Computing linear algebra results…' }) {
  return (
    <div className="card-surface p-10 flex flex-col items-center justify-center gap-3 text-center">
      <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'var(--accent-blue)' }} aria-hidden="true" />
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
        {message}
      </p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <AlertBanner variant="error" title="Computation Error">
      <p>{message}</p>
      {onRetry && (
        <button type="button" className="btn-secondary mt-3 text-xs" onClick={onRetry}>
          Retry
        </button>
      )}
    </AlertBanner>
  );
}

export function DataTable({ columns, rows, emptyText = 'No data available.', mono = false }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="py-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
        {emptyText}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg" style={{ border: '1px solid var(--border-subtle)' }}>
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr style={{ backgroundColor: 'var(--bg-surface-muted)' }}>
            {columns.map((col) => (
              <th
                key={col}
                className="px-3 py-2.5 font-semibold whitespace-nowrap border-b"
                style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-subtle)' }}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={idx}
              className="border-b last:border-b-0"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              {columns.map((col) => {
                const val = Array.isArray(row) ? row[columns.indexOf(col)] : row[col];
                return (
                  <td
                    key={col}
                    className={`px-3 py-2 whitespace-nowrap ${mono ? 'font-mono-math' : ''}`}
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {val === null || val === undefined ? (
                      <span style={{ color: 'var(--accent-amber)' }}>null</span>
                    ) : typeof val === 'number' ? (
                      Number.isInteger(val) ? val : val.toFixed(4)
                    ) : (
                      String(val)
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
