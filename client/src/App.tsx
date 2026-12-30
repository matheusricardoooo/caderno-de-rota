import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/AppShell';
import { ExplorePage } from './pages/ExplorePage';
import { TripsPage } from './pages/TripsPage';
import { PlannerPage } from './pages/PlannerPage';
import { JournalPage } from './pages/JournalPage';
import { DashboardPage } from './pages/DashboardPage';
import { SettingsPage } from './pages/SettingsPage';

function ActiveScreen() {
  const { activeTab } = useApp();

  switch (activeTab) {
    case 'explorar':
      return <ExplorePage />;
    case 'roteiros':
      return <TripsPage />;
    case 'planejar':
      return <PlannerPage />;
    case 'diario':
      return <JournalPage />;
    case 'painel':
      return <DashboardPage />;
    case 'configuracoes':
      return <SettingsPage />;
    default:
      return <ExplorePage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <AppShell>
        <ActiveScreen />
      </AppShell>
    </AppProvider>
  );
}
