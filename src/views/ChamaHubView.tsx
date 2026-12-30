import { useState } from 'react';
import { ArrowRight, LogOut, Plus, UserPlus } from 'lucide-react';
import { User } from 'firebase/auth';
import { CurrencyCode, UserChamaMembership } from '../types';
import { Modal } from '../components/Modal';

interface ChamaHubViewProps {
  user: User;
  memberships: UserChamaMembership[];
  loading: boolean;
  onSelectChama: (chamaId: string) => void;
  onCreateChama: (input: {
    name: string;
    county: string;
    currency: CurrencyCode;
    monthlyTarget: number;
    welfareTarget: number;
    paybill?: string;
    accountCode?: string;
    phone?: string;
  }) => Promise<void>;
  onJoinChama: (code: string, phone?: string) => Promise<void>;
  onSignOut: () => void;
  busy: boolean;
}

export function ChamaHubView({
  user,
  memberships,
  loading,
  onSelectChama,
  onCreateChama,
  onJoinChama,
  onSignOut,
  busy,
}: ChamaHubViewProps) {
  const [createOpen, setCreateOpen] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [county, setCounty] = useState('Nairobi');
  const [currency, setCurrency] = useState<CurrencyCode>('KES');
  const [monthlyTarget, setMonthlyTarget] = useState('5000');
  const [welfareTarget, setWelfareTarget] = useState('500');
  const [paybill, setPaybill] = useState('');
  const [accountCode, setAccountCode] = useState('');
  const [phone, setPhone] = useState('');

  const [joinCode, setJoinCode] = useState('');
  const [joinPhone, setJoinPhone] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await onCreateChama({
        name,
        county,
        currency,
        monthlyTarget: Number(monthlyTarget),
        welfareTarget: Number(welfareTarget),
        paybill,
        accountCode,
        phone,
      });
      setCreateOpen(false);
      setName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create chama.');
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await onJoinChama(joinCode, joinPhone);
      setJoinOpen(false);
      setJoinCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join chama.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-[#14201b]">
      <header className="border-b border-[#e2e6e3] bg-white">
        <div className="mx-auto flex h-16 max-w-[1100px] items-center justify-between gap-4 px-6">
          <span className="font-[var(--font-display)] text-lg font-bold tracking-tight text-[#0f4c3a]">
            Hauzral
          </span>
          <div className="flex items-center gap-4">
            <span className="hidden text-xs text-[#5d6c65] sm:inline">
              {user.displayName || user.email}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#d7ddd9] px-3 py-1.5 text-xs font-medium text-[#2c3b34] hover:bg-[#f2f5f3]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-6 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#14201b]">
              Your Chama Workspaces
            </h1>
            <p className="mt-1 text-sm text-[#5d6c65]">
              Create a new chama group or join an existing one with its invite code.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setError('');
                setJoinOpen(true);
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#0f4c3a] bg-white px-4 py-2 text-xs font-semibold text-[#0f4c3a] hover:bg-[#f3f7f5]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Join with Code
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setCreateOpen(true);
              }}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]"
            >
              <Plus className="h-3.5 w-3.5" />
              Create New Chama
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-lg bg-[#e6ebe8]" />
            ))}
          </div>
        ) : memberships.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed border-[#c9d2cc] bg-white px-6 py-14 text-center">
            <h2 className="text-base font-semibold text-[#14201b]">No chamas linked yet</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5d6c65]">
              Start a clean workspace for your chama, table-banking group, or welfare committee—or ask your chairperson for their invite code to join.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]"
              >
                Create Your First Chama
              </button>
              <button
                type="button"
                onClick={() => setJoinOpen(true)}
                className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-semibold text-[#14201b] hover:bg-[#f2f5f3]"
              >
                Enter Invite Code
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {memberships.map((m) => (
              <button
                key={m.chamaId}
                type="button"
                onClick={() => onSelectChama(m.chamaId)}
                className="group flex flex-col justify-between rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
              >
                <div>
                  <p className="text-xs text-[#5d6c65]">
                    {m.role} · {m.county || 'East Africa'}
                  </p>
                  <h2 className="mt-1.5 text-lg font-semibold text-[#14201b]">{m.chamaName}</h2>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-[#ecefeb] pt-3 text-xs">
                  <span className="font-mono text-[#5d6c65]">
                    {m.inviteCode ? `Code ${m.inviteCode}` : 'Member access'}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0f4c3a]">
                    Open
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a New Chama Workspace"
        subtitle="You will be registered as Chairperson and receive an invite code to share with members."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && <p className="text-xs font-medium text-[#b91c1c]">{error}</p>}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Chama Name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Umoja Table Banking Group"
              className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">County / Region</label>
              <input
                type="text"
                required
                value={county}
                onChange={(e) => setCounty(e.target.value)}
                className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm"
              >
                <option value="KES">KES (Kenyan Shilling)</option>
                <option value="UGX">UGX (Ugandan Shilling)</option>
                <option value="TZS">TZS (Tanzanian Shilling)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Monthly Contribution Target</label>
              <input
                type="number"
                required
                min={0}
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Monthly Welfare Target</label>
              <input
                type="number"
                required
                min={0}
                value={welfareTarget}
                onChange={(e) => setWelfareTarget(e.target.value)}
                className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">M-PESA Paybill (optional)</label>
              <input
                type="text"
                value={paybill}
                onChange={(e) => setPaybill(e.target.value)}
                placeholder="Paybill or Till"
                className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Account Ref (optional)</label>
              <input
                type="text"
                value={accountCode}
                onChange={(e) => setAccountCode(e.target.value)}
                placeholder="e.g. UMOJA"
                className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Your M-PESA Phone (optional)</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+2547..."
              className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528] disabled:opacity-50">
              {busy ? 'Creating...' : 'Create Chama'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Join an Existing Chama"
        subtitle="Enter the invite code shared by your chama Chairperson."
      >
        <form onSubmit={handleJoin} className="space-y-4">
          {error && <p className="text-xs font-medium text-[#b91c1c]">{error}</p>}
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Invite Code</label>
            <input
              type="text"
              required
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="e.g. UMOJ-4K92"
              className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm uppercase tracking-wide"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Your Phone Number (optional)</label>
            <input
              type="text"
              value={joinPhone}
              onChange={(e) => setJoinPhone(e.target.value)}
              placeholder="+2547..."
              className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setJoinOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528] disabled:opacity-50">
              {busy ? 'Joining...' : 'Join Chama'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
