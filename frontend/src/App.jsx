import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './hooks/useTheme';
import { DatasetProvider } from './hooks/useDataset';
import DashboardLayout from './layouts/DashboardLayout';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import DatasetManagementPage from './pages/DatasetManagementPage';
import LinearEnginePage from './pages/LinearEnginePage';
import FeatureTransformPage from './pages/FeatureTransformPage';
import RankNullityPage from './pages/RankNullityPage';
import NullSpacePage from './pages/NullSpacePage';
import RangePage from './pages/RangePage';
import PCAPage from './pages/PCAPage';
import VisualizationStudioPage from './pages/VisualizationStudioPage';
import AIInsightsPage from './pages/AIInsightsPage';
import ReportsDocsPage from './pages/ReportsDocsPage';

export default function App() {
  return (
    <ThemeProvider>
      <DatasetProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/datasets" element={<DatasetManagementPage />} />
              <Route path="/linear-engine" element={<LinearEnginePage />} />
              <Route path="/transformations" element={<FeatureTransformPage />} />
              <Route path="/rank-nullity" element={<RankNullityPage />} />
              <Route path="/null-space" element={<NullSpacePage />} />
              <Route path="/range" element={<RangePage />} />
              <Route path="/pca" element={<PCAPage />} />
              <Route path="/visualizations" element={<VisualizationStudioPage />} />
              <Route path="/insights" element={<AIInsightsPage />} />
              <Route path="/reports" element={<ReportsDocsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </DatasetProvider>
    </ThemeProvider>
  );
}
