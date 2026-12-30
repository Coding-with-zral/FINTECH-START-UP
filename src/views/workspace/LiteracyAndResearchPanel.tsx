import { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChamaWorkspaceData, LiteracyModuleDoc, ResearchStudyDoc } from '../../types';
import { downloadCSV } from '../../lib/format';
import { Modal } from '../../components/Modal';
import {
  createLiteracyModule,
  createResearchStudy,
  saveLiteracyProgress,
} from '../../lib/chamaDb';

interface LiteracyAndResearchPanelProps {
  tab: 'literacy' | 'research';
  workspace: ChamaWorkspaceData;
  uid: string;
  onReload: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function LiteracyAndResearchPanel({
  tab,
  workspace,
  uid,
  onReload,
  onNotify,
}: LiteracyAndResearchPanelProps) {
  const { chama, literacyModules, literacyProgress, researchStudies } = workspace;
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  // Literacy form
  const [litTitle, setLitTitle] = useState('');
  const [litTrack, setLitTrack] = useState<LiteracyModuleDoc['track']>('Resource Pooling');
  const [litSummary, setLitSummary] = useState('');
  const [litFacilitator, setLitFacilitator] = useState('');
  const [litDuration, setLitDuration] = useState('45');

  // Research form
  const [resTitle, setResTitle] = useState('');
  const [resTheme, setResTheme] = useState<ResearchStudyDoc['theme']>('Savings Behavior');
  const [resRegion, setResRegion] = useState(chama.county);
  const [resSample, setResSample] = useState('');
  const [resRepay, setResRepay] = useState('');
  const [resMobile, setResMobile] = useState('');
  const [resFinding, setResFinding] = useState('');
  const [resRec, setResRec] = useState('');

  const wrap = async (fn: () => Promise<void>, okMsg: string) => {
    setBusy(true);
    try {
      await fn();
      await onReload();
      onNotify(okMsg);
      setOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setBusy(false);
    }
  };

  if (tab === 'literacy') {
    const completedCount = literacyModules.filter((m) => literacyProgress[m.id]?.status === 'COMPLETED').length;
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#14201b]">Financial Literacy Program</h1>
            <p className="mt-1 text-sm text-[#5d6c65]">
              Practical lessons and coaching equipping your group to pool resources, invest wisely, and manage finances sustainably.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Lesson Module
          </button>
        </div>

        <div className="grid grid-cols-1 divide-y divide-[#ecefeb] rounded-lg border border-[#e2e6e3] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <p className="text-xs font-medium text-[#5d6c65]">Published Modules</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">{literacyModules.length}</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-[#5d6c65]">Completed By You</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#15803d]">{completedCount}</p>
          </div>
          <div className="p-5">
            <p className="text-xs font-medium text-[#5d6c65]">Completion Rate</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">
              {literacyModules.length > 0 ? Math.round((completedCount / literacyModules.length) * 100) : 0}%
            </p>
          </div>
        </div>

        {literacyModules.length === 0 ? (
          <div className="rounded-lg border border-[#e2e6e3] bg-white p-12 text-center">
            <p className="text-sm font-medium text-[#14201b]">No literacy lessons created yet</p>
            <p className="mt-1 text-xs text-[#5d6c65]">Add your chama's first workshop or coaching session to track member completion.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {literacyModules.map((mod) => {
              const prog = literacyProgress[mod.id];
              const isDone = prog?.status === 'COMPLETED';
              return (
                <article key={mod.id} className="flex flex-col justify-between rounded-lg border border-[#e2e6e3] bg-white p-5">
                  <div>
                    <p className="text-xs text-[#5d6c65]">
                      {mod.track} · {mod.durationMinutes} min
                      {mod.facilitator ? ` · ${mod.facilitator}` : ''}
                    </p>
                    <h2 className="mt-1.5 text-base font-semibold text-[#14201b]">{mod.title}</h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#4a5952]">{mod.summary}</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-[#ecefeb] pt-3.5 text-xs">
                    <span className={isDone ? 'font-semibold text-[#15803d]' : 'text-[#5d6c65]'}>
                      {isDone ? 'Completed' : prog?.status === 'IN_PROGRESS' ? 'In progress' : 'Not started'}
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        wrap(
                          () => saveLiteracyProgress(uid, chama.id, mod.id, isDone ? 'IN_PROGRESS' : 'COMPLETED'),
                          isDone ? 'Lesson reopened.' : 'Lesson marked completed.'
                        )
                      }
                      className="font-semibold text-[#0f4c3a] hover:underline"
                    >
                      {isDone ? 'Reopen Lesson' : 'Mark Completed'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <Modal open={open} onClose={() => setOpen(false)} title="Create Financial Literacy Lesson">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              wrap(
                () =>
                  createLiteracyModule(chama.id, uid, {
                    title: litTitle,
                    track: litTrack,
                    summary: litSummary,
                    facilitator: litFacilitator,
                    durationMinutes: Number(litDuration),
                  }),
                'Literacy lesson added.'
              );
              setLitTitle('');
              setLitSummary('');
              setLitFacilitator('');
            }}
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Lesson Title</label>
              <input type="text" required value={litTitle} onChange={(e) => setLitTitle(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Track</label>
                <select value={litTrack} onChange={(e) => setLitTrack(e.target.value as LiteracyModuleDoc['track'])} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                  <option value="Resource Pooling">Resource Pooling</option>
                  <option value="Investing">Investing</option>
                  <option value="Credit & Loans">Credit & Loans</option>
                  <option value="Bookkeeping">Bookkeeping</option>
                  <option value="Welfare Planning">Welfare Planning</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Duration (Minutes)</label>
                <input type="number" required min={5} max={600} value={litDuration} onChange={(e) => setLitDuration(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Facilitator (optional)</label>
              <input type="text" value={litFacilitator} onChange={(e) => setLitFacilitator(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Lesson Summary & Key Takeaways</label>
              <textarea required rows={4} minLength={3} value={litSummary} onChange={(e) => setLitSummary(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
              <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Save Lesson</button>
            </div>
          </form>
        </Modal>
      </div>
    );
  }

  // --- Microfinance Research & Development ---
  const totalSamples = researchStudies.reduce((a, s) => a + s.sampleSize, 0);
  const withRepay = researchStudies.filter((s) => typeof s.repaymentRatePct === 'number');
  const avgRepay = withRepay.length
    ? Math.round(withRepay.reduce((a, s) => a + (s.repaymentRatePct || 0), 0) / withRepay.length)
    : 0;
  const chartData = researchStudies.slice(0, 8).map((s) => ({
    region: s.region.slice(0, 12),
    repayment: s.repaymentRatePct ?? 0,
    mobileMoney: s.mobileMoneyUsagePct ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#14201b]">Microfinance Research & Development</h1>
          <p className="mt-1 text-sm text-[#5d6c65]">
            Record field insights and empirical data on informal financial economies to guide policy and interventions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {researchStudies.length > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadCSV(
                  `${chama.name.toLowerCase().replace(/\s+/g, '-')}-research.csv`,
                  ['Title', 'Theme', 'Region', 'Sample Size', 'Repayment %', 'Mobile Money %', 'Finding', 'Recommendation'],
                  researchStudies.map((s) => [
                    s.title,
                    s.theme,
                    s.region,
                    s.sampleSize,
                    s.repaymentRatePct ?? '',
                    s.mobileMoneyUsagePct ?? '',
                    s.keyFinding,
                    s.recommendation || '',
                  ])
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-[#d7ddd9] bg-white px-3 py-2 text-xs font-medium text-[#2c3b34]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0a3528]"
          >
            <Plus className="h-3.5 w-3.5" /> Log Field Study
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[#ecefeb] rounded-lg border border-[#e2e6e3] bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Studies Recorded</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">{researchStudies.length}</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Total Respondents</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#14201b]">{totalSamples.toLocaleString()}</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-[#5d6c65]">Avg Repayment Rate</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#0f4c3a]">
            {withRepay.length > 0 ? `${avgRepay}%` : '—'}
          </p>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="rounded-lg border border-[#e2e6e3] bg-white p-5">
          <h2 className="text-base font-semibold text-[#14201b]">Regional Field Indicators</h2>
          <p className="text-xs text-[#5d6c65]">Repayment rate vs mobile money adoption (%) across logged studies</p>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#ecefeb" />
                <XAxis dataKey="region" tick={{ fill: '#5d6c65', fontSize: 12 }} axisLine={{ stroke: '#e2e6e3' }} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#5d6c65', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="repayment" name="Repayment %" fill="#0f4c3a" radius={[3, 3, 0, 0]} />
                <Bar dataKey="mobileMoney" name="Mobile Money %" fill="#73a190" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {researchStudies.length === 0 ? (
        <div className="rounded-lg border border-[#e2e6e3] bg-white p-12 text-center">
          <p className="text-sm font-medium text-[#14201b]">No field research studies logged yet</p>
          <p className="mt-1 text-xs text-[#5d6c65]">Document surveys, repayment observations, and policy recommendations for the unbanked.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {researchStudies.map((study) => (
            <article key={study.id} className="rounded-lg border border-[#e2e6e3] bg-white p-5">
              <p className="text-xs text-[#5d6c65]">
                {study.theme} · {study.region} · Sample n={study.sampleSize}
                {typeof study.repaymentRatePct === 'number' ? ` · Repayment ${study.repaymentRatePct}%` : ''}
                {typeof study.mobileMoneyUsagePct === 'number' ? ` · Mobile money ${study.mobileMoneyUsagePct}%` : ''}
              </p>
              <h2 className="mt-1.5 text-base font-semibold text-[#14201b]">{study.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4a5952]">{study.keyFinding}</p>
              {study.recommendation && (
                <p className="mt-3 border-t border-[#ecefeb] pt-3 text-xs text-[#2c3b34]">
                  <span className="font-semibold">Recommendation:</span> {study.recommendation}
                </p>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Log Microfinance Field Study" widthClass="max-w-xl">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            wrap(
              () =>
                createResearchStudy(chama.id, uid, {
                  title: resTitle,
                  theme: resTheme,
                  region: resRegion,
                  sampleSize: Number(resSample),
                  repaymentRatePct: resRepay !== '' ? Number(resRepay) : undefined,
                  mobileMoneyUsagePct: resMobile !== '' ? Number(resMobile) : undefined,
                  keyFinding: resFinding,
                  recommendation: resRec,
                }),
              'Field study saved.'
            );
            setResTitle('');
            setResSample('');
            setResRepay('');
            setResMobile('');
            setResFinding('');
            setResRec('');
          }}
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Study Title</label>
            <input type="text" required value={resTitle} onChange={(e) => setResTitle(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Research Theme</label>
              <select value={resTheme} onChange={(e) => setResTheme(e.target.value as ResearchStudyDoc['theme'])} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm">
                <option value="Savings Behavior">Savings Behavior</option>
                <option value="Credit Risk">Credit Risk</option>
                <option value="Digital Payments">Digital Payments</option>
                <option value="Welfare Resilience">Welfare Resilience</option>
                <option value="Gender & Youth Access">Gender & Youth Access</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">County / Region</label>
              <input type="text" required value={resRegion} onChange={(e) => setResRegion(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Sample Size</label>
              <input type="number" required min={1} value={resSample} onChange={(e) => setResSample(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Repayment %</label>
              <input type="number" min={0} max={100} value={resRepay} onChange={(e) => setResRepay(e.target.value)} placeholder="Optional" className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Mobile Money %</label>
              <input type="number" min={0} max={100} value={resMobile} onChange={(e) => setResMobile(e.target.value)} placeholder="Optional" className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 font-mono text-sm" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Key Field Finding</label>
            <textarea required rows={3} minLength={5} value={resFinding} onChange={(e) => setResFinding(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#3a4a43]">Policy / Intervention Recommendation (optional)</label>
            <textarea rows={2} value={resRec} onChange={(e) => setResRec(e.target.value)} className="w-full rounded-md border border-[#d7ddd9] px-3 py-2 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-[#d7ddd9] px-4 py-2 text-xs font-medium">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white">Save Study</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
