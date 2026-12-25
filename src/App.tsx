import { useEffect, useMemo, useState } from 'react';
import {
  Bluetooth,
  Compass,
  LayoutDashboard,
  Lightbulb,
  Lock,
  LogOut,
  Moon,
  Music,
  Palette,
  PanelLeft,
  Plane,
  SlidersHorizontal,
  Sun,
  User,
  Wifi,
} from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Button, IconButton, Modal, StatusPill, TextField } from './components/ui';
import { A429Page } from './pages/A429Page';
import { BluetoothPage, CabinPage, LandingPage, MusicPage } from './pages/CockpitPages';
import { DesignSystemPage } from './pages/DesignSystemPage';
import { NetworkPage } from './pages/NetworkPage';
import { PassengerPage } from './pages/PassengerPage';
import { SettingsPage } from './pages/SettingsPage';
import { NavTab, tabFromHash, useDashboardStore } from './store/useDashboardStore';

const NAV_GROUPS: {
  label: string;
  items: { id: NavTab; label: string; icon: React.ReactNode }[];
}[] = [
  {
    label: 'Flight',
    items: [
      { id: 'landing', label: 'Overview', icon: <LayoutDashboard className="h-[18px] w-[18px]" /> },
      { id: 'a429', label: 'A429 PFD', icon: <Compass className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    label: 'Cabin',
    items: [
      { id: 'cabin', label: 'Lights & Climate', icon: <Lightbulb className="h-[18px] w-[18px]" /> },
      { id: 'music', label: 'Music', icon: <Music className="h-[18px] w-[18px]" /> },
      { id: 'bluetooth', label: 'Bluetooth', icon: <Bluetooth className="h-[18px] w-[18px]" /> },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'network', label: 'Network', icon: <Wifi className="h-[18px] w-[18px]" /> },
      { id: 'settings', label: 'UCI & MQTT', icon: <SlidersHorizontal className="h-[18px] w-[18px]" /> },
      { id: 'design-system', label: 'Design System', icon: <Palette className="h-[18px] w-[18px]" /> },
    ],
  },
];

const PUBLIC_TABS = new Set<NavTab>(['landing', 'a429', 'passenger', 'design-system']);

const PAGE_TITLES: Record<NavTab, string> = {
  landing: 'Overview Dashboard',
  a429: 'A429 PFD',
  passenger: 'Private Cabin',
  cabin: 'Cabin Lights & Climate',
  music: 'Cabin Audio',
  bluetooth: 'Bluetooth Devices',
  network: 'OpenWrt Network',
  settings: 'UCI & MQTT Settings',
  'design-system': 'Design System',
};

export function App() {
  const {
    serverUrl,
    refreshHz,
    activeTab,
    setActiveTab,
    sidebarOpen,
    toggleSidebar,
    theme,
    toggleTheme,
    wsConnected,
    pendingUciCount,
    demoMode,
    user,
    toast,
    clearToast,
    login,
    logout,
    connectWs,
  } = useDashboardStore(
    useShallow((s) => ({
      serverUrl: s.serverUrl,
      refreshHz: s.refreshHz,
      activeTab: s.activeTab,
      setActiveTab: s.setActiveTab,
      sidebarOpen: s.sidebarOpen,
      toggleSidebar: s.toggleSidebar,
      theme: s.theme,
      toggleTheme: s.toggleTheme,
      wsConnected: s.wsConnected,
      pendingUciCount: s.pendingUciCount,
      demoMode: s.demoMode,
      user: s.user,
      toast: s.toast,
      clearToast: s.clearToast,
      login: s.login,
      logout: s.logout,
      connectWs: s.connectWs,
    })),
  );

  const [showLogin, setShowLogin] = useState(false);
  const [loginHint, setLoginHint] = useState('');
  const [username, setUsername] = useState('engineer');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => connectWs(), [connectWs]);

  const hostLabel = useMemo(() => {
    if (serverUrl) {
      try {
        return new URL(serverUrl).host;
      } catch {
        return serverUrl.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      }
    }
    if (typeof window !== 'undefined' && window.location.host) {
      return window.location.host;
    }
    return '192.168.1.1';
  }, [serverUrl]);

  const isAuthenticated = Boolean(user);

  useEffect(() => {
    const onHashChange = () => {
      const next = tabFromHash();
      if (!isAuthenticated && !PUBLIC_TABS.has(next)) {
        openLoginModal(`Sign in to access ${PAGE_TITLES[next]}.`);
        setActiveTab('landing');
        return;
      }
      setActiveTab(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isAuthenticated, setActiveTab]);

  const openLoginModal = (hint = '') => {
    setLoginHint(hint);
    setErr('');
    setPassword('');
    setShowLogin(true);
  };

  const handleNavClick = (tab: NavTab) => {
    if (!isAuthenticated && !PUBLIC_TABS.has(tab)) {
      openLoginModal(`Sign in to access ${PAGE_TITLES[tab]}.`);
      return;
    }
    setActiveTab(tab);
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && sidebarOpen) {
      toggleSidebar();
    }
  };

  const handleLogout = () => {
    logout();
    setActiveTab('landing');
  };

  const currentTab: NavTab =
    isAuthenticated || PUBLIC_TABS.has(activeTab) ? activeTab : 'landing';

  const statusText = wsConnected
    ? `${hostLabel} · ${refreshHz}Hz LIVE`
    : demoMode
      ? `DEMO · ${refreshHz}Hz SIM`
      : 'OFFLINE';

  if (currentTab === 'passenger') {
    return (
      <>
        <ErrorBoundary>
          <PassengerPage
            onExitPassenger={() => setActiveTab('landing')}
            onRequireLogin={() => openLoginModal('Sign in to adjust cabin lights and climate.')}
          />
        </ErrorBoundary>

        <Modal
          open={showLogin}
          onClose={() => setShowLogin(false)}
          title="Crew Sign In"
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setSubmitting(true);
              setErr('');
              try {
                await login(username, password);
                setShowLogin(false);
              } catch (ex) {
                setErr(ex instanceof Error ? ex.message : 'Login failed');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {loginHint && <p className="text-xs text-muted">{loginHint}</p>}
            <TextField
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
            <TextField
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {err && <p className="text-xs font-medium text-error">{err}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="subtle" type="button" onClick={() => setShowLogin(false)}>
                Cancel
              </Button>
              <Button variant="primary" type="submit" disabled={submitting}>
                {submitting ? 'Signing in…' : 'Sign In'}
              </Button>
            </div>
          </form>
        </Modal>

        {toast && (
          <div
            role="status"
            onClick={clearToast}
            className={`fixed bottom-5 right-5 z-50 cursor-pointer rounded-full px-4 py-2.5 text-sm font-medium shadow-[var(--ds-shadow-elevated)] ${
              toast.tone === 'error'
                ? 'bg-error-bg text-on-error-bg'
                : 'bg-success-bg text-on-success-bg'
            }`}
          >
            {toast.message}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="relative flex min-h-screen w-full bg-canvas text-on-canvas">
      {/* Mobile/narrow-viewport overlay backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={toggleSidebar}
          className="fixed inset-0 z-30 bg-black/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Google Home Tonal Navigation Drawer (overlay on <lg, in-flow on >=lg) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col justify-between overflow-y-auto overflow-x-hidden bg-sidebar select-none transition-all duration-200 ease-[var(--ds-ease-emphasized)] lg:static lg:shadow-none ${
          sidebarOpen
            ? 'w-60 p-3 shadow-[var(--ds-shadow-elevated)]'
            : 'pointer-events-none w-0 p-0 opacity-0'
        }`}
      >
        <div className="flex flex-col gap-5">
          {/* App Brand */}
          <div className="flex items-center gap-2.5 px-2 pt-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-tint text-on-primary-tint">
              <Plane className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold tracking-tight text-on-sidebar">
                Aircraft OS
              </div>
              <div className="truncate text-[11px] text-muted">Pi 4B · OpenWrt</div>
            </div>
          </div>

          {/* Navigation Groups */}
          <nav aria-label="Primary Navigation" className="flex flex-col gap-5">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="flex flex-col gap-1">
                <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {group.label}
                </span>
                {group.items.map((item) => {
                  const locked = !isAuthenticated && !PUBLIC_TABS.has(item.id);
                  const active = currentTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavClick(item.id)}
                      title={locked ? 'Sign in required' : item.label}
                      className={`flex w-full items-center justify-between rounded-full px-3.5 py-2 text-[13px] transition-all duration-150 active:scale-[0.97] cursor-pointer ${
                        active
                          ? 'bg-primary-tint font-semibold text-on-primary-tint shadow-xs'
                          : locked
                            ? 'font-medium text-muted/65 hover:bg-surface/60'
                            : 'font-medium text-on-sidebar hover:bg-surface/80'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className={active ? 'text-on-primary-tint' : 'text-muted'}>
                          {item.icon}
                        </span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {locked && <Lock className="h-3.5 w-3.5 shrink-0 text-muted/60" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="flex flex-col gap-2 pt-3">
          <div className="flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 shadow-[var(--ds-shadow-card)]">
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                wsConnected
                  ? 'bg-system-green animate-pulse-dot'
                  : demoMode
                    ? 'bg-system-amber'
                    : 'bg-system-red'
              }`}
            />
            <span className="truncate font-mono text-[11px] font-medium tabular-nums text-on-surface">
              {statusText}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Toolbar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <IconButton
              aria-label="Toggle Sidebar"
              aria-expanded={sidebarOpen}
              onClick={toggleSidebar}
            >
              <PanelLeft className="h-4 w-4" />
            </IconButton>
            <h1 className="truncate text-[18px] font-semibold tracking-tight text-on-surface">
              {PAGE_TITLES[currentTab]}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {pendingUciCount > 0 && (
              <StatusPill tone="warning" pulse>
                {pendingUciCount === 1 ? 'Syncing UCI' : `Syncing ${pendingUciCount} UCI`}
              </StatusPill>
            )}
            {!sidebarOpen && (
              <StatusPill
                tone={wsConnected ? 'success' : demoMode ? 'warning' : 'error'}
                pulse={wsConnected}
                className="hidden sm:inline-flex"
              >
                {wsConnected ? `${hostLabel}` : demoMode ? 'Demo Sim' : 'Offline'}
              </StatusPill>
            )}
            <IconButton aria-label="Toggle Theme" onClick={toggleTheme} title="Toggle Light/Dark">
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </IconButton>
            <Button variant="subtle" size="sm" onClick={() => setActiveTab('passenger')}>
              <Plane className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Passenger</span>
            </Button>
            {user ? (
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                <User className="h-3.5 w-3.5 text-muted" />
                <span className="hidden sm:inline">{user.username}</span>
                <LogOut className="h-3.5 w-3.5 text-muted" />
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => openLoginModal()}>
                <User className="h-3.5 w-3.5" />
                Crew Sign In
              </Button>
            )}
          </div>
        </header>

        {/* Active Page with ErrorBoundary & smooth enter transition */}
        <main key={currentTab} className="animate-page-enter flex-1 overflow-y-auto px-4 pb-8 pt-1 sm:px-6">
          <ErrorBoundary resetKey={currentTab}>
            {currentTab === 'landing' && (
              <LandingPage
                readOnly={!isAuthenticated}
                onRequireLogin={() => openLoginModal('Sign in to control cabin systems & avionics.')}
              />
            )}
            {currentTab === 'a429' && (
              <A429Page
                readOnly={!isAuthenticated}
                onRequireLogin={() => openLoginModal('Sign in to control the ARINC 429 simulator.')}
              />
            )}
            {currentTab === 'cabin' && <CabinPage />}
            {currentTab === 'music' && <MusicPage />}
            {currentTab === 'bluetooth' && <BluetoothPage />}
            {currentTab === 'network' && <NetworkPage />}
            {currentTab === 'settings' && <SettingsPage />}
            {currentTab === 'design-system' && <DesignSystemPage />}
          </ErrorBoundary>
        </main>
      </div>

      {/* Login Modal */}
      <Modal
        open={showLogin}
        title="Crew Sign In"
        onClose={() => {
          if (!submitting) setShowLogin(false);
        }}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (submitting) return;
            setErr('');
            setSubmitting(true);
            try {
              await login(username.trim(), password);
              setShowLogin(false);
              setLoginHint('');
              setPassword('');
            } catch (ex) {
              setErr(ex instanceof Error ? ex.message : 'Login failed');
            } finally {
              setSubmitting(false);
            }
          }}
          className="space-y-3"
        >
          {loginHint && (
            <p className="rounded-[12px] bg-primary-tint/70 px-3 py-2 text-xs font-medium text-on-primary-tint">
              {loginHint}
            </p>
          )}
          <TextField
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            autoComplete="username"
            disabled={submitting}
            className="w-full"
          />
          <TextField
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            disabled={submitting}
            className="w-full"
          />
          {err && <p className="text-xs text-on-error-bg">{err}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="subtle"
              size="sm"
              disabled={submitting}
              onClick={() => setShowLogin(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Global Toast Notification */}
      {toast && (
        <div
          key={toast.id}
          role="status"
          onClick={clearToast}
          className={`animate-card-enter fixed bottom-5 right-5 z-50 cursor-pointer rounded-full px-5 py-2.5 text-xs font-semibold shadow-[var(--ds-shadow-elevated)] ${
            toast.tone === 'error'
              ? 'bg-error-bg text-on-error-bg'
              : 'bg-success-bg text-on-success-bg'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
