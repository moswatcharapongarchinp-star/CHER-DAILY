import React from 'react';
import { AgeCareGuideModal } from './components/AgeCareGuideModal';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FussyAnalysisModal } from './components/FussyAnalysisModal';
import { QuickLogModal } from './components/QuickLogModal';
import { RoleSetupModal } from './components/RoleSetupModal';
import { BabyProvider, useBaby } from './context/BabyContext';
import { ActivityLogsView } from './views/ActivityLogsView';
import { AppointmentDetailsView } from './views/AppointmentDetailsView';
import { DashboardView } from './views/DashboardView';
import { InsightsView } from './views/InsightsView';
import { ScheduleView } from './views/ScheduleView';
import { SettingsView } from './views/SettingsView';

function MainRouter() {
  const { activeTab } = useBaby();

  switch (activeTab) {
    case 'dashboard':
      return <DashboardView />;
    case 'activity-logs':
      return <ActivityLogsView />;
    case 'insights':
      return <InsightsView />;
    case 'schedule':
      return <ScheduleView />;
    case 'appointment-details':
      return <AppointmentDetailsView />;
    case 'settings':
      return <SettingsView />;
    default:
      return <DashboardView />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <BabyProvider>
        <AppShell>
          <MainRouter />
        </AppShell>
        <QuickLogModal />
        <FussyAnalysisModal />
        <AgeCareGuideModal />
        <RoleSetupModal />
      </BabyProvider>
    </ErrorBoundary>
  );
}
