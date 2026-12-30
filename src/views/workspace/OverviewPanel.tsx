import { Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { ChamaWorkspaceData, WorkspaceTab } from '../../types';
import { formatMoney } from '../../lib/format';

interface OverviewPanelProps {
  workspace: ChamaWorkspaceData;
  onNavigate: (tab: WorkspaceTab) => void;
}

export function OverviewPanel({ workspace, onNavigate }: OverviewPanelProps) {
  const [copied, setCopied] = useState(false);
  const { chama, members, contributions, merryGoRound, loans, welfareClaims, meetings, literacyModules, researchStudies } = workspace;
  const cur = chama.currency;

  const totalTableBanking = contributions
    .filter((c) => c.fund === 'TABLE_BANKING')
    .reduce((acc, c) => acc + c.amount, 0);
  const totalWelfareIn = contributions
    .filter((c) => c.fund === 'WELFARE')
    .reduce((acc, c) => acc + c.amount, 0);
  const totalWelfareOut = welfareClaims
    .filter((w) => w.status === 'DISBURSED')
    .reduce((acc, w) => acc + w.amount, 0);
  const welfareBalance = totalWelfareIn - totalWelfareOut;
  const activeLoansOutstanding = loans
    .filter((l) => l.status === 'ACTIVE')
    .reduce((acc, l) => acc + Math.max(0, l.amount - l.amountRepaid), 0);
  const nextPayout = merryGoRound.find((m) => m.status === 'NEXT') || merryGoRound.find((m) => m.status === 'QUEUED');

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(chama.inviteCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Chama Header Card */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-[#e2e6e3] bg-white p-6">
        <div>
          <p className="text-xs text-[#5d6c65]">
            {chama.county} · {chama.currency}
            {chama.paybill ? ` · Paybill ${chama.paybill}` : ''}
            {chama.accountCode ? ` · Acct ${chama.accountCode}` : ''}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#14201b]">{chama.name}</h1>
          <p className="mt-1 text-sm text-[#5d6c65]">
            Monthly target {formatMoney(chama.monthlyTarget, cur)} · Welfare target {formatMoney(chama.welfareTarget, cur)} · Zero ledger fees
          </p>
        </div>

        <div className="rounded-md border border-[#d7ddd9] bg-[#fafbfa] px-4 py-3">
          <p className="text-[11px] font-medium text-[#5d6c65]">Member Invite Code</p>
          <div className="mt-1 flex items-center gap-2.5">
            <span className="font-mono text-base font-semibold tracking-wide text-[#0f4c3a]">
              {chama.inviteCode}
            </span>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-1 rounded border border-[#d7ddd9] bg-white px-2 py-1 text-[11px] font-medium text-[#2c3b34] hover:bg-[#f2f5f3]"
            >
              {copied ? <Check className="h-3 w-3 text-[#15803d]" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      {/* Real KPI Strip (derived strictly from Firestore records) */}
      <div className="grid grid-cols-1 divide-y divide-[#ecefeb] rounded-lg border border-[#e2e6e3] bg-white sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Members Registered</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">
            {members.length}
          </p>
          <p className="mt-1 text-xs text-[#5d6c65]">Active group register</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Table Banking Ledger</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">
            {formatMoney(totalTableBanking, cur)}
          </p>
          <p className="mt-1 text-xs text-[#5d6c65]">{contributions.length} recorded entries</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Active Loan Balance</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">
            {formatMoney(activeLoansOutstanding, cur)}
          </p>
          <p className="mt-1 text-xs text-[#5d6c65]">{loans.filter((l) => l.status === 'ACTIVE').length} active facilities</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Welfare Fund Balance</p>
          <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${welfareBalance < 0 ? 'text-[#b91c1c]' : 'text-[#14201b]'}`}>
            {formatMoney(welfareBalance, cur)}
          </p>
          <p className="mt-1 text-xs text-[#5d6c65]">{welfareClaims.filter((w) => w.status === 'PENDING').length} pending claims</p>
        </div>
      </div>

      {/* Service Modules Quick Launch */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('contributions')}
          className="rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
        >
          <p className="text-xs font-medium text-[#0f4c3a]">01. Chama Management</p>
          <h2 className="mt-1 text-base font-semibold text-[#14201b]">Ledgers, Loans & Meetings</h2>
          <p className="mt-1.5 text-xs text-[#5d6c65]">
            {contributions.length} contributions · {loans.length} loans · {meetings.length} meetings scheduled
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('merry-go-round')}
          className="rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
        >
          <p className="text-xs font-medium text-[#0f4c3a]">02. Merry-Go-Round</p>
          <h2 className="mt-1 text-base font-semibold text-[#14201b]">Rotational Payout Queue</h2>
          <p className="mt-1.5 text-xs text-[#5d6c65]">
            {nextPayout
              ? `Next: ${nextPayout.memberName} (${formatMoney(nextPayout.amount, cur)})`
              : `${merryGoRound.length} turns queued · Add members to begin`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('welfare')}
          className="rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
        >
          <p className="text-xs font-medium text-[#0f4c3a]">03. Social Welfare</p>
          <h2 className="mt-1 text-base font-semibold text-[#14201b]">Emergency & Benevolent Fund</h2>
          <p className="mt-1.5 text-xs text-[#5d6c65]">
            {welfareClaims.length} total claims · Hospital, funeral & maternity support
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('literacy')}
          className="rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
        >
          <p className="text-xs font-medium text-[#0f4c3a]">04. Financial Literacy</p>
          <h2 className="mt-1 text-base font-semibold text-[#14201b]">Lessons & Coaching Program</h2>
          <p className="mt-1.5 text-xs text-[#5d6c65]">
            {literacyModules.length} group modules created · {Object.values(workspace.literacyProgress).filter((p) => p.status === 'COMPLETED').length} completed by you
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('research')}
          className="rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
        >
          <p className="text-xs font-medium text-[#0f4c3a]">05. Microfinance R&D</p>
          <h2 className="mt-1 text-base font-semibold text-[#14201b]">Field Insights & Data</h2>
          <p className="mt-1.5 text-xs text-[#5d6c65]">
            {researchStudies.length} field studies recorded · Export CSV anytime
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('members')}
          className="rounded-lg border border-[#e2e6e3] bg-white p-5 text-left transition-colors hover:border-[#0f4c3a]"
        >
          <p className="text-xs font-medium text-[#0f4c3a]">Group Register</p>
          <h2 className="mt-1 text-base font-semibold text-[#14201b]">Manage Members & Officers</h2>
          <p className="mt-1.5 text-xs text-[#5d6c65]">
            Add members manually or share invite code {chama.inviteCode}
          </p>
        </button>
      </div>
    </div>
  );
}
