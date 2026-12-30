import { ASSETS } from '../assets';

interface LandingViewProps {
  onSignIn: () => void;
  authLoading: boolean;
  authError: string;
}

const SERVICES = [
  {
    index: '01.',
    id: 'chama-management',
    title: 'Chama Management Systems',
    body: 'Employ trust, efficiency, reliability, and cost-effectiveness with our table banking system. Automate loan tracking, member registers, and meeting schedules.',
    capabilities: 'Member registers · Automated contribution ledgers · Loan & guarantor schedules · Meeting minutes & fines',
  },
  {
    index: '02.',
    id: 'merry-go-round',
    title: 'Merry-Go-Round',
    body: 'Organize and execute a seamless rotational fund. Direct disbursements to member M-PESA accounts, zero ledger costs, and automated turn queues.',
    capabilities: 'Turn queue scheduling · Zero ledger fees · Direct M-PESA disbursement logging · Cycle completion tracking',
  },
  {
    index: '03.',
    id: 'social-welfare',
    title: 'Social Welfare Management',
    body: 'Get a transparent welfare system tailored for contemporary needs. Manage benevolent contributions, medical emergency funds, and member claims easily.',
    capabilities: 'Dedicated welfare ledger · Hospital, funeral & maternity claims · Committee approvals · Payout audit trail',
  },
  {
    index: '04.',
    id: 'financial-literacy',
    title: 'Financial Literacy Program',
    body: 'Practical lessons and coaching equipping groups and individuals with the knowledge to pool resources, invest wisely, and manage finances sustainably.',
    capabilities: 'Structured group lessons · Facilitator tracking · Member completion notes · Resource pooling & investing tracks',
  },
  {
    index: '05.',
    id: 'research-development',
    title: 'Microfinance Research & Development',
    body: 'Actionable field insights and data on informal financial economies, enabling organizations to design effective policies and interventions for the unbanked.',
    capabilities: 'Field observation logs · Regional repayment metrics · Mobile-money adoption tracking · CSV research exports',
  },
];

export function LandingView({ onSignIn, authLoading, authError }: LandingViewProps) {
  return (
    <div className="min-h-screen bg-[#f7f8f7] text-[#14201b]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#e2e6e3] bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 font-[var(--font-display)] text-lg font-bold tracking-tight text-[#0f4c3a]"
          >
            Hauzral
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#4a5952] md:flex" aria-label="Services">
            <a href="#chama-management" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#14201b]">
              Table Banking
            </a>
            <a href="#merry-go-round" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#14201b]">
              Merry-Go-Round
            </a>
            <a href="#social-welfare" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#14201b]">
              Welfare
            </a>
            <a href="#financial-literacy" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#14201b]">
              Literacy
            </a>
            <a href="#research-development" className="whitespace-nowrap shrink-0 transition-colors hover:text-[#14201b]">
              Research
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              disabled={authLoading}
              onClick={onSignIn}
              className="whitespace-nowrap shrink-0 rounded-md bg-[#0f4c3a] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0a3528] disabled:opacity-50"
            >
              {authLoading ? 'Signing in...' : 'Sign in with Google'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-8 px-6 py-12 lg:grid-cols-12 lg:py-16">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-medium text-[#0f4c3a]">
              Multi-Chama Financial Platform · East Africa
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight text-[#14201b] sm:text-5xl">
              Trusted infrastructure for every chama, table bank, and welfare group.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4a5952]">
              Create an isolated workspace for your chama or join your group with an invite code. Every member register, contribution ledger, rotational payout, loan, welfare claim, literacy track, and field study belongs solely to your group.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignIn}
                className="whitespace-nowrap rounded-md bg-[#0f4c3a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0a3528] disabled:opacity-50"
              >
                {authLoading ? 'Connecting...' : 'Create or Join a Chama'}
              </button>
              <a
                href="#services"
                className="whitespace-nowrap rounded-md border border-[#d0d8d3] bg-white px-5 py-2.5 text-sm font-medium text-[#14201b] transition-colors hover:bg-[#f1f4f2]"
              >
                Explore Services
              </a>
            </div>
            {authError && (
              <p className="mt-3 text-xs font-medium text-[#b91c1c]">{authError}</p>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="h-full overflow-hidden rounded-lg border border-[#e2e6e3] bg-white">
              <img
                src={ASSETS.nairobiBanner}
                alt="Nairobi financial district skyline at morning light"
                referrerPolicy="no-referrer"
                className="h-72 w-full object-cover object-center lg:h-full"
              />
            </div>
          </div>
        </section>

        {/* Core Services */}
        <section id="services" className="border-t border-[#e2e6e3] bg-white py-16">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-[#14201b] sm:text-3xl">
                Five core services for community finance
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5d6c65]">
                Every workspace starts clean with zero sample data—ready for real group records, member governance, and transparent M-PESA workflows.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map((svc) => (
                <article
                  key={svc.id}
                  id={svc.id}
                  className="flex flex-col justify-between rounded-lg border border-[#e2e6e3] bg-[#fbfcfb] p-6"
                >
                  <div>
                    <h3 className="text-base font-semibold text-[#14201b]">
                      <span className="mr-2 font-mono text-sm font-medium text-[#0f4c3a]">{svc.index}</span>
                      {svc.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#4a5952]">{svc.body}</p>
                  </div>
                  <p className="mt-5 border-t border-[#e8ece9] pt-3.5 text-xs leading-relaxed text-[#5d6c65]">
                    {svc.capabilities}
                  </p>
                </article>
              ))}

              <div className="flex flex-col justify-between overflow-hidden rounded-lg border border-[#e2e6e3] bg-[#0f4c3a] p-6 text-white">
                <div>
                  <h3 className="text-lg font-semibold leading-snug">
                    Ready to onboard your group?
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#d7e6e0]">
                    Sign in with Google to launch a dedicated workspace, invite members with a secure group code, and keep every ledger auditable.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onSignIn}
                  className="mt-6 w-full whitespace-nowrap rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-[#0f4c3a] transition-colors hover:bg-[#edf3f0] disabled:opacity-50"
                >
                  Launch Your Chama
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Field Operations Strip */}
        <section className="mx-auto grid max-w-[1200px] grid-cols-1 items-stretch gap-8 px-6 py-16 lg:grid-cols-12">
          <div className="overflow-hidden rounded-lg border border-[#e2e6e3] lg:col-span-5">
            <img
              src={ASSETS.kiambuLand}
              alt="Aerial view of community land holdings in Kenya"
              referrerPolicy="no-referrer"
              className="h-64 w-full object-cover lg:h-full"
            />
          </div>
          <div className="flex flex-col justify-center lg:col-span-7">
            <h2 className="text-2xl font-semibold tracking-tight text-[#14201b]">
              Built for isolated, verifiable group records
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#4a5952]">
              Each chama operates inside its own authenticated workspace. Access to member registers, contribution ledgers, merry-go-round queues, loan schedules, welfare claims, literacy programs, and research findings is restricted strictly to verified members who hold the group's active invite code.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#e2e6e3] pt-6 sm:grid-cols-3">
              <div>
                <p className="text-sm font-semibold text-[#14201b]">Invite-only access</p>
                <p className="mt-1 text-xs text-[#5d6c65]">Only members with your active code can join your chama.</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#14201b]">Zero ledger fees</p>
                <p className="mt-1 text-xs text-[#5d6c65]">Record table banking and M-PESA receipts without overhead.</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-[#14201b]">CSV statements</p>
                <p className="mt-1 text-xs text-[#5d6c65]">Export contribution ledgers and research studies anytime.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e2e6e3] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-xs text-[#5d6c65]">
          <p>© {new Date().getFullYear()} Hauzral Technologies · Multi-Chama Platform</p>
          <button
            type="button"
            onClick={onSignIn}
            className="font-medium text-[#0f4c3a] hover:underline"
          >
            Sign in to workspace
          </button>
        </div>
      </footer>
    </div>
  );
}
