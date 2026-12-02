import {
  collection,
  doc,
  getDoc,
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
  createdAt: string;
  updatedAt: string;
}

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
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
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
  userEmail: string,
  onUpdate: (memberships: WorkspaceMembership[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const normalized = normalizeEmail(userEmail);
  const path = 'workspaceMemberships';
  const q = query(
    collection(db, 'workspaceMemberships'),
    where('memberEmail', '==', normalized)
  );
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

export async function inviteTeamMember(params: {
  ownerUid: string;
  ownerEmail: string;
  ownerName: string;
  workspaceName: string;
  memberEmail: string;
  memberName?: string;
  role: TeamRole;
}): Promise<WorkspaceMembership> {
  const normalizedTarget = normalizeEmail(params.memberEmail);
  if (!isValidEmailAddress(normalizedTarget)) {
    throw new Error('Format email Google asisten tidak valid.');
  }
  if (normalizedTarget === normalizeEmail(params.ownerEmail)) {
    throw new Error('Anda tidak perlu mengundang email pemilik workspace sendiri.');
  }

  const membershipId = buildMembershipId(params.ownerUid, normalizedTarget);
  const path = `workspaceMemberships/${membershipId}`;
  const ref = doc(db, 'workspaceMemberships', membershipId);

  // Check if invite already exists
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const existingData = existingSnap.data();
      if (existingData?.status === 'active') {
        throw new Error(`Akun ${normalizedTarget} sudah aktif tergabung di workspace ini.`);
      }
      if (existingData?.status === 'pending') {
        throw new Error(
          `Undangan untuk ${normalizedTarget} sudah dikirim dan menunggu mereka masuk dengan Google.`
        );
      }
    }
  } catch (err) {
    if (err instanceof Error && (err.message.includes('sudah aktif') || err.message.includes('sudah dikirim'))) {
      throw err;
    }
    // Missing doc is expected on create; ignore get errors if non-blocking
  }

  const safeWorkspaceName = clampStr(params.workspaceName, 120, 'Workspace Studio') || 'Workspace Studio';
  const safeOwnerName = clampStr(params.ownerName, 120, 'Pemilik Workspace') || 'Pemilik Workspace';
  const safeMemberName = clampStr(params.memberName || '', 120, '');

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

  const cleanDisplayName = clampStr(
    user.displayName || membership.memberName || user.email.split('@')[0],
    120,
    'Asisten'
  );
  const cleanEmail = normalizeEmail(user.email);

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
