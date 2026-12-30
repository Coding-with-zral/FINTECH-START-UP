import { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import {
  ChamaWorkspaceData,
  LoanDoc,
  MemberRole,
  RiskDecision,
  RiskProfile,
} from '../../types';
import { downloadCSV, formatMoney } from '../../lib/format';
import { Modal } from '../../components/Modal';
import {
  addChamaMember,
  addContribution,
  addMerryGoRoundSlot,
  completeMeetingRecord,
  createLoanRecord,
  createMeetingRecord,
  createWelfareClaim,
  markMerryGoRoundDisbursed,
  recordLoanRepayment,
  updateWelfareClaim,
} from '../../lib/chamaDb';

interface ChamaModulesPanelProps {
  tab: 'members' | 'contributions' | 'merry-go-round' | 'loans' | 'welfare' | 'meetings';
  workspace: ChamaWorkspaceData;
  uid: string;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function ChamaModulesPanel({ tab, workspace, uid, onReload, onNotify }: ChamaModulesPanelProps) {
  const { chama, members, contributions, merryGoRound, loans, welfareClaims, meetings } = workspace;
  const cur = chama.currency;
  const [busy, setBusy] = useState(false);

  // Generic modal toggle per tab
  const [modalOpen, setModalOpen] = useState(false);
  const [repayLoan, setRepayLoan] = useState<LoanDoc | null>(null);
  const [repayAmount, setRepayAmount] = useState('');
  const [completeMtgId, setCompleteMtgId] = useState<string | null>(null);
  const [attendeeCount, setAttendeeCount] = useState('0');
  const [finesTotal, setFinesTotal] = useState('0');

  // Forms
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mRole, setMRole] = useState<MemberRole>('Member');
  const [mTarget, setMTarget] = useState(String(chama.monthlyTarget));

  const [selectedMemberId, setSelectedMemberId] = useState(members[0]?.memberId || '');
  const [cPeriod, setCPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [cFund, setCFund] = useState<'TABLE_BANKING' | 'WELFARE' | 'FINE'>('TABLE_BANKING');
  const [cAmount, setCAmount] = useState(String(chama.monthlyTarget || ''));
  const [cChannel, setCChannel] = useState<'M-PESA Paybill' | 'M-PESA STK' | 'Bank Transfer' | 'Cash'>('M-PESA Paybill');
  const [cRef, setCRef] = useState('');
  const [cStatus, setCStatus] = useState<'PAID' | 'PARTIAL' | 'PENDING'>('PAID');
  const [cNote, setCNote] = useState('');

  const [mgrAmount, setMgrAmount] = useState('');
  const [mgrDate, setMgrDate] = useState(new Date().toISOString().slice(0, 10));

  const [lnAmount, setLnAmount] = useState('');
  const [lnTerm, setLnTerm] = useState('6');
  const [lnGuarantors, setLnGuarantors] = useState('');
  const [lnPurpose, setLnPurpose] = useState('');
  const [risk, setRisk] = useState<RiskProfile>({ transaction_frequency: 70, repayment_rate: 80, income_consistency: 70 });
  const [riskPreview, setRiskPreview] = useState<RiskDecision | null>(null);

  const [wfCat, setWfCat] = useState<'Hospital' | 'Funeral' | 'Maternity' | 'Emergency'>('Hospital');
  const [wfAmount, setWfAmount] = useState('');
  const [wfDesc, setWfDesc] = useState('');

  const [mtgTitle, setMtgTitle] = useState('');
  const [mtgDate, setMtgDate] = useState(new Date().toISOString().slice(0, 10));
  const [mtgLoc, setMtgLoc] = useState('');
  const [mtgAgenda, setMtgAgenda] = useState('');
  const [mtgFineLate, setMtgFineLate] = useState('200');
  const [mtgFineAbsent, setMtgFineAbsent] = useState('500');

  const getMemberById = (id: string) => members.find((m) => m.memberId === id) || members[0];

  const wrap = async (fn: () => Promise<void>, okMsg: string) => {
    setBusy(true);
    try {
      await fn();
      await onReload();
      onNotify(okMsg);
      setModalOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleScorePreview = async () => {
    const res = await fetch('/api/chama/loans/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ memberId: selectedMemberId, amount: Number(lnAmount) || 0, features: risk }),
    });
    if (res.ok) {
      const data = await res.json();
      setRiskPreview(data.decision);
    }
  };

  // --- Members ---
  if (tab === 'members') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#14201b]">Member Register</h1>
            <p className="mt-1 text-sm text-[#5d6c65]">
              Add members directly or share invite code <span className="font-mono font-semibold text-[#0f4c3a]">{chama.inviteCode}</span> so they can sign in and join.
            </p>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]">
            <Plus className="h-3.5 w-3.5" /> Add Member
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#e2e6e3] bg-white">
          {members.length === 0 ? (
            <p className="p-10 text-center text-sm text-[#5d6c65]">No members registered yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#ecefeb] bg-[#fafbfa] text-xs font-medium text-[#5d6c65]">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3 text-right">Monthly Target</th>
                    <th className="px-5 py-3">Access</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f0]">
                  {members.map((m) => (
                    <tr key={m.memberId}>
                      <td className="px-5 py-3 font-medium text-[#14201b]">{m.fullName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5d6c65]">{m.phone || '—'}</td>
                      <td className="px-4 py-3 text-xs text-[#2c3b34]">{m.role}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#14201b]">
                        {formatMoney(m.monthlyTarget, cur)}
                      </td>
                      <td className="px-5 py-3 text-xs text-[#5d6c65]">
                        {m.linkedUid ? 'Google account linked' : 'Register entry'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Member to Register">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              wrap(
                () => addChamaMember(chama.id, uid, { fullName: mName, phone: mPhone, role: mRole, monthlyTarget: Number(mTarget) }),
                'Member added to register.'
              );
              setMName('');
              setMPhone('');
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Full Name</label>
              <input type="text" required value={mName} onChange={(e) => setMName(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Phone (optional)</label>
                <input type="text" value={mPhone} onChange={(e) => setMPhone(e.target.value)} placeholder="+2547..." className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Role</label>
                <select value={mRole} onChange={(e) => setMRole(e.target.value as MemberRole)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  <option value="Member">Member</option>
                  <option value="Treasurer">Treasurer</option>
                  <option value="Secretary">Secretary</option>
                  <option value="Chairperson">Chairperson</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Monthly Target ({cur})</label>
              <input type="number" required min={0} value={mTarget} onChange={(e) => setMTarget(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Save Member</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // --- Contributions ---
  if (tab === 'contributions') {
    const total = contributions.reduce((a, c) => a + c.amount, 0);
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#14201b]">Contributions & Ledger</h1>
            <p className="mt-1 text-sm text-[#5d6c65]">
              Zero ledger fees · Total recorded: <span className="font-mono font-semibold text-[#14201b]">{formatMoney(total, cur)}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {contributions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  downloadCSV(
                    `${chama.name.toLowerCase().replace(/\s+/g, '-')}-ledger.csv`,
                    ['Member', 'Period', 'Fund', 'Amount', 'Channel', 'Reference', 'Status', 'Note'],
                    contributions.map((c) => [c.memberName, c.period, c.fund, c.amount, c.channel, c.reference, c.status, c.note || ''])
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-md border border-[#d7ddd9] bg-white px-3 py-2 text-xs font-medium text-[#2c3b34]"
              >
                <Download className="h-3.5 w-3.5" /> Export CSV
              </button>
            )}
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]">
              <Plus className="h-3.5 w-3.5" /> Record Contribution
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#e2e6e3] bg-white">
          {contributions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#14201b]">No contributions recorded yet</p>
              <p className="mt-1 text-xs text-[#5d6c65]">Record your first table banking, welfare, or fine payment with its M-PESA receipt code.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#ecefeb] bg-[#fafbfa] text-xs font-medium text-[#5d6c65]">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-4 py-3">Period</th>
                    <th className="px-4 py-3">Fund</th>
                    <th className="px-4 py-3">Channel</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f0]">
                  {contributions.map((c) => (
                    <tr key={c.id}>
                      <td className="px-5 py-3 font-medium text-[#14201b]">
                        {c.memberName}
                        {c.note && <p className="text-xs font-normal text-[#75857e]">{c.note}</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5d6c65]">{c.period}</td>
                      <td className="px-4 py-3 text-xs text-[#2c3b34]">{c.fund.replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-xs text-[#5d6c65]">{c.channel}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5d6c65]">{c.reference}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#14201b]">
                        {formatMoney(c.amount, cur)}
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold">
                        <span className={c.status === 'PAID' ? 'text-[#15803d]' : c.status === 'PARTIAL' ? 'text-[#b45309]' : 'text-[#b91c1c]'}>
                          {c.status[0] + c.status.slice(1).toLowerCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Contribution">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const m = getMemberById(selectedMemberId);
              if (!m) return;
              wrap(
                () =>
                  addContribution(chama.id, uid, {
                    memberId: m.memberId,
                    memberName: m.fullName,
                    period: cPeriod,
                    fund: cFund,
                    amount: Number(cAmount),
                    channel: cChannel,
                    reference: cRef || 'MANUAL',
                    status: cStatus,
                    note: cNote,
                  }),
                'Contribution saved to ledger.'
              );
              setCRef('');
              setCNote('');
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Member</label>
              <select value={selectedMemberId || members[0]?.memberId || ''} onChange={(e) => setSelectedMemberId(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                {members.map((m) => <option key={m.memberId} value={m.memberId}>{m.fullName}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Period (YYYY-MM)</label>
                <input type="month" required value={cPeriod} onChange={(e) => setCPeriod(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Fund</label>
                <select value={cFund} onChange={(e) => setCFund(e.target.value as 'TABLE_BANKING' | 'WELFARE' | 'FINE')} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  <option value="TABLE_BANKING">Table Banking</option>
                  <option value="WELFARE">Social Welfare</option>
                  <option value="FINE">Meeting Fine</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Amount ({cur})</label>
                <input type="number" required min={1} value={cAmount} onChange={(e) => setCAmount(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Channel</label>
                <select value={cChannel} onChange={(e) => setCChannel(e.target.value as 'M-PESA Paybill' | 'M-PESA STK' | 'Bank Transfer' | 'Cash')} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  <option value="M-PESA Paybill">M-PESA Paybill</option>
                  <option value="M-PESA STK">M-PESA STK</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Receipt Reference</label>
                <input type="text" value={cRef} onChange={(e) => setCRef(e.target.value)} placeholder="e.g. SLK48T9A1Q" className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Status</label>
                <select value={cStatus} onChange={(e) => setCStatus(e.target.value as 'PAID' | 'PARTIAL' | 'PENDING')} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  <option value="PAID">Paid</option>
                  <option value="PARTIAL">Partial</option>
                  <option value="PENDING">Pending</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Note (optional)</label>
              <input type="text" value={cNote} onChange={(e) => setCNote(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy || members.length === 0} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Post to Ledger</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // --- Merry-Go-Round ---
  if (tab === 'merry-go-round') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#14201b]">Merry-Go-Round Queue</h1>
            <p className="mt-1 text-sm text-[#5d6c65]">Organize rotational payouts, track M-PESA disbursement receipts, and keep zero ledger fees.</p>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]">
            <Plus className="h-3.5 w-3.5" /> Add Turn to Queue
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#e2e6e3] bg-white">
          {merryGoRound.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#14201b]">No rotational cycle scheduled yet</p>
              <p className="mt-1 text-xs text-[#5d6c65]">Assign your members to ordered turns to track upcoming M-PESA disbursements.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#ecefeb] bg-[#fafbfa] text-xs font-medium text-[#5d6c65]">
                  <tr>
                    <th className="px-5 py-3">Turn</th>
                    <th className="px-4 py-3">Member</th>
                    <th className="px-4 py-3">Scheduled Date</th>
                    <th className="px-4 py-3 text-right">Payout</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f0]">
                  {merryGoRound.map((row) => (
                    <tr key={row.id}>
                      <td className="px-5 py-3 font-mono text-xs font-semibold tabular-nums text-[#3a4a43]">#{String(row.position).padStart(2, '0')}</td>
                      <td className="px-4 py-3 font-medium text-[#14201b]">{row.memberName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5d6c65]">{row.scheduledDate}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#14201b]">{formatMoney(row.amount, cur)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5d6c65]">{row.reference}</td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span className={row.status === 'DISBURSED' ? 'text-[#15803d]' : row.status === 'NEXT' ? 'text-[#0f4c3a]' : 'text-[#6c7c75]'}>
                          {row.status === 'DISBURSED' ? 'Disbursed' : row.status === 'NEXT' ? 'Next' : 'Queued'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {row.status === 'DISBURSED' ? (
                          <span className="text-xs text-[#75857e]">Completed</span>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              const ref = window.prompt('Enter M-PESA B2C payout receipt reference:') || 'MPESA-PAID';
                              wrap(() => markMerryGoRoundDisbursed(chama.id, row.id, ref), 'Payout marked disbursed.');
                            }}
                            className="text-xs font-semibold text-[#0f4c3a] hover:underline"
                          >
                            Mark Disbursed
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Merry-Go-Round Turn">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const m = getMemberById(selectedMemberId);
              if (!m) return;
              wrap(
                () =>
                  addMerryGoRoundSlot(chama.id, uid, {
                    position: merryGoRound.length + 1,
                    memberId: m.memberId,
                    memberName: m.fullName,
                    phone: m.phone,
                    amount: Number(mgrAmount),
                    scheduledDate: mgrDate,
                    status: merryGoRound.some((x) => x.status !== 'DISBURSED') ? 'QUEUED' : 'NEXT',
                  }),
                'Turn added to rotation queue.'
              );
              setMgrAmount('');
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Member</label>
              <select value={selectedMemberId || members[0]?.memberId || ''} onChange={(e) => setSelectedMemberId(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                {members.map((m) => <option key={m.memberId} value={m.memberId}>{m.fullName}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Payout Amount ({cur})</label>
                <input type="number" required min={1} value={mgrAmount} onChange={(e) => setMgrAmount(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Scheduled Date</label>
                <input type="date" required value={mgrDate} onChange={(e) => setMgrDate(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy || members.length === 0} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Add Turn</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // --- Loans ---
  if (tab === 'loans') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#14201b]">Loans & AI Risk Assessment</h1>
            <p className="mt-1 text-sm text-[#5d6c65]">Automate loan tracking, guarantors, repayments, and credit risk scoring.</p>
          </div>
          <button type="button" onClick={() => { setRiskPreview(null); setModalOpen(true); }} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]">
            <Plus className="h-3.5 w-3.5" /> Record Loan
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#e2e6e3] bg-white">
          {loans.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#14201b]">No member loans recorded yet</p>
              <p className="mt-1 text-xs text-[#5d6c65]">Use the AI risk model to evaluate and record new member facilities.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#ecefeb] bg-[#fafbfa] text-xs font-medium text-[#5d6c65]">
                  <tr>
                    <th className="px-5 py-3">Borrower</th>
                    <th className="px-4 py-3">Guarantors</th>
                    <th className="px-4 py-3 text-right">Principal</th>
                    <th className="px-4 py-3 text-right">Repaid</th>
                    <th className="px-4 py-3 text-right">Rate / Score</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f0]">
                  {loans.map((loan) => (
                    <tr key={loan.id}>
                      <td className="px-5 py-3 font-medium text-[#14201b]">
                        {loan.memberName}
                        <p className="text-xs font-normal text-[#75857e]">{loan.purpose} · due {loan.dueDate}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#5d6c65]">{loan.guarantorNames || '—'}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#14201b]">{formatMoney(loan.amount, cur)}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#5d6c65]">{formatMoney(loan.amountRepaid, cur)}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#3a4a43]">{loan.interestRate}% · {loan.aiScore}/100</td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span className={loan.status === 'ACTIVE' ? 'text-[#0f4c3a]' : loan.status === 'REPAID' ? 'text-[#15803d]' : 'text-[#b91c1c]'}>
                          {loan.status[0] + loan.status.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {loan.status === 'ACTIVE' ? (
                          <button type="button" onClick={() => { setRepayLoan(loan); setRepayAmount(String(loan.amount - loan.amountRepaid)); }} className="text-xs font-semibold text-[#0f4c3a] hover:underline">
                            Post Repayment
                          </button>
                        ) : <span className="text-xs text-[#75857e]">Closed</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Evaluate & Create Loan" widthClass="max-w-xl">
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const m = getMemberById(selectedMemberId);
              if (!m) return;
              const scoreRes = await fetch('/api/chama/loans/score', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ memberId: m.memberId, amount: Number(lnAmount), features: risk }),
              });
              const decision: RiskDecision = scoreRes.ok
                ? (await scoreRes.json()).decision
                : { approved: false, score: 0 };
              const due = new Date();
              due.setMonth(due.getMonth() + Number(lnTerm));
              await wrap(
                () =>
                  createLoanRecord(chama.id, uid, {
                    memberId: m.memberId,
                    memberName: m.fullName,
                    amount: Number(lnAmount),
                    interestRate: decision.interest || 0,
                    termMonths: Number(lnTerm),
                    aiScore: decision.score,
                    guarantorNames: lnGuarantors,
                    purpose: lnPurpose || 'Member loan',
                    dueDate: due.toISOString().slice(0, 10),
                    status: decision.approved ? 'ACTIVE' : 'REJECTED',
                  }),
                decision.approved ? `Loan approved at ${decision.interest}% (score ${decision.score}).` : `Loan declined (score ${decision.score}).`
              );
              setLnAmount('');
              setLnPurpose('');
              setLnGuarantors('');
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Borrower</label>
                <select value={selectedMemberId || members[0]?.memberId || ''} onChange={(e) => setSelectedMemberId(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  {members.map((m) => <option key={m.memberId} value={m.memberId}>{m.fullName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Principal ({cur})</label>
                <input type="number" required min={100} value={lnAmount} onChange={(e) => setLnAmount(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Term (Months)</label>
                <input type="number" required min={1} max={60} value={lnTerm} onChange={(e) => setLnTerm(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Guarantors</label>
                <input type="text" value={lnGuarantors} onChange={(e) => setLnGuarantors(e.target.value)} placeholder="Comma-separated names" className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Purpose</label>
              <input type="text" required value={lnPurpose} onChange={(e) => setLnPurpose(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div className="space-y-2.5 rounded-md border border-[#e2e6e3] bg-[#fafbfa] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#14201b]">AI Risk Inputs</span>
                <button type="button" onClick={handleScorePreview} className="text-xs font-semibold text-[#0f4c3a] hover:underline">Preview Score</button>
              </div>
              {([
                ['transaction_frequency', 'Transaction frequency (30%)'],
                ['repayment_rate', 'Repayment rate (50%)'],
                ['income_consistency', 'Income consistency (20%)'],
              ] as const).map(([key, label]) => (
                <div key={key}>
                  <div className="flex justify-between text-xs">
                    <span>{label}</span>
                    <span className="font-mono tabular-nums">{risk[key]}</span>
                  </div>
                  <input type="range" min={0} max={100} value={risk[key]} onChange={(e) => setRisk((p) => ({ ...p, [key]: Number(e.target.value) }))} className="w-full accent-[#0f4c3a]" />
                </div>
              ))}
              {riskPreview && (
                <p className={`text-xs font-semibold ${riskPreview.approved ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}>
                  {riskPreview.approved ? `Approved at ${riskPreview.interest}% interest (Score ${riskPreview.score})` : `Declined (Score ${riskPreview.score} < 51)`}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy || members.length === 0} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Submit & Save Loan</button>
            </div>
          </form>
        </Modal>

        <Modal open={Boolean(repayLoan)} onClose={() => setRepayLoan(null)} title="Record Loan Repayment">
          {repayLoan && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                wrap(async () => {
                  await recordLoanRepayment(chama.id, repayLoan, Number(repayAmount));
                  setRepayLoan(null);
                }, 'Loan repayment posted.');
              }}
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Amount ({cur})</label>
                <input type="number" required min={1} max={repayLoan.amount - repayLoan.amountRepaid} value={repayAmount} onChange={(e) => setRepayAmount(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRepayLoan(null)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Save Repayment</button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  // --- Welfare ---
  if (tab === 'welfare') {
    const welfareIn = contributions.filter((c) => c.fund === 'WELFARE').reduce((a, c) => a + c.amount, 0);
    const welfareOut = welfareClaims.filter((w) => w.status === 'DISBURSED').reduce((a, w) => a + w.amount, 0);
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#14201b]">Social Welfare Management</h1>
            <p className="mt-1 text-sm text-[#5d6c65]">
              Benevolent balance: <span className="font-mono font-semibold text-[#0f4c3a]">{formatMoney(welfareIn - welfareOut, cur)}</span> · Collected {formatMoney(welfareIn, cur)} · Disbursed {formatMoney(welfareOut, cur)}
            </p>
          </div>
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]">
            <Plus className="h-3.5 w-3.5" /> File Welfare Claim
          </button>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#e2e6e3] bg-white">
          {welfareClaims.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-[#14201b]">No welfare claims filed yet</p>
              <p className="mt-1 text-xs text-[#5d6c65]">Submit hospital, funeral, maternity, or emergency claims for transparent group approval.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#ecefeb] bg-[#fafbfa] text-xs font-medium text-[#5d6c65]">
                  <tr>
                    <th className="px-5 py-3">Member & Claim</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0f2f0]">
                  {welfareClaims.map((claim) => (
                    <tr key={claim.id}>
                      <td className="px-5 py-3 font-medium text-[#14201b]">
                        {claim.memberName}
                        <p className="max-w-sm text-xs font-normal text-[#75857e]">{claim.description}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#2c3b34]">{claim.category}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#14201b]">{formatMoney(claim.amount, cur)}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#5d6c65]">{claim.reference}</td>
                      <td className="px-4 py-3 text-xs font-semibold">
                        <span className={claim.status === 'DISBURSED' ? 'text-[#15803d]' : claim.status === 'REJECTED' ? 'text-[#b91c1c]' : 'text-[#b45309]'}>
                          {claim.status[0] + claim.status.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {claim.status === 'PENDING' || claim.status === 'APPROVED' ? (
                          <div className="inline-flex gap-3">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                const ref = window.prompt('Enter M-PESA disbursement receipt reference:') || 'WF-PAID';
                                wrap(() => updateWelfareClaim(chama.id, claim.id, 'DISBURSED', ref), 'Claim disbursed.');
                              }}
                              className="text-xs font-semibold text-[#0f4c3a] hover:underline"
                            >
                              Disburse
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => wrap(() => updateWelfareClaim(chama.id, claim.id, 'REJECTED', 'DECLINED'), 'Claim rejected.')}
                              className="text-xs font-medium text-[#b91c1c] hover:underline"
                            >
                              Reject
                            </button>
                          </div>
                        ) : <span className="text-xs text-[#75857e]">Closed</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Submit Welfare Claim">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const m = getMemberById(selectedMemberId);
              if (!m) return;
              wrap(
                () => createWelfareClaim(chama.id, uid, { memberId: m.memberId, memberName: m.fullName, category: wfCat, amount: Number(wfAmount), description: wfDesc }),
                'Welfare claim submitted.'
              );
              setWfAmount('');
              setWfDesc('');
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Member</label>
                <select value={selectedMemberId || members[0]?.memberId || ''} onChange={(e) => setSelectedMemberId(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  {members.map((m) => <option key={m.memberId} value={m.memberId}>{m.fullName}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Category</label>
                <select value={wfCat} onChange={(e) => setWfCat(e.target.value as 'Hospital' | 'Funeral' | 'Maternity' | 'Emergency')} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  <option value="Hospital">Hospital</option>
                  <option value="Funeral">Funeral</option>
                  <option value="Maternity">Maternity</option>
                  <option value="Emergency">Emergency</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Amount ({cur})</label>
              <input type="number" required min={1} value={wfAmount} onChange={(e) => setWfAmount(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Claim Details</label>
              <textarea required rows={3} minLength={3} value={wfDesc} onChange={(e) => setWfDesc(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy || members.length === 0} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Submit Claim</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // --- Meetings ---
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#14201b]">Meeting Schedules & Fines</h1>
          <p className="mt-1 text-sm text-[#5d6c65]">Coordinate group meetings, record attendance counts, and track lateness or absence fines.</p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]">
          <Plus className="h-3.5 w-3.5" /> Schedule Meeting
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {meetings.length === 0 ? (
          <div className="rounded-lg border border-[#e2e6e3] bg-white p-12 text-center lg:col-span-2">
            <p className="text-sm font-medium text-[#14201b]">No meetings scheduled yet</p>
            <p className="mt-1 text-xs text-[#5d6c65]">Plan your next table-banking or AGM meeting with location, agenda, and fine rules.</p>
          </div>
        ) : (
          meetings.map((mtg) => (
            <div key={mtg.id} className="rounded-lg border border-[#e2e6e3] bg-white p-5">
              <p className="text-xs text-[#5d6c65]">
                {mtg.scheduledDate} · {mtg.location} ·{' '}
                <span className={mtg.status === 'COMPLETED' ? 'font-semibold text-[#15803d]' : 'font-semibold text-[#0f4c3a]'}>
                  {mtg.status === 'COMPLETED' ? 'Completed' : 'Scheduled'}
                </span>
              </p>
              <h2 className="mt-1.5 text-base font-semibold text-[#14201b]">{mtg.title}</h2>
              {mtg.agenda && <p className="mt-1.5 text-xs text-[#5d6c65]">{mtg.agenda}</p>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ecefeb] pt-3 text-xs text-[#3a4a43]">
                <span className="font-mono tabular-nums">
                  Late {formatMoney(mtg.fineLate, cur)} · Absent {formatMoney(mtg.fineAbsent, cur)}
                  {mtg.status === 'COMPLETED' ? ` · ${mtg.attendeeCount} attended · Fines ${formatMoney(mtg.finesTotal, cur)}` : ''}
                </span>
                {mtg.status === 'SCHEDULED' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCompleteMtgId(mtg.id);
                      setAttendeeCount(String(members.length));
                      setFinesTotal('0');
                    }}
                    className="font-semibold text-[#0f4c3a] hover:underline"
                  >
                    Log Attendance
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Meeting">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            wrap(
              () =>
                createMeetingRecord(chama.id, uid, {
                  title: mtgTitle,
                  scheduledDate: mtgDate,
                  location: mtgLoc,
                  agenda: mtgAgenda,
                  fineLate: Number(mtgFineLate),
                  fineAbsent: Number(mtgFineAbsent),
                }),
              'Meeting scheduled.'
            );
            setMtgTitle('');
            setMtgAgenda('');
          }}
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Meeting Title</label>
            <input type="text" required value={mtgTitle} onChange={(e) => setMtgTitle(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Date</label>
              <input type="date" required value={mtgDate} onChange={(e) => setMtgDate(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Location / Link</label>
              <input type="text" required value={mtgLoc} onChange={(e) => setMtgLoc(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Late Fine ({cur})</label>
              <input type="number" min={0} value={mtgFineLate} onChange={(e) => setMtgFineLate(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Absence Fine ({cur})</label>
              <input type="number" min={0} value={mtgFineAbsent} onChange={(e) => setMtgFineAbsent(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Agenda</label>
            <textarea rows={3} value={mtgAgenda} onChange={(e) => setMtgAgenda(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Save Meeting</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(completeMtgId)} onClose={() => setCompleteMtgId(null)} title="Complete Meeting & Log Fines">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!completeMtgId) return;
            wrap(async () => {
              await completeMeetingRecord(chama.id, completeMtgId, Number(attendeeCount), Number(finesTotal));
              setCompleteMtgId(null);
            }, 'Attendance recorded.');
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Attendees Count</label>
              <input type="number" min={0} required value={attendeeCount} onChange={(e) => setAttendeeCount(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Total Fines Assessed ({cur})</label>
              <input type="number" min={0} required value={finesTotal} onChange={(e) => setFinesTotal(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompleteMtgId(null)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Complete Meeting</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
