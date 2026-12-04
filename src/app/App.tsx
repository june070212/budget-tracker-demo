import { useEffect, useState } from 'react';
import { onDataReset } from '../services/data';
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router-dom';
import { initializeLocalData, type InitializationFailure } from '../services/initialize';
import type { Settings } from '../domain/models';
import { Loading, ErrorPanel } from '../shared/Feedback';
import { SetupPage } from '../shared/SetupPage';
import { AppLayout } from '../shared/AppLayout';
import { TransactionsPage } from '../features/transactions/TransactionsPage';
import { BudgetsPage } from '../features/budgets/BudgetsPage';
import { SummaryPage, ReportsPage } from '../features/reports/SummaryPage';
import { SettingsPage } from '../features/settings/SettingsPage';

function LaterRoute({ title }: { title: string }) {
  const location = useLocation();
  return (
    <section className="empty-overview" aria-labelledby="page-title">
      <p className="eyebrow">Budget Tracker</p>
      <h1 id="page-title">{title}</h1>
      <p className="page-lede">This part of your budget tracker will be added in a later update.</p>
      <p className="route-note">Your records remain stored only in this browser profile.</p>
      <a className="text-button" href="/">
        Back to overview
      </a>
      <span className="sr-only">Current route: {location.pathname}</span>
    </section>
  );
}

function MissingRoute() {
  return <LaterRoute title="Page not found" />;
}

function makeRouter(settings: Settings | undefined, complete: () => void) {
  return createBrowserRouter([
    {
      path: '/setup',
      element: settings ? <Navigate to="/" replace /> : <SetupPage onCompleted={complete} />,
    },
    {
      element: settings ? <AppLayout /> : <Navigate to="/setup" replace />,
      children: [
        { path: '/', element: <SummaryPage /> },
        { path: '/summary', element: <Navigate to="/" replace /> },
        { path: '/transactions', element: <TransactionsPage /> },
        { path: '/budgets', element: <BudgetsPage /> },
        { path: '/reports', element: <ReportsPage /> },
        { path: '/settings', element: <SettingsPage /> },
        { path: '*', element: <MissingRoute /> },
      ],
    },
  ]);
}

export function App() {
  const [settings, setSettings] = useState<Settings>();
  const [failure, setFailure] = useState<InitializationFailure>();
  const [ready, setReady] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => onDataReset(() => window.location.reload()), []);

  useEffect(() => {
    let active = true;
    setReady(false);
    void initializeLocalData().then((result) => {
      if (!active) return;
      setFailure(result.failure);
      setSettings(result.settings);
      setReady(!result.failure);
    });
    return () => {
      active = false;
    };
  }, [attempt]);

  if (!ready) {
    if (failure === 'bigint')
      return (
        <main className="fatal-screen">
          <ErrorPanel title="This browser can’t handle exact money amounts">
            Budget Tracker needs BigInt support to store and calculate money without rounding.
            Update your browser to continue.
          </ErrorPanel>
        </main>
      );
    if (failure === 'storage')
      return (
        <main className="fatal-screen">
          <ErrorPanel
            title="Browser storage isn’t available"
            onRetry={() => setAttempt((value) => value + 1)}
          >
            Nothing has been saved. Allow this site to use browser storage, then try again.
          </ErrorPanel>
        </main>
      );
    return <Loading />;
  }
  return (
    <RouterProvider
      router={makeRouter(settings, () => {
        void initializeLocalData().then((result) => setSettings(result.settings));
      })}
    />
  );
}
