import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type TeamRole = 'editor' | 'viewer';
export type WorkspaceRole = 'owner' | TeamRole;
export type BrandAccessScope = 'all' | 'selected';

export interface WorkspaceMembership {
  id: string;
  workspaceId: string;
  ownerId: string;
  workspaceName: string;
  ownerName: string;
  memberEmail: string;
  memberUid: string;
  memberName: string;
  role: TeamRole;
  status: 'pending' | 'active' | 'revoked';
  brandAccessScope: BrandAccessScope;
  allowedBrandIds: string[];
  strictEmailMatch?: boolean;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
}

const VALID_BRAND_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export function sanitizeAllowedBrandIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (trimmed && VALID_BRAND_ID_REGEX.test(trimmed)) {
      unique.add(trimmed);
      if (unique.size >= 60) break;
    }
  }
  return Array.from(unique);
}

// 30 days invite link validity (minus 1 hour buffer so server-side <= 30d rule never rejects due to clock skew)
const INVITE_TTL_MS = 29 * 24 * 60 * 60 * 1000 + 23 * 60 * 60 * 1000;

const membershipCreatedAtCache = new Map<string, Timestamp>();

function clampStr(value: unknown, maxLen: number, fallback = ''): string {
  const s = typeof value === 'string' ? value.trim() : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function tsToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string' && value.trim()) return value;
  return new Date().toISOString();
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

const INVITE_ID_REGEX = /^inv_[a-zA-Z0-9]{20,64}$/;

export function isValidInviteTokenId(id: string | null | undefined): boolean {
  return typeof id === 'string' && INVITE_ID_REGEX.test(id.trim());
}

export function generateInviteMembershipId(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(28);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `inv_${suffix}`;
}

export function buildMembershipId(ownerUid: string, memberEmail: string): string {
  const cleanOwner = ownerUid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
  const cleanEmail = normalizeEmail(memberEmail)
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);
  return `m_${cleanOwner}_${cleanEmail}`.slice(0, 120);
}

function mapMembershipDoc(id: string, d: Record<string, unknown>): WorkspaceMembership {
  if (d.createdAt instanceof Timestamp) {
    membershipCreatedAtCache.set(id, d.createdAt);
  }
  const brandAccessScope: BrandAccessScope =
    d.brandAccessScope === 'selected' ? 'selected' : 'all';
  const allowedBrandIds = sanitizeAllowedBrandIds(d.allowedBrandIds);
  return {
    id: String(d.id || id),
    workspaceId: String(d.workspaceId || d.ownerId || ''),
    ownerId: String(d.ownerId || ''),
    workspaceName: String(d.workspaceName || 'Workspace Tim'),
    ownerName: String(d.ownerName || 'Pemilik Workspace'),
    memberEmail: String(d.memberEmail || ''),
    memberUid: String(d.memberUid || ''),
    memberName: String(d.memberName || ''),
    role: d.role === 'viewer' ? 'viewer' : 'editor',
    status:
      d.status === 'active' || d.status === 'revoked' ? d.status : 'pending',
    brandAccessScope,
    allowedBrandIds,
    strictEmailMatch:
      typeof d.strictEmailMatch === 'boolean' ? d.strictEmailMatch : false,
    expiresAt: d.expiresAt ? tsToIso(d.expiresAt) : undefined,
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

export function isInviteExpired(invite: Pick<WorkspaceMembership, 'expiresAt'>): boolean {
  if (!invite.expiresAt) return false;
  const ms = Date.parse(invite.expiresAt);
  return Number.isFinite(ms) && ms <= Date.now();
}

export function subscribeOwnedTeamMemberships(
  ownerUid: string,
  onUpdate: (members: WorkspaceMembership[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'workspaceMemberships';
  const q = query(collection(db, 'workspaceMemberships'), where('ownerId', '==', ownerUid));
  return onSnapshot(
    q,
    (snap) => {
      const list: WorkspaceMembership[] = [];
      snap.forEach((docSnap) => {
        const mapped = mapMembershipDoc(docSnap.id, docSnap.data());
        if (mapped.status !== 'revoked') {
          list.push(mapped);
        }
      });
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onUpdate(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeIncomingTeamMemberships(
  params: { userUid: string; userEmail?: string | null },
  onUpdate: (memberships: WorkspaceMembership[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'workspaceMemberships';
  const byUidMap = new Map<string, WorkspaceMembership>();
  const byEmailMap = new Map<string, WorkspaceMembership>();
  const unsubs: Unsubscribe[] = [];

  const emitMerged = () => {
    const merged = new Map<string, WorkspaceMembership>();
    for (const [id, item] of byEmailMap.entries()) {
      merged.set(id, item);
    }
    for (const [id, item] of byUidMap.entries()) {
      merged.set(id, item);
    }
    const list = Array.from(merged.values()).filter((m) => m.status !== 'revoked');
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    onUpdate(list);
  };

  // 1. Always subscribe by memberUid (works for every Google account even when JWT omits email)
  const uidQuery = query(
    collection(db, 'workspaceMemberships'),
    where('memberUid', '==', params.userUid)
  );
  unsubs.push(
    onSnapshot(
      uidQuery,
      (snap) => {
        byUidMap.clear();
        snap.forEach((docSnap) => {
          const mapped = mapMembershipDoc(docSnap.id, docSnap.data());
          if (mapped.status !== 'revoked') {
            byUidMap.set(mapped.id, mapped);
          }
        });
        emitMerged();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch (wrapped) {
          onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  // 2. Also subscribe by memberEmail (automatically discovers email-matched pending invites when JWT includes email)
  const normalized = params.userEmail ? normalizeEmail(params.userEmail) : '';
  if (normalized) {
    const emailQuery = query(
      collection(db, 'workspaceMemberships'),
      where('memberEmail', '==', normalized)
    );
    unsubs.push(
      onSnapshot(
        emailQuery,
        (snap) => {
          byEmailMap.clear();
          snap.forEach((docSnap) => {
            const mapped = mapMembershipDoc(docSnap.id, docSnap.data());
            if (mapped.status !== 'revoked') {
              byEmailMap.set(mapped.id, mapped);
            }
          });
          emitMerged();
        },
        () => {
          // Accounts without JWT email claim rely on memberUid + 1-click invite link; emit merged UID memberships cleanly
          byEmailMap.clear();
          emitMerged();
        }
      )
    );
  }

  return () => {
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

export async function fetchAllWorkspaceMembershipsAdmin(): Promise<WorkspaceMembership[]> {
  const path = 'workspaceMemberships';
  try {
    const snap = await getDocs(query(collection(db, 'workspaceMemberships'), limit(250)));
    const list: WorkspaceMembership[] = [];
    snap.forEach((docSnap) => {
      const mapped = mapMembershipDoc(docSnap.id, docSnap.data());
      if (mapped.status !== 'revoked') {
        list.push(mapped);
      }
    });
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export type InviteLookupResult =
  | { status: 'pending'; invite: WorkspaceMembership }
  | { status: 'already_active_self'; invite: WorkspaceMembership }
  | { status: 'already_active_other'; invite: WorkspaceMembership }
  | { status: 'expired'; invite: WorkspaceMembership }
  | { status: 'revoked'; invite: WorkspaceMembership }
  | { status: 'permission_denied'; errorCode: string }
  | { status: 'not_found' }
  | { status: 'invalid_format' };

export async function lookupWorkspaceInviteById(
  inviteId: string,
  currentUserUid?: string
): Promise<InviteLookupResult> {
  const cleanId = inviteId.trim();
  if (!isValidInviteTokenId(cleanId)) {
    return { status: 'invalid_format' };
  }
  const path = `workspaceMemberships/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'workspaceMemberships', cleanId));
    if (!snap.exists()) {
      return { status: 'not_found' };
    }
    const mapped = mapMembershipDoc(snap.id, snap.data());
    if (mapped.status === 'active') {
      if (currentUserUid && mapped.memberUid === currentUserUid) {
        return { status: 'already_active_self', invite: mapped };
      }
      return { status: 'already_active_other', invite: mapped };
    }
    if (mapped.status === 'revoked') {
      return { status: 'revoked', invite: mapped };
    }
    if (isInviteExpired(mapped)) {
      return { status: 'expired', invite: mapped };
    }
    return { status: 'pending', invite: mapped };
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    const msg = err instanceof Error ? err.message : String(err ?? '');
    console.warn(`Could not read invite ${path}:`, err);
    if (
      code.includes('permission-denied') ||
      msg.includes('permission-denied') ||
      msg.includes('Missing or insufficient permissions')
    ) {
      return { status: 'permission_denied', errorCode: code || 'permission-denied' };
    }
    return { status: 'not_found' };
  }
}

export async function fetchPendingInviteById(
  inviteId: string
): Promise<WorkspaceMembership | null> {
  const res = await lookupWorkspaceInviteById(inviteId);
  return res.status === 'pending' ? res.invite : null;
}

export async function inviteTeamMember(params: {
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  workspaceName: string;
  memberEmail: string;
  memberName?: string;
  role: TeamRole;
  brandAccessScope?: BrandAccessScope;
  allowedBrandIds?: string[];
  strictEmailMatch?: boolean;
  existingMembers?: WorkspaceMembership[];
}): Promise<WorkspaceMembership> {
  const normalizedTarget = normalizeEmail(params.memberEmail);
  if (!isValidEmailAddress(normalizedTarget)) {
    throw new Error('Format email Google asisten tidak valid.');
  }
  if (normalizedTarget === normalizeEmail(params.ownerEmail)) {
    throw new Error('Anda tidak perlu mengundang email pemilik workspace sendiri.');
  }

  const brandAccessScope: BrandAccessScope =
    params.brandAccessScope === 'selected' ? 'selected' : 'all';
  const allowedBrandIds =
    brandAccessScope === 'selected' ? sanitizeAllowedBrandIds(params.allowedBrandIds) : [];
  if (brandAccessScope === 'selected' && allowedBrandIds.length === 0) {
    throw new Error(
      'Pilih minimal 1 Brand Brain yang boleh diakses asisten, atau ubah cakupan ke "Semua Brand".'
    );
  }

  const duplicate = (params.existingMembers ?? []).find(
    (m) =>
      normalizeEmail(m.memberEmail) === normalizedTarget &&
      m.status !== 'revoked' &&
      !(m.status === 'pending' && isInviteExpired(m))
  );
  if (duplicate) {
    if (duplicate.status === 'active') {
      throw new Error(
        `Akun ${normalizedTarget} sudah aktif tergabung di workspace ini. Klik "Salin Link" atau "Undang Ulang" pada baris anggota di bawah.`
      );
    }
    throw new Error(
      `Undangan untuk ${normalizedTarget} sudah ada di daftar. Klik "Salin Link", "Pesan WA", atau "Link Baru" pada baris mereka di bawah.`
    );
  }

  const membershipId = generateInviteMembershipId();
  const path = `workspaceMemberships/${membershipId}`;
  const ref = doc(db, 'workspaceMemberships', membershipId);

  const safeWorkspaceName = clampStr(params.workspaceName, 120, 'Workspace Studio') || 'Workspace Studio';
  const safeOwnerName = clampStr(params.ownerName, 120, 'Pemilik Workspace') || 'Pemilik Workspace';
  const safeMemberName = clampStr(params.memberName || '', 120, '');
  // Default to high-entropy 1-click token (false) unless owner explicitly requests strict email lock
  const strictEmailMatch = params.strictEmailMatch === true;
  const expiresAtDate = new Date(Date.now() + INVITE_TTL_MS);

  const payload = {
    id: membershipId,
    workspaceId: params.ownerUid,
    ownerId: params.ownerUid,
    workspaceName: safeWorkspaceName,
    ownerName: safeOwnerName,
    memberEmail: normalizedTarget,
    memberUid: '',
    memberName: safeMemberName,
    role: (params.role === 'viewer' ? 'viewer' : 'editor') as TeamRole,
    status: 'pending' as const,
    brandAccessScope,
    allowedBrandIds,
    strictEmailMatch,
    expiresAt: Timestamp.fromDate(expiresAtDate),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  const nowIso = new Date().toISOString();
  return {
    ...payload,
    expiresAt: expiresAtDate.toISOString(),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function acceptWorkspaceInvite(
  membership: WorkspaceMembership,
  user: { uid: string; email: string; displayName?: string | null }
): Promise<void> {
  const membershipPath = `workspaceMemberships/${membership.id}`;
  const membershipRef = doc(db, 'workspaceMemberships', membership.id);
  const memberGateRef = doc(db, 'workspaces', membership.workspaceId, 'members', user.uid);

  let createdTs = membershipCreatedAtCache.get(membership.id);
  let liveBrandAccessScope: BrandAccessScope =
    membership.brandAccessScope === 'selected' ? 'selected' : 'all';
  let liveAllowedBrandIds: string[] =
    liveBrandAccessScope === 'selected'
      ? sanitizeAllowedBrandIds(membership.allowedBrandIds)
      : [];
  try {
    const snap = await getDoc(membershipRef);
    if (!snap.exists()) {
      throw new Error('Undangan tidak ditemukan atau sudah dicabut oleh pemilik workspace.');
    }
    const raw = snap.data();
    if (raw?.status === 'active' && raw?.memberUid === user.uid) {
      // Already accepted by this exact user — treat as idempotent success
      return;
    }
    if (raw?.status === 'active') {
      throw new Error(
        'Link undangan ini sudah pernah dipakai oleh akun lain. Minta pemilik klik "Link Baru" di Mode Tim.'
      );
    }
    if (raw?.status === 'revoked') {
      throw new Error('Undangan ini sudah dicabut oleh pemilik workspace.');
    }
    if (raw?.createdAt instanceof Timestamp) {
      createdTs = raw.createdAt as Timestamp;
      membershipCreatedAtCache.set(membership.id, createdTs);
    }
    liveBrandAccessScope = raw?.brandAccessScope === 'selected' ? 'selected' : 'all';
    liveAllowedBrandIds =
      liveBrandAccessScope === 'selected'
        ? sanitizeAllowedBrandIds(raw?.allowedBrandIds)
        : [];
  } catch (err) {
    if (err instanceof Error && !err.message.includes('permission-denied') && !err.message.includes('Missing or insufficient')) {
      throw err;
    }
    throw new Error(
      `Akses undangan ditolak untuk akun ${user.email || 'ini'}. Pastikan Anda login memakai akun Google yang diundang (${membership.memberEmail}), atau minta pemilik membuat "Link Baru".`
    );
  }

  if (!createdTs) {
    throw new Error('Undangan tidak ditemukan atau sudah dicabut oleh pemilik workspace.');
  }

  if (isInviteExpired(membership)) {
    throw new Error(
      'Link undangan ini sudah kedaluwarsa (melebihi 30 hari). Minta pemilik workspace membuat link undangan baru.'
    );
  }

  if (
    membership.strictEmailMatch &&
    normalizeEmail(user.email) !== normalizeEmail(membership.memberEmail)
  ) {
    throw new Error(
      `Undangan ini dikunci khusus untuk akun Google ${membership.memberEmail}. Saat ini Anda login sebagai ${user.email || 'akun lain'} — silakan klik "Ganti Akun Google".`
    );
  }

  const cleanEmail = normalizeEmail(membership.memberEmail || user.email);
  const cleanDisplayName = clampStr(
    user.displayName || membership.memberName || cleanEmail.split('@')[0],
    120,
    'Asisten'
  );

  // Check whether a stale /members/{uid} doc already exists so we update cleanly instead of colliding with createdAt immutability
  let existingMemberExists = false;
  try {
    const existingMemberSnap = await getDoc(memberGateRef);
    existingMemberExists = existingMemberSnap.exists();
  } catch {
    existingMemberExists = false;
  }

  const batch = writeBatch(db);

  // 1. Atomically create or update the Master Gate member document under /workspaces/{ownerId}/members/{uid}
  if (existingMemberExists) {
    batch.update(memberGateRef, {
      membershipId: membership.id,
      email: cleanEmail,
      displayName: cleanDisplayName,
      role: membership.role,
      brandAccessScope: liveBrandAccessScope,
      allowedBrandIds: liveAllowedBrandIds,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(memberGateRef, {
      uid: user.uid,
      workspaceId: membership.workspaceId,
      ownerId: membership.workspaceId,
      membershipId: membership.id,
      email: cleanEmail,
      displayName: cleanDisplayName,
      role: membership.role,
      brandAccessScope: liveBrandAccessScope,
      allowedBrandIds: liveAllowedBrandIds,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // 2. Atomically transition invite from pending -> active with memberUid bound
  batch.update(membershipRef, {
    memberUid: user.uid,
    memberName: cleanDisplayName,
    status: 'active',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err ?? '');
    if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
      throw new Error(
        membership.strictEmailMatch
          ? `Gagal bergabung: link ini terkunci untuk email ${membership.memberEmail} atau sesi Google Anda perlu disegarkan. Klik "Ganti Akun Google" atau minta pemilik klik "Link Baru".`
          : 'Gagal menerima undangan (izin Firestore ditolak). Silakan klik "Ganti Akun Google" untuk menyegarkan sesi, atau minta pemilik klik "Link Baru".'
      );
    }
    handleFirestoreError(err, OperationType.WRITE, membershipPath);
  }
}

export async function updateTeamMemberRole(
  ownerUid: string,
  membership: WorkspaceMembership,
  newRole: TeamRole
): Promise<void> {
  const membershipPath = `workspaceMemberships/${membership.id}`;
  const membershipRef = doc(db, 'workspaceMemberships', membership.id);

  const batch = writeBatch(db);
  batch.update(membershipRef, {
    role: newRole,
    updatedAt: serverTimestamp(),
  });

  if (membership.status === 'active' && membership.memberUid) {
    const memberGateRef = doc(db, 'workspaces', ownerUid, 'members', membership.memberUid);
    batch.update(memberGateRef, {
      role: newRole,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, membershipPath);
  }
}

export async function updateTeamMemberBrandAccess(
  ownerUid: string,
  membership: WorkspaceMembership,
  brandAccessScope: BrandAccessScope,
  allowedBrandIds: string[]
): Promise<void> {
  const cleanScope: BrandAccessScope = brandAccessScope === 'selected' ? 'selected' : 'all';
  const cleanBrandIds =
    cleanScope === 'selected' ? sanitizeAllowedBrandIds(allowedBrandIds) : [];
  if (cleanScope === 'selected' && cleanBrandIds.length === 0) {
    throw new Error(
      'Pilih minimal 1 Brand Brain untuk asisten ini, atau ubah cakupan ke "Semua Brand".'
    );
  }

  const membershipPath = `workspaceMemberships/${membership.id}`;
  const membershipRef = doc(db, 'workspaceMemberships', membership.id);

  const batch = writeBatch(db);
  batch.update(membershipRef, {
    brandAccessScope: cleanScope,
    allowedBrandIds: cleanBrandIds,
    updatedAt: serverTimestamp(),
  });

  if (membership.status === 'active' && membership.memberUid) {
    const memberGateRef = doc(db, 'workspaces', ownerUid, 'members', membership.memberUid);
    batch.update(memberGateRef, {
      brandAccessScope: cleanScope,
      allowedBrandIds: cleanBrandIds,
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, membershipPath);
  }
}

export async function revokeTeamMemberAccess(
  ownerUid: string,
  membership: WorkspaceMembership
): Promise<void> {
  const membershipPath = `workspaceMemberships/${membership.id}`;
  const membershipRef = doc(db, 'workspaceMemberships', membership.id);

  const batch = writeBatch(db);
  if (membership.memberUid) {
    batch.delete(doc(db, 'workspaces', ownerUid, 'members', membership.memberUid));
  }
  batch.delete(membershipRef);

  try {
    await batch.commit();
    membershipCreatedAtCache.delete(membership.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, membershipPath);
  }
}

export async function leaveSharedWorkspace(
  membership: WorkspaceMembership,
  memberUid: string
): Promise<void> {
  const membershipPath = `workspaceMemberships/${membership.id}`;
  const batch = writeBatch(db);
  batch.delete(doc(db, 'workspaces', membership.workspaceId, 'members', memberUid));
  batch.delete(doc(db, 'workspaceMemberships', membership.id));

  try {
    await batch.commit();
    membershipCreatedAtCache.delete(membership.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, membershipPath);
  }
}

export async function saveWorkspaceDisplayName(
  ownerUid: string,
  workspaceName: string
): Promise<void> {
  const cleanName = clampStr(workspaceName, 120, 'Workspace Studio') || 'Workspace Studio';
  const rootPath = `workspaces/${ownerUid}`;
  try {
    await updateDoc(doc(db, 'workspaces', ownerUid), {
      workspaceName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, rootPath);
  }
}
