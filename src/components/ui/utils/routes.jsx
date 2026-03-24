import React from "react";
import { BrowserRouter, Routes as RouterRoutes, Route } from "react-router-dom";
import ScrollToTop from "../scrollToTop";
import ErrorBoundary from "../errorBoundary";
import NotFound from "../pages/live-recording-dashboard/notFound";
import LiveRecordingDashboard from "../pages/live-recording-dashboard";
import TranscriptionsPage from "../pages/transcriptions";
import SummariesPage from "../pages/summaries";
import SettingsPage from "../pages/settings";

const Routes = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ScrollToTop />
        <RouterRoutes>
          <Route path="/" element={<LiveRecordingDashboard />} />
          <Route path="/live-recording-dashboard" element={<LiveRecordingDashboard />} />
          <Route path="/transcriptions" element={<TranscriptionsPage />} />
          <Route path="/summaries" element={<SummariesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </RouterRoutes>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default Routes;
