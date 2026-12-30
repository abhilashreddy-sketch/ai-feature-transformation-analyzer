import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  FileDown,
  Grid3X3,
  Home,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sigma,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { useDataset } from '../hooks/useDataset';
import { Badge } from '../components/UI';
import ErrorBoundary from '../components/ErrorBoundary';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/datasets', label: 'Dataset Management', icon: Database },
  { to: '/linear-engine', label: 'Linear Engine', icon: Grid3X3 },
  { to: '/transformations', label: 'Feature Transform', icon: Layers },
  { to: '/rank-nullity', label: 'Rank & Nullity', icon: Sigma },
  { to: '/null-space', label: 'Null Space', icon: Compass },
  { to: '/range', label: 'Range Analyzer', icon: Activity },
  { to: '/pca', label: 'PCA & Reduction', icon: BarChart3 },
  { to: '/visualizations', label: 'Visualization Studio', icon: Sparkles },
  { to: '/insights', label: 'AI Insights', icon: BookOpen },
  { to: '/reports', label: 'Reports & Docs', icon: FileDown },
];

export default function DashboardLayout() {
  const { isDark, toggleTheme } = useTheme();
  const { dataset, backendStatus } = useDataset();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const SidebarContent = ({ mobile = false }) => (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div
        className="flex items-center justify-between px-4 h-16 border-b shrink-0"
        style={{ borderColor: 'rgba(148,163,184,0.14)' }}
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-blue-600 text-white font-mono-math font-bold text-sm">
            Ax
          </div>
          {(!collapsed || mobile) && (
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-100 truncate">Feature Analyzer</p>
              <p className="text-[11px] text-slate-400 truncate">Rank–Nullity Lab</p>
            </div>
          )}
        </button>
        {mobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-md text-slate-400 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Links */}
      <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
        <NavLink
          to="/"
          end
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-blue-600/20 text-blue-400 font-medium'
                : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
            }`
          }
        >
          <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
          {(!collapsed || mobile) && <span className="truncate">Landing Page</span>}
        </NavLink>

        <div className="pt-2 pb-1 px-3">
          {(!collapsed || mobile) && (
            <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
              Analytics Modules
            </p>
          )}
        </div>

        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setMobileOpen(false)}
            title={collapsed && !mobile ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-blue-600/20 text-blue-400 font-medium border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            {(!collapsed || mobile) && <span className="truncate">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Collapse toggle (desktop) */}
      {!mobile && (
        <div
          className="p-3 border-t shrink-0"
          style={{ borderColor: 'rgba(148,163,184,0.14)' }}
        >
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 cursor-pointer"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-app)' }}>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col fixed top-0 left-0 bottom-0 z-30 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
        style={{ backgroundColor: 'var(--bg-sidebar)', borderRight: '1px solid rgba(148,163,184,0.12)' }}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative w-64 max-w-[80vw] h-full z-10"
            style={{ backgroundColor: 'var(--bg-sidebar)' }}
          >
            <SidebarContent mobile />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${collapsed ? 'lg:pl-[72px]' : 'lg:pl-64'}`}>
        {/* Top Navbar */}
        <header
          className="sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b backdrop-blur-md"
          style={{
            backgroundColor: isDark ? 'rgba(17,24,39,0.88)' : 'rgba(255,255,255,0.88)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg"
              style={{ color: 'var(--text-primary)', backgroundColor: 'var(--bg-surface-muted)' }}
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-medium hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                Active Dataset:
              </span>
              <Badge variant="blue">
                <Database className="w-3 h-3" aria-hidden="true" />
                <span className="truncate max-w-[160px] sm:max-w-[260px]">
                  {dataset ? dataset.name : 'Loading…'}
                </span>
              </Badge>
              {dataset && (
                <span className="hidden md:inline font-mono-math text-xs" style={{ color: 'var(--text-muted)' }}>
                  {dataset.rows} × {dataset.selected_features?.length || 0}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Badge variant={backendStatus === 'online' ? 'success' : backendStatus === 'offline' ? 'danger' : 'default'}>
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{
                  backgroundColor:
                    backendStatus === 'online'
                      ? 'var(--accent-emerald)'
                      : backendStatus === 'offline'
                      ? 'var(--accent-red)'
                      : 'var(--text-muted)',
                }}
              />
              {backendStatus === 'online' ? 'API Connected' : backendStatus === 'offline' ? 'API Offline' : 'Connecting…'}
            </Badge>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg cursor-pointer transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface-muted)',
                color: 'var(--text-primary)',
                border: '1px solid var(--border-subtle)',
              }}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light Theme' : 'Dark Theme'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Page outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <ErrorBoundary>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
