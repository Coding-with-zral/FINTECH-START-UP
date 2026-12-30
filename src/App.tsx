import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  ArrowLeftRight,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  FlaskConical,
  HeartHandshake,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  createChamaWorkspace,
  ensureUserProfile,
  joinChamaByCode,
  listUserChamas,
  loadChamaWorkspace,
} from './lib/chamaDb';
import {
  ChamaWorkspaceData,
  CurrencyCode,
  UserChamaMembership,
  WorkspaceTab,
} from './types';
import { LandingView } from './views/LandingView';
import { ChamaHubView } from './views/ChamaHubView';
import { OverviewPanel } from './views/workspace/OverviewPanel';
import { ChamaModulesPanel } from './views/workspace/ChamaModulesPanel';
import { LiteracyAndResearchPanel } from './views/workspace/LiteracyAndResearchPanel';

const WORKSPACE_NAV: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'contributions', label: 'Contributions', icon: Wallet },
  { id: 'merry-go-round', label: 'Merry-Go-Round', icon: ArrowLeftRight },
  { id: 'loans', label: 'Loans & Risk', icon: Landmark },
  { id: 'welfare', label: 'Social Welfare', icon: HeartHandshake },
  { id: 'meetings', label: 'Meetings', icon: CalendarDays },
  { id: 'literacy', label: 'Financial Literacy', icon: BookOpen },
  { id: 'research', label: 'Microfinance R&D', icon: FlaskConical },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [memberships, setMemberships] = useState<UserChamaMembership[]>([]);
  const [hubLoading, setHubLoading] = useState(false);
  const [activeChamaId, setActiveChamaId] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState<ChamaWorkspaceData | null>(null);
  const [wsLoading, setWsLoading] = useState(false);
  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3500);
  }, []);

  const refreshMemberships = useCallback(async (uid: string) => {
    setHubLoading(true);
    try {
      const list = await listUserChamas(uid);
      setMemberships(list);
    } finally {
      setHubLoading(false);
    }
  }, []);

  const loadWorkspace = useCallback(async (chamaId: string, uid: string) => {
    setWsLoading(true);
    try {
      const data = await loadChamaWorkspace(chamaId, uid);
      setWorkspace(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load workspace.');
      setActiveChamaId(null);
      setWorkspace(null);
    } finally {
      setWsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await ensureUserProfile(nextUser);
          await refreshMemberships(nextUser.uid);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Failed to initialize profile.');
        }
      } else {
        setMemberships([]);
        setActiveChamaId(null);
        setWorkspace(null);
      }
    });
    return unsub;
  }, [refreshMemberships]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSelectChama = async (chamaId: string) => {
    if (!user) return;
    setActiveChamaId(chamaId);
    setTab('overview');
    await loadWorkspace(chamaId, user.uid);
  };

  const handleCreateChama = async (input: {
    name: string;
    county: string;
    currency: CurrencyCode;
    monthlyTarget: number;
    welfareTarget: number;
    paybill?: string;
    accountCode?: string;
    phone?: string;
  }) => {
    if (!user) return;
    setBusy(true);
    try {
      const created = await createChamaWorkspace(user, input);
      await refreshMemberships(user.uid);
      notify(`Created ${created.chamaName} (Invite code ${created.inviteCode}).`);
      await handleSelectChama(created.chamaId);
    } finally {
      setBusy(false);
    }
  };

  const handleJoinChama = async (code: string, phone?: string) => {
    if (!user) return;
    setBusy(true);
    try {
      const joined = await joinChamaByCode(user, code, phone);
      await refreshMemberships(user.uid);
      notify(`Joined ${joined.chamaName}.`);
      await handleSelectChama(joined.chamaId);
    } finally {
      setBusy(false);
    }
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8f7]">
        <p className="text-sm text-[#5d6c65]">Loading Hauzral...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <LandingView
        onSignIn={handleSignIn}
        authLoading={authLoading}
        authError={authError}
      />
    );
  }

  if (!activeChamaId) {
    return (
      <>
        <ChamaHubView
          user={user}
          memberships={memberships}
          loading={hubLoading}
          onSelectChama={handleSelectChama}
          onCreateChama={handleCreateChama}
          onJoinChama={handleJoinChama}
          onSignOut={handleSignOut}
          busy={busy}
        />
        {toast && (
          <div role="status" className="fixed bottom-5 right-5 z-50 rounded-md bg-[#0f4c3a] px-4 py-2.5 text-xs font-medium text-white shadow-md">
            {toast}
          </div>
        )}
      </>
    );
  }

  const activeNav = WORKSPACE_NAV.find((n) => n.id === tab) || WORKSPACE_NAV[0];

  const renderSidebar = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-[#ecefeb] px-5">
        <span className="font-[var(--font-display)] text-lg font-bold tracking-tight text-[#0f4c3a]">
          Hauzral
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="rounded-md p-1.5 text-[#5d6c65] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-[#ecefeb] px-3 py-2.5">
        <button
          type="button"
          onClick={() => {
            setActiveChamaId(null);
            setWorkspace(null);
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-[#4a5952] hover:bg-[#f2f5f3] hover:text-[#14201b]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          All Chamas
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3" aria-label="Workspace navigation">
        {WORKSPACE_NAV.map((item) => {
          const Icon = item.icon;
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center gap-3 whitespace-nowrap rounded-md px-3 py-2 text-left text-sm transition-colors ${
                isActive
                  ? 'bg-[#e9f1ee] font-semibold text-[#0f4c3a]'
                  : 'font-medium text-[#4a5952] hover:bg-[#f2f5f3] hover:text-[#14201b]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#ecefeb] p-4">
        <p className="truncate text-xs font-semibold text-[#14201b]">
          {user.displayName || user.email}
        </p>
        <p className="truncate text-[11px] text-[#5d6c65]">{user.email}</p>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#4a5952] hover:text-[#b91c1c]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f7f8f7] text-[#14201b]">
      <aside className="hidden w-60 shrink-0 border-r border-[#e2e6e3] bg-white lg:block">
        <div className="sticky top-0 h-screen">{renderSidebar()}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/35" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-50 w-64 max-w-[82vw] bg-white shadow-xl">{renderSidebar()}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#e2e6e3] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="rounded-md p-2 text-[#4a5952] hover:bg-[#f2f5f3] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <p className="truncate text-sm text-[#5d6c65]">
              <span>{workspace?.chama.name || 'Chama Workspace'}</span>
              <span className="mx-2 text-[#c3cbc7]">/</span>
              <span className="font-semibold text-[#14201b]">{activeNav.label}</span>
            </p>
          </div>
          {workspace && (
            <span className="hidden whitespace-nowrap font-mono text-xs text-[#5d6c65] sm:inline">
              Invite: {workspace.chama.inviteCode}
            </span>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 sm:p-6 lg:p-8">
          {wsLoading || !workspace ? (
            <div className="space-y-4">
              <div className="h-32 animate-pulse rounded-lg bg-[#e6ebe8]" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-lg bg-[#e6ebe8]" />
                ))}
              </div>
            </div>
          ) : tab === 'overview' ? (
            <OverviewPanel workspace={workspace} onNavigate={setTab} />
          ) : tab === 'literacy' || tab === 'research' ? (
            <LiteracyAndResearchPanel
              tab={tab}
              workspace={workspace}
              uid={user.uid}
              onReload={() => loadWorkspace(activeChamaId, user.uid)}
              onNotify={notify}
            />
          ) : (
            <ChamaModulesPanel
              tab={tab}
              workspace={workspace}
              uid={user.uid}
              onReload={() => loadWorkspace(activeChamaId, user.uid)}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {toast && (
        <div role="status" className="fixed bottom-5 right-5 z-50 rounded-md bg-[#0f4c3a] px-4 py-2.5 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      )}
    </div>
  );
}
