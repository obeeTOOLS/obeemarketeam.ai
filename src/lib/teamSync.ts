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
  strictEmailMatch?: boolean;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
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

export async function fetchPendingInviteById(
  inviteId: string
): Promise<WorkspaceMembership | null> {
  const cleanId = inviteId.trim();
  if (!isValidInviteTokenId(cleanId)) return null;
  const path = `workspaceMemberships/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'workspaceMemberships', cleanId));
    if (!snap.exists()) return null;
    const mapped = mapMembershipDoc(snap.id, snap.data());
    if (mapped.status !== 'pending' || isInviteExpired(mapped)) return null;
    return mapped;
  } catch (err) {
    console.warn(`Could not read invite ${path}:`, err);
    return null;
  }
}

export async function inviteTeamMember(params: {
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  workspaceName: string;
  memberEmail: string;
  memberName?: string;
  role: TeamRole;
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
  const strictEmailMatch = params.strictEmailMatch !== false;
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
  if (!createdTs) {
    try {
      const snap = await getDoc(membershipRef);
      if (snap.exists() && snap.data()?.createdAt instanceof Timestamp) {
        createdTs = snap.data()?.createdAt as Timestamp;
        membershipCreatedAtCache.set(membership.id, createdTs);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, membershipPath);
    }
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
      `Undangan ini dikunci khusus untuk akun Google ${membership.memberEmail}. Silakan login memakai email tersebut.`
    );
  }

  const cleanEmail = normalizeEmail(membership.memberEmail || user.email);
  const cleanDisplayName = clampStr(
    user.displayName || membership.memberName || cleanEmail.split('@')[0],
    120,
    'Asisten'
  );

  const batch = writeBatch(db);

  // 1. Atomically create the Master Gate member document under /workspaces/{ownerId}/members/{uid}
  batch.set(memberGateRef, {
    uid: user.uid,
    workspaceId: membership.workspaceId,
    ownerId: membership.workspaceId,
    membershipId: membership.id,
    email: cleanEmail,
    displayName: cleanDisplayName,
    role: membership.role,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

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
