export type WorkspaceTab =
  | 'overview'
  | 'members'
  | 'contributions'
  | 'merry-go-round'
  | 'loans'
  | 'welfare'
  | 'meetings'
  | 'literacy'
  | 'research';

export type MemberRole = 'Chairperson' | 'Treasurer' | 'Secretary' | 'Member';
export type CurrencyCode = 'KES' | 'UGX' | 'TZS' | 'USD';

export interface UserChamaMembership {
  chamaId: string;
  chamaName: string;
  role: MemberRole;
  county?: string;
  inviteCode?: string;
  joinedAt?: unknown;
}

export interface ChamaDoc {
  id: string;
  name: string;
  county: string;
  currency: CurrencyCode;
  paybill?: string;
  accountCode?: string;
  monthlyTarget: number;
  welfareTarget: number;
  inviteCode: string;
  ownerId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChamaMember {
  memberId: string;
  fullName: string;
  phone?: string;
  role: MemberRole;
  monthlyTarget: number;
  status: 'ACTIVE' | 'INACTIVE';
  linkedUid?: string;
  inviteCode?: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface ContributionDoc {
  id: string;
  memberId: string;
  memberName: string;
  period: string;
  fund: 'TABLE_BANKING' | 'WELFARE' | 'FINE';
  amount: number;
  channel: 'M-PESA Paybill' | 'M-PESA STK' | 'Bank Transfer' | 'Cash';
  reference: string;
  status: 'PAID' | 'PARTIAL' | 'PENDING';
  note?: string;
  recordedBy: string;
  createdAt?: unknown;
}

export interface MerryGoRoundDoc {
  id: string;
  position: number;
  memberId: string;
  memberName: string;
  phone?: string;
  amount: number;
  scheduledDate: string;
  status: 'QUEUED' | 'NEXT' | 'DISBURSED';
  reference: string;
  createdBy: string;
}

export interface LoanDoc {
  id: string;
  memberId: string;
  memberName: string;
  amount: number;
  amountRepaid: number;
  interestRate: number;
  termMonths: number;
  aiScore: number;
  guarantorNames?: string;
  purpose: string;
  dueDate: string;
  status: 'ACTIVE' | 'REPAID' | 'REJECTED';
  createdBy: string;
}

export interface WelfareClaimDoc {
  id: string;
  memberId: string;
  memberName: string;
  category: 'Hospital' | 'Funeral' | 'Maternity' | 'Emergency';
  amount: number;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'DISBURSED' | 'REJECTED';
  reference: string;
  createdBy: string;
}

export interface MeetingDoc {
  id: string;
  title: string;
  scheduledDate: string;
  location: string;
  agenda?: string;
  fineLate: number;
  fineAbsent: number;
  attendeeCount: number;
  finesTotal: number;
  status: 'SCHEDULED' | 'COMPLETED';
  createdBy: string;
}

export interface LiteracyModuleDoc {
  id: string;
  title: string;
  track: 'Resource Pooling' | 'Investing' | 'Credit & Loans' | 'Bookkeeping' | 'Welfare Planning';
  summary: string;
  facilitator?: string;
  durationMinutes: number;
  createdBy: string;
}

export interface LiteracyProgressDoc {
  id: string;
  moduleId: string;
  chamaId: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  notes?: string;
}

export interface ResearchStudyDoc {
  id: string;
  title: string;
  theme: 'Savings Behavior' | 'Credit Risk' | 'Digital Payments' | 'Welfare Resilience' | 'Gender & Youth Access';
  region: string;
  sampleSize: number;
  repaymentRatePct?: number;
  mobileMoneyUsagePct?: number;
  keyFinding: string;
  recommendation?: string;
  recordedBy: string;
}

export interface ChamaWorkspaceData {
  chama: ChamaDoc;
  members: ChamaMember[];
  contributions: ContributionDoc[];
  merryGoRound: MerryGoRoundDoc[];
  loans: LoanDoc[];
  welfareClaims: WelfareClaimDoc[];
  meetings: MeetingDoc[];
  literacyModules: LiteracyModuleDoc[];
  literacyProgress: Record<string, LiteracyProgressDoc>;
  researchStudies: ResearchStudyDoc[];
}

export interface RiskProfile {
  transaction_frequency: number;
  repayment_rate: number;
  income_consistency: number;
}

export interface RiskDecision {
  approved: boolean;
  interest?: number;
  score: number;
}
