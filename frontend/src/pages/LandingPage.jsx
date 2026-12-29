import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  FileDown,
  Grid3X3,
  Layers,
  Moon,
  Sigma,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

const FEATURES = [
  {
    icon: Sigma,
    title: 'Rank–Nullity Verification',
    desc: 'Numerically verify rank(A) + nullity(A) = n using SVD and column-pivoted QR with configurable tolerance.',
    to: '/rank-nullity',
  },
  {
    icon: Grid3X3,
    title: 'Interactive Linear Engine',
    desc: 'Apply 2D/nD matrices, check T(u+v) = T(u)+T(v) and T(cu) = cT(u), and visualize warped coordinate grids.',
    to: '/linear-engine',
  },
  {
    icon: Layers,
    title: 'Feature Transformations',
    desc: 'Compare affine preprocessing (Standardization, Min-Max), linear PCA, custom projections, and nonlinear polynomials.',
    to: '/transformations',
  },
  {
    icon: Compass,
    title: 'Null Space & Range',
    desc: 'Compute orthonormal bases via SVD, inspect A·N ≈ 0 residuals, and understand column-space geometry.',
    to: '/null-space',
  },
  {
    icon: BarChart3,
    title: 'PCA & Scree Analysis',
    desc: 'Interactive explained variance ratios, cumulative curves, loadings, and 2D/3D Plotly scatter projections.',
    to: '/pca',
  },
  {
    icon: FileDown,
    title: 'Reports & AI Insights',
    desc: 'Generate data-driven explanations and export PDF reports, transformed CSVs, and structured JSON metrics.',
    to: '/reports',
  },
];

const CONCEPTS = [
  { label: 'Linear Map', formula: 'T(x) = Ax' },
  { label: 'Null Space', formula: 'Null(A) = {x : Ax = 0}' },
  { label: 'Column Space', formula: 'Range(A) = {Ax : x ∈ ℝⁿ}' },
  { label: 'Rank–Nullity', formula: 'rank(A) + nullity(A) = n' },
  { label: 'SVD Decomposition', formula: 'A = U Σ Vᵀ' },
  { label: 'PCA Projection', formula: 'Z = X_centered W' },
];

const TECH_STACK = [
  'React 18 + Vite',
  'Tailwind CSS',
  'Plotly.js',
  'FastAPI',
  'NumPy & SciPy',
  'Pandas',
  'Scikit-learn',
  'FPDF2 Reports',
];

function AnimatedMatrix() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => (t + 1) % 4), 2200);
    return () => clearInterval(id);
  }, []);

  const presets = [
    {
      name: 'Rotation (45°)',
      values: ['0.71', '-0.71', '0.00', '0.71', '0.71', '0.00', '0.00', '0.00', '1.00'],
      det: '1.00',
      rank: 3,
      nullity: 0,
    },
    {
      name: 'Rank-2 Projection',
      values: ['1.00', '0.00', '0.00', '0.00', '1.00', '0.00', '0.00', '0.00', '0.00'],
      det: '0.00',
      rank: 2,
      nullity: 1,
    },
    {
      name: 'Horizontal Shear',
      values: ['1.00', '0.80', '0.00', '0.00', '1.00', '0.00', '0.00', '0.00', '1.00'],
      det: '1.00',
      rank: 3,
      nullity: 0,
    },
    {
      name: 'Anisotropic Scale',
      values: ['2.00', '0.00', '0.00', '0.00', '0.50', '0.00', '0.00', '0.00', '1.50'],
      det: '1.50',
      rank: 3,
      nullity: 0,
    },
  ];

  const active = presets[tick];

  return (
    <div className="card-surface p-6 relative overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <span className="font-mono-math text-xs uppercase tracking-wider" style={{ color: 'var(--accent-blue)' }}>
          Live Matrix Operator
        </span>
        <span className="text-xs font-medium px-2.5 py-0.5 rounded-full card-muted" style={{ color: 'var(--text-secondary)' }}>
          {active.name}
        </span>
      </div>

      <div className="flex items-center justify-center gap-3 my-6">
        <span className="font-mono-math text-lg font-medium" style={{ color: 'var(--text-muted)' }}>
          A =
        </span>
        <div
          className="grid grid-cols-3 gap-2.5 p-3 rounded-xl font-mono-math text-sm sm:text-base transition-all duration-500"
          style={{
            backgroundColor: 'var(--bg-surface-muted)',
            borderLeft: '2px solid var(--accent-blue)',
            borderRight: '2px solid var(--accent-blue)',
          }}
        >
          {active.values.map((val, idx) => (
            <div
              key={idx}
              className="w-16 h-12 rounded-lg flex items-center justify-center font-medium transition-all duration-500"
              style={{
                backgroundColor: val === '0.00' ? 'transparent' : 'var(--accent-blue-soft)',
                color: val === '0.00' ? 'var(--text-muted)' : 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
            >
              {val}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>rank(A)</p>
          <p className="font-mono-math text-base font-semibold" style={{ color: 'var(--accent-emerald)' }}>
            {active.rank}
          </p>
        </div>
        <div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>nullity(A)</p>
          <p className="font-mono-math text-base font-semibold" style={{ color: 'var(--accent-amber)' }}>
            {active.nullity}
          </p>
        </div>
        <div>
          <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>det(A)</p>
          <p className="font-mono-math text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            {active.det}
          </p>
        </div>
      </div>

      <p className="mt-4 text-center font-mono-math text-xs" style={{ color: 'var(--text-secondary)' }}>
        {active.rank} + {active.nullity} = 3 &nbsp;✓ Rank–Nullity Verified
      </p>
    </div>
  );
}

export default function LandingPage() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-app)' }}>
      {/* Top Navbar */}
      <header
        className="sticky top-0 z-20 border-b backdrop-blur-md"
        style={{
          backgroundColor: isDark ? 'rgba(11,17,32,0.85)' : 'rgba(255,255,255,0.88)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-mono-math font-bold text-sm">
              Ax
            </div>
            <span className="font-semibold text-sm sm:text-base" style={{ color: 'var(--text-primary)' }}>
              AI Feature Transformation Analyzer
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <nav className="hidden md:flex items-center gap-5 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <a href="#features" className="hover:opacity-80">Features</a>
              <a href="#concepts" className="hover:opacity-80">Concepts</a>
              <Link to="/reports" className="hover:opacity-80">Documentation</Link>
            </nav>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link to="/dashboard" className="btn-primary text-xs sm:text-sm">
              Open App <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-5"
            style={{
              backgroundColor: 'var(--accent-blue-soft)',
              color: 'var(--accent-blue)',
              border: '1px solid rgba(59,130,246,0.3)',
            }}
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Module 4: Linear Transformations & Rank–Nullity
          </div>
          <h1
            className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            AI Feature Transformation Analyzer
          </h1>
          <p className="mt-4 text-base sm:text-lg leading-relaxed max-w-2xl" style={{ color: 'var(--text-secondary)' }}>
            Bridge theoretical linear algebra with modern machine learning feature engineering. Upload any dataset,
            inspect matrix rank, null space, and range via SVD, verify the Rank–Nullity Theorem live, and explore PCA
            projections through interactive visualizations.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/dashboard" className="btn-primary px-6 py-3 text-sm font-semibold">
              Start Analyzing <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/datasets" className="btn-secondary px-5 py-3 text-sm">
              <Database className="w-4 h-4" /> Upload Dataset
            </Link>
            <Link to="/linear-engine" className="btn-secondary px-5 py-3 text-sm">
              <Grid3X3 className="w-4 h-4" /> Try Matrix Lab
            </Link>
          </div>
        </div>
        <div className="lg:col-span-5">
          <AnimatedMatrix />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Analytical Modules
          </h2>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Every computation runs on a live Python FastAPI backend powered by NumPy, SciPy, and Scikit-learn.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, desc, to }) => (
            <Link
              key={title}
              to={to}
              className="card-surface p-5 flex flex-col justify-between transition-all hover:border-blue-500/60 group"
            >
              <div>
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                  style={{ backgroundColor: 'var(--accent-blue-soft)', color: 'var(--accent-blue)' }}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="text-base font-semibold mb-1.5" style={{ color: 'var(--text-primary)' }}>
                  {title}
                </h3>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {desc}
                </p>
              </div>
              <span
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium group-hover:translate-x-0.5 transition-transform"
                style={{ color: 'var(--accent-blue)' }}
              >
                Explore module <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Math Concepts */}
      <section id="concepts" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="text-2xl font-semibold mb-6" style={{ color: 'var(--text-primary)' }}>
          Mathematical Concepts Covered
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CONCEPTS.map((c) => (
            <div key={c.label} className="card-muted p-4">
              <p className="text-xs uppercase tracking-wider font-medium" style={{ color: 'var(--text-muted)' }}>
                {c.label}
              </p>
              <p className="mt-2 font-mono-math text-sm sm:text-base font-semibold" style={{ color: 'var(--accent-blue)' }}>
                {c.formula}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Tech Stack */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="card-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
              Built with Production Technologies
            </h3>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Modular React frontend + FastAPI numerical computing backend + automated pytest suite.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {TECH_STACK.map((t) => (
              <span
                key={t}
                className="px-3 py-1 rounded-full text-xs font-medium card-muted"
                style={{ color: 'var(--text-secondary)' }}
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        className="mt-auto border-t py-6"
        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p>AI Feature Transformation Analyzer — Advanced Academic Project (Linear Transformations & Rank–Nullity)</p>
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="hover:underline">Dashboard</Link>
            <Link to="/insights" className="hover:underline flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5" /> Insights
            </Link>
            <Link to="/reports" className="hover:underline flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" /> Documentation
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
