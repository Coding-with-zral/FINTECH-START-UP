import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ChamaDoc,
  ChamaMember,
  ChamaWorkspaceData,
  ContributionDoc,
  CurrencyCode,
  LiteracyModuleDoc,
  LiteracyProgressDoc,
  LoanDoc,
  MeetingDoc,
  MemberRole,
  MerryGoRoundDoc,
  ResearchStudyDoc,
  UserChamaMembership,
  WelfareClaimDoc,
} from '../types';

function makeId(prefix: string): string {
  const random = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return `${prefix}-${random}`;
}

export function generateInviteCode(name: string): string {
  const clean = name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'CHMA';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${clean}-${suffix}`;
}

function trimMax(value: string | undefined, max: number): string {
  return (value || '').trim().slice(0, max);
}

export async function ensureUserProfile(user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: trimMax(user.displayName || user.email?.split('@')[0] || 'Member', 120),
        email: trimMax(user.email || '', 200),
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function listUserChamas(uid: string): Promise<UserChamaMembership[]> {
  const path = `users/${uid}/chamaMemberships`;
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => d.data() as UserChamaMembership);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createChamaWorkspace(
  user: User,
  input: {
    name: string;
    county: string;
    currency: CurrencyCode;
    monthlyTarget: number;
    welfareTarget: number;
    paybill?: string;
    accountCode?: string;
    phone?: string;
  }
): Promise<UserChamaMembership> {
  const chamaId = makeId('ch');
  const inviteCode = generateInviteCode(input.name);
  const safeName = trimMax(input.name, 120);
  const safeCounty = trimMax(input.county, 80);

  const chamaPayload: Record<string, unknown> = {
    name: safeName,
    county: safeCounty,
    currency: input.currency,
    monthlyTarget: Math.max(0, Number(input.monthlyTarget) || 0),
    welfareTarget: Math.max(0, Number(input.welfareTarget) || 0),
    inviteCode,
    ownerId: user.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.paybill?.trim()) chamaPayload.paybill = trimMax(input.paybill, 24);
  if (input.accountCode?.trim()) chamaPayload.accountCode = trimMax(input.accountCode, 40);

  const memberPayload: Record<string, unknown> = {
    memberId: user.uid,
    fullName: trimMax(user.displayName || user.email?.split('@')[0] || 'Chairperson', 120),
    role: 'Chairperson' as MemberRole,
    monthlyTarget: Math.max(0, Number(input.monthlyTarget) || 0),
    status: 'ACTIVE',
    linkedUid: user.uid,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  };
  if (input.phone?.trim()) memberPayload.phone = trimMax(input.phone, 24);

  const membershipPayload = {
    chamaId,
    chamaName: safeName,
    role: 'Chairperson' as MemberRole,
    county: safeCounty,
    inviteCode,
    joinedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'chamas', chamaId), chamaPayload);
    batch.set(doc(db, 'inviteCodes', inviteCode), {
      code: inviteCode,
      chamaId,
      chamaName: safeName,
      ownerId: user.uid,
      active: true,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, 'chamas', chamaId, 'members', user.uid), memberPayload);
    batch.set(doc(db, 'users', user.uid, 'chamaMemberships', chamaId), membershipPayload);
    await batch.commit();
    return {
      chamaId,
      chamaName: safeName,
      role: 'Chairperson',
      county: safeCounty,
      inviteCode,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `chamas/${chamaId}`);
  }
}

export async function joinChamaByCode(
  user: User,
  rawCode: string,
  phone?: string
): Promise<UserChamaMembership> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '');
  if (code.length < 4) {
    throw new Error('Enter a valid invite code (for example, KPC-4829).');
  }

  let inviteData: { code: string; chamaId: string; chamaName: string; active: boolean } | null = null;
  try {
    const inviteSnap = await getDoc(doc(db, 'inviteCodes', code));
    if (!inviteSnap.exists()) {
      throw new Error('Invite code not found. Double-check with your chama chairperson.');
    }
    inviteData = inviteSnap.data() as { code: string; chamaId: string; chamaName: string; active: boolean };
    if (!inviteData.active) {
      throw new Error('This invite code is no longer active.');
    }
  } catch (err) {
    if (err instanceof Error && (err.message.includes('not found') || err.message.includes('no longer active'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, `inviteCodes/${code}`);
  }

  const { chamaId, chamaName } = inviteData!;
  const memberPayload: Record<string, unknown> = {
    memberId: user.uid,
    fullName: trimMax(user.displayName || user.email?.split('@')[0] || 'Member', 120),
    role: 'Member' as MemberRole,
    monthlyTarget: 0,
    status: 'ACTIVE',
    linkedUid: user.uid,
    inviteCode: code,
    createdBy: user.uid,
    createdAt: serverTimestamp(),
  };
  if (phone?.trim()) memberPayload.phone = trimMax(phone, 24);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'chamas', chamaId, 'members', user.uid), memberPayload);
    batch.set(doc(db, 'users', user.uid, 'chamaMemberships', chamaId), {
      chamaId,
      chamaName,
      role: 'Member',
      inviteCode: code,
      joinedAt: serverTimestamp(),
    });
    await batch.commit();
    return { chamaId, chamaName, role: 'Member', inviteCode: code };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `chamas/${chamaId}/members/${user.uid}`);
  }
}

export async function loadChamaWorkspace(chamaId: string, uid: string): Promise<ChamaWorkspaceData> {
  try {
    const [
      chamaSnap,
      membersSnap,
      contribSnap,
      mgrSnap,
      loansSnap,
      welfareSnap,
      meetingsSnap,
      literacySnap,
      progressSnap,
      researchSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'chamas', chamaId)),
      getDocs(query(collection(db, 'chamas', chamaId, 'members'), limit(200))),
      getDocs(query(collection(db, 'chamas', chamaId, 'contributions'), limit(250))),
      getDocs(query(collection(db, 'chamas', chamaId, 'merryGoRound'), limit(200))),
      getDocs(query(collection(db, 'chamas', chamaId, 'loans'), limit(150))),
      getDocs(query(collection(db, 'chamas', chamaId, 'welfareClaims'), limit(150))),
      getDocs(query(collection(db, 'chamas', chamaId, 'meetings'), limit(100))),
      getDocs(query(collection(db, 'chamas', chamaId, 'literacyModules'), limit(100))),
      getDocs(query(collection(db, 'users', uid, 'literacyProgress'), limit(200))),
      getDocs(query(collection(db, 'chamas', chamaId, 'researchStudies'), limit(100))),
    ]);

    if (!chamaSnap.exists()) {
      throw new Error('Chama workspace not found.');
    }

    const literacyProgress: Record<string, LiteracyProgressDoc> = {};
    for (const d of progressSnap.docs) {
      const data = d.data() as Omit<LiteracyProgressDoc, 'id'>;
      if (data.chamaId === chamaId) {
        literacyProgress[data.moduleId] = { id: d.id, ...data };
      }
    }

    return {
      chama: { id: chamaSnap.id, ...(chamaSnap.data() as Omit<ChamaDoc, 'id'>) },
      members: membersSnap.docs.map((d) => d.data() as ChamaMember),
      contributions: contribSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContributionDoc, 'id'>) })),
      merryGoRound: mgrSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<MerryGoRoundDoc, 'id'>) }))
        .sort((a, b) => a.position - b.position),
      loans: loansSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoanDoc, 'id'>) })),
      welfareClaims: welfareSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<WelfareClaimDoc, 'id'>) })),
      meetings: meetingsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MeetingDoc, 'id'>) })),
      literacyModules: literacySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LiteracyModuleDoc, 'id'>) })),
      literacyProgress,
      researchStudies: researchSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ResearchStudyDoc, 'id'>) })),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `chamas/${chamaId}`);
  }
}

export async function addChamaMember(
  chamaId: string,
  uid: string,
  input: { fullName: string; phone?: string; role: MemberRole; monthlyTarget: number }
): Promise<void> {
  const memberId = makeId('mem');
  const path = `chamas/${chamaId}/members/${memberId}`;
  const payload: Record<string, unknown> = {
    memberId,
    fullName: trimMax(input.fullName, 120),
    role: input.role,
    monthlyTarget: Math.max(0, Number(input.monthlyTarget) || 0),
    status: 'ACTIVE',
    createdBy: uid,
    createdAt: serverTimestamp(),
  };
  if (input.phone?.trim()) payload.phone = trimMax(input.phone, 24);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addContribution(
  chamaId: string,
  uid: string,
  input: {
    memberId: string;
    memberName: string;
    period: string;
    fund: 'TABLE_BANKING' | 'WELFARE' | 'FINE';
    amount: number;
    channel: 'M-PESA Paybill' | 'M-PESA STK' | 'Bank Transfer' | 'Cash';
    reference: string;
    status: 'PAID' | 'PARTIAL' | 'PENDING';
    note?: string;
  }
): Promise<void> {
  const id = makeId('con');
  const path = `chamas/${chamaId}/contributions/${id}`;
  const payload: Record<string, unknown> = {
    memberId: input.memberId,
    memberName: trimMax(input.memberName, 120),
    period: input.period,
    fund: input.fund,
    amount: Number(input.amount),
    channel: input.channel,
    reference: trimMax(input.reference || 'MANUAL', 48),
    status: input.status,
    recordedBy: uid,
    createdAt: serverTimestamp(),
  };
  if (input.note?.trim()) payload.note = trimMax(input.note, 240);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function addMerryGoRoundSlot(
  chamaId: string,
  uid: string,
  input: {
    position: number;
    memberId: string;
    memberName: string;
    phone?: string;
    amount: number;
    scheduledDate: string;
    status: 'QUEUED' | 'NEXT';
  }
): Promise<void> {
  const id = makeId('mgr');
  const path = `chamas/${chamaId}/merryGoRound/${id}`;
  const payload: Record<string, unknown> = {
    position: Math.max(1, Number(input.position)),
    memberId: input.memberId,
    memberName: trimMax(input.memberName, 120),
    amount: Number(input.amount),
    scheduledDate: trimMax(input.scheduledDate, 20),
    status: input.status,
    reference: 'PENDING',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.phone?.trim()) payload.phone = trimMax(input.phone, 24);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function markMerryGoRoundDisbursed(
  chamaId: string,
  entryId: string,
  reference: string
): Promise<void> {
  const path = `chamas/${chamaId}/merryGoRound/${entryId}`;
  try {
    await updateDoc(doc(db, path), {
      status: 'DISBURSED',
      reference: trimMax(reference, 48),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createLoanRecord(
  chamaId: string,
  uid: string,
  input: {
    memberId: string;
    memberName: string;
    amount: number;
    interestRate: number;
    termMonths: number;
    aiScore: number;
    guarantorNames?: string;
    purpose: string;
    dueDate: string;
    status: 'ACTIVE' | 'REJECTED';
  }
): Promise<void> {
  const id = makeId('ln');
  const path = `chamas/${chamaId}/loans/${id}`;
  const payload: Record<string, unknown> = {
    memberId: input.memberId,
    memberName: trimMax(input.memberName, 120),
    amount: Number(input.amount),
    amountRepaid: 0,
    interestRate: Number(input.interestRate),
    termMonths: Math.max(1, Math.min(60, Number(input.termMonths))),
    aiScore: Math.max(0, Math.min(100, Number(input.aiScore))),
    purpose: trimMax(input.purpose, 240),
    dueDate: trimMax(input.dueDate, 20),
    status: input.status,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.guarantorNames?.trim()) payload.guarantorNames = trimMax(input.guarantorNames, 240);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function recordLoanRepayment(
  chamaId: string,
  loan: LoanDoc,
  repayAmount: number
): Promise<void> {
  const path = `chamas/${chamaId}/loans/${loan.id}`;
  const nextRepaid = Math.min(loan.amount, loan.amountRepaid + Math.max(0, Number(repayAmount)));
  const nextStatus = nextRepaid >= loan.amount ? 'REPAID' : 'ACTIVE';
  try {
    await updateDoc(doc(db, path), {
      amountRepaid: nextRepaid,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createWelfareClaim(
  chamaId: string,
  uid: string,
  input: {
    memberId: string;
    memberName: string;
    category: 'Hospital' | 'Funeral' | 'Maternity' | 'Emergency';
    amount: number;
    description: string;
  }
): Promise<void> {
  const id = makeId('wf');
  const path = `chamas/${chamaId}/welfareClaims/${id}`;
  try {
    await setDoc(doc(db, path), {
      memberId: input.memberId,
      memberName: trimMax(input.memberName, 120),
      category: input.category,
      amount: Number(input.amount),
      description: trimMax(input.description, 500),
      status: 'PENDING',
      reference: 'PENDING',
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateWelfareClaim(
  chamaId: string,
  claimId: string,
  status: 'APPROVED' | 'DISBURSED' | 'REJECTED',
  reference = 'PROCESSED'
): Promise<void> {
  const path = `chamas/${chamaId}/welfareClaims/${claimId}`;
  try {
    await updateDoc(doc(db, path), {
      status,
      reference: trimMax(reference, 48),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createMeetingRecord(
  chamaId: string,
  uid: string,
  input: {
    title: string;
    scheduledDate: string;
    location: string;
    agenda?: string;
    fineLate: number;
    fineAbsent: number;
  }
): Promise<void> {
  const id = makeId('mtg');
  const path = `chamas/${chamaId}/meetings/${id}`;
  const payload: Record<string, unknown> = {
    title: trimMax(input.title, 160),
    scheduledDate: trimMax(input.scheduledDate, 20),
    location: trimMax(input.location, 160),
    fineLate: Math.max(0, Number(input.fineLate) || 0),
    fineAbsent: Math.max(0, Number(input.fineAbsent) || 0),
    attendeeCount: 0,
    finesTotal: 0,
    status: 'SCHEDULED',
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.agenda?.trim()) payload.agenda = trimMax(input.agenda, 600);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function completeMeetingRecord(
  chamaId: string,
  meetingId: string,
  attendeeCount: number,
  finesTotal: number
): Promise<void> {
  const path = `chamas/${chamaId}/meetings/${meetingId}`;
  try {
    await updateDoc(doc(db, path), {
      attendeeCount: Math.max(0, Number(attendeeCount) || 0),
      finesTotal: Math.max(0, Number(finesTotal) || 0),
      status: 'COMPLETED',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createLiteracyModule(
  chamaId: string,
  uid: string,
  input: {
    title: string;
    track: LiteracyModuleDoc['track'];
    summary: string;
    facilitator?: string;
    durationMinutes: number;
  }
): Promise<void> {
  const id = makeId('lit');
  const path = `chamas/${chamaId}/literacyModules/${id}`;
  const payload: Record<string, unknown> = {
    title: trimMax(input.title, 160),
    track: input.track,
    summary: trimMax(input.summary, 800),
    durationMinutes: Math.max(5, Math.min(600, Number(input.durationMinutes) || 30)),
    createdBy: uid,
    createdAt: serverTimestamp(),
  };
  if (input.facilitator?.trim()) payload.facilitator = trimMax(input.facilitator, 120);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteLiteracyModule(chamaId: string, moduleId: string): Promise<void> {
  const path = `chamas/${chamaId}/literacyModules/${moduleId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveLiteracyProgress(
  uid: string,
  chamaId: string,
  moduleId: string,
  status: 'IN_PROGRESS' | 'COMPLETED',
  notes?: string
): Promise<void> {
  const progressId = `${chamaId}_${moduleId}`.slice(0, 128);
  const path = `users/${uid}/literacyProgress/${progressId}`;
  const payload: Record<string, unknown> = {
    moduleId,
    chamaId,
    status,
    updatedAt: serverTimestamp(),
  };
  if (notes?.trim()) payload.notes = trimMax(notes, 500);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function createResearchStudy(
  chamaId: string,
  uid: string,
  input: {
    title: string;
    theme: ResearchStudyDoc['theme'];
    region: string;
    sampleSize: number;
    repaymentRatePct?: number;
    mobileMoneyUsagePct?: number;
    keyFinding: string;
    recommendation?: string;
  }
): Promise<void> {
  const id = makeId('res');
  const path = `chamas/${chamaId}/researchStudies/${id}`;
  const payload: Record<string, unknown> = {
    title: trimMax(input.title, 180),
    theme: input.theme,
    region: trimMax(input.region, 100),
    sampleSize: Math.max(1, Number(input.sampleSize) || 1),
    keyFinding: trimMax(input.keyFinding, 1000),
    recordedBy: uid,
    createdAt: serverTimestamp(),
  };
  if (input.repaymentRatePct !== undefined && !Number.isNaN(input.repaymentRatePct)) {
    payload.repaymentRatePct = Math.max(0, Math.min(100, Number(input.repaymentRatePct)));
  }
  if (input.mobileMoneyUsagePct !== undefined && !Number.isNaN(input.mobileMoneyUsagePct)) {
    payload.mobileMoneyUsagePct = Math.max(0, Math.min(100, Number(input.mobileMoneyUsagePct)));
  }
  if (input.recommendation?.trim()) payload.recommendation = trimMax(input.recommendation, 600);
  try {
    await setDoc(doc(db, path), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
