import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './redux/store';
import { useAppSelector } from './redux/hooks';
import { AppRoutes } from './routes';
import { PWAInstallPrompt } from './components/common/PWAInstallPrompt';
import { AuthGate } from './features/auth/AuthGate';
import { MOCK_API_ENABLED } from '@shared/mock/mockMode';
import { MockModeBanner } from '@shared/mock/MockModeBanner';
import './styles/globals.css';

/** Development-only mock indicator; sits above the phone bottom navigation once someone is signed in. */
const DevMockIndicator: React.FC = () => {
  const signedIn = useAppSelector((s) => s.auth.status === 'authenticated');
  return <MockModeBanner aboveBottomNav={signedIn} />;
};

/**
 * The one JBConX CRM application: every role (Super Admin, Marketing Manager, Team Leader, Pilot) signs in here
 * and gets a role-aware, responsive workspace. It is a web application: the same build runs in desktop, tablet and
 * mobile browsers (no native app; browsers may optionally offer "Add to Home Screen").
 */
export const App: React.FC = () => {
  return (
    <Provider store={store}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthGate>
          <AppRoutes />
        </AuthGate>
        {import.meta.env.DEV && MOCK_API_ENABLED && <DevMockIndicator />}
        <PWAInstallPrompt />
      </BrowserRouter>
    </Provider>
  );
};

export default App;
